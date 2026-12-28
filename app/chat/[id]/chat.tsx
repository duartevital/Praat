"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Mistake = { original: string; corrected: string; explanation: string };

type Corrections = Mistake[] | "pending" | "failed";

type Message = { key: string; role: "user" | "tutor"; content: string; corrections?: Corrections };

export function Chat({ conversationId, initialMessages }: { conversationId: number; initialMessages: Message[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const localKeys = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const first = useSearchParams().get("first")?.trim();
  const firstSent = useRef(false);

  useEffect(() => {
    if (!first || firstSent.current) return;
    firstSent.current = true;
    router.replace(`/chat/${conversationId}`);
    void send(first);
  });

  async function send(text: string) {
    setBusy(true);
    setError(null);
    const userKey = `local-${++localKeys.current}`;
    const tutorKey = `local-${++localKeys.current}`;
    setMessages((m) => [...m, { key: userKey, role: "user", content: text }]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, text }),
      });
      if (!response.ok || !response.body) {
        const data: { error?: string } | null = await response.json().catch(() => null);
        throw new Error(data?.error ?? `Request failed (${response.status}).`);
      }

      const messageId = Number(response.headers.get("X-Message-Id"));
      if (messageId) void correct(userKey, messageId);

      setMessages((m) => [...m, { key: tutorKey, role: "tutor", content: "" }]);
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        const delta = chunk.value;
        setMessages((m) => m.map((x) => (x.key === tutorKey ? { ...x, content: x.content + delta } : x)));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function correct(key: string, messageId: number) {
    const update = (corrections: Corrections) =>
      setMessages((m) => m.map((x) => (x.key === key ? { ...x, corrections } : x)));
    update("pending");
    try {
      const response = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId }),
      });
      const data: { mistakes?: Mistake[] } = await response.json();
      update(response.ok && data.mistakes ? data.mistakes : "failed");
    } catch {
      update("failed");
    }
  }

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    void send(text);
  }

  const waiting = busy && messages.at(-1)?.role === "user";

  return (
    <div className="flex flex-1 flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {messages.map((m) => (
          <li key={m.key} className={m.role === "user" ? "flex flex-col items-end gap-1" : "flex flex-col items-start"}>
            <div
              className={
                m.role === "user"
                  ? "max-w-full rounded-2xl rounded-br-sm bg-accent px-4 py-2 break-words text-white"
                  : "max-w-full rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-2 break-words"
              }
            >
              {m.content || <TypingDots />}
            </div>
            {m.corrections && <CorrectionNote corrections={m.corrections} />}
          </li>
        ))}
        {waiting && (
          <li className="flex flex-col items-start">
            <div className="rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-2">
              <TypingDots />
            </div>
          </li>
        )}
      </ul>

      {error && (
        <div role="alert" className="rounded-lg border border-correction-line bg-correction-soft px-4 py-2 text-sm text-correction">
          {error}
        </div>
      )}

      <div ref={bottom} />

      <form onSubmit={submit} className="sticky bottom-0 mt-auto flex gap-2 bg-ground py-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          lang="nl"
          autoComplete="off"
          aria-label="Je antwoord"
          placeholder="Typ je antwoord…"
          disabled={busy}
          autoFocus
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-4 py-2"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong disabled:opacity-40"
        >
          Send
        </button>
        {messages.some((m) => m.role === "user") && (
          <Link
            href={`/chat/${conversationId}/recap`}
            className={`rounded-lg border border-line bg-surface px-4 py-2 hover:bg-accent-soft ${
              busy || messages.some((m) => m.corrections === "pending") ? "invisible" : ""
            }`}
          >
            Finish
          </Link>
        )}
      </form>
    </div>
  );
}

function TypingDots() {
  return (
    <span role="status" className="flex h-6 items-center gap-1">
      <span className="sr-only">Tutor is typing…</span>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden
          style={{ animationDelay: `${delay}ms` }}
          className="size-1.5 rounded-full bg-muted motion-safe:animate-bounce"
        />
      ))}
    </span>
  );
}

function CorrectionNote({ corrections }: { corrections: Corrections }) {
  if (corrections === "pending") return <p className="text-xs text-muted">Checking…</p>;
  if (corrections === "failed") return <p className="text-xs text-muted">Correction failed.</p>;
  if (corrections.length === 0) return <p className="text-xs text-accent">✓ No mistakes</p>;
  return (
    <details className="max-w-[85%] text-sm">
      <summary className="ml-auto w-fit cursor-pointer rounded-full border border-correction-line bg-correction-soft px-2.5 py-0.5 text-xs text-correction">
        {corrections.length} {corrections.length === 1 ? "correction" : "corrections"}
      </summary>
      <ul className="mt-1 space-y-1 rounded-lg border border-correction-line bg-correction-soft px-3 py-2">
        {corrections.map((c, i) => (
          <li key={i}>
            <span className="text-correction line-through">{c.original}</span> →{" "}
            <span className="font-medium text-accent">{c.corrected}</span>
            <span className="block text-muted">{c.explanation}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
