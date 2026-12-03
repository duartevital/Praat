"use client";

import { useEffect, useRef, useState } from "react";

export type Mistake = { original: string; corrected: string; explanation: string };

type Corrections = Mistake[] | "pending" | "failed";

type Message = { key: string; role: "user" | "tutor"; content: string; corrections?: Corrections };

export function Chat({ conversationId, initialMessages }: { conversationId: number; initialMessages: Message[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const opened = useRef(false);
  const localKeys = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);

  async function send(text?: string) {
    setBusy(true);
    setError(null);
    const userKey = `local-${++localKeys.current}`;
    const tutorKey = `local-${++localKeys.current}`;
    if (text) setMessages((m) => [...m, { key: userKey, role: "user", content: text }]);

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
    if (opened.current || initialMessages.length > 0) return;
    opened.current = true;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  return (
    <div className="flex flex-1 flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {messages.map((m) => (
          <li key={m.key} className={m.role === "user" ? "flex flex-col items-end gap-1" : "flex flex-col items-start"}>
            <div
              className={
                m.role === "user"
                  ? "rounded-2xl rounded-br-sm bg-orange-500 px-4 py-2 text-white"
                  : "rounded-2xl rounded-bl-sm bg-zinc-100 px-4 py-2 dark:bg-zinc-800"
              }
            >
              {m.content || <span className="text-zinc-400">…</span>}
            </div>
            {m.corrections && <CorrectionNote corrections={m.corrections} />}
          </li>
        ))}
      </ul>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          {error}
          {messages.length === 0 && (
            <button onClick={() => void send()} className="ml-2 underline underline-offset-4">
              Try again
            </button>
          )}
        </div>
      )}

      <div ref={bottom} />

      <form onSubmit={submit} className="sticky bottom-0 mt-auto flex gap-2 bg-white py-4 dark:bg-black">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Typ je antwoord…"
          disabled={busy || messages.length === 0}
          autoFocus
          className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Send
        </button>
      </form>
    </div>
  );
}

function CorrectionNote({ corrections }: { corrections: Corrections }) {
  if (corrections === "pending") return <p className="text-xs text-zinc-400">Checking…</p>;
  if (corrections === "failed") return <p className="text-xs text-zinc-400">Correction failed.</p>;
  if (corrections.length === 0) return <p className="text-xs text-green-600 dark:text-green-400">✓ No mistakes</p>;
  return (
    <ul className="max-w-[85%] space-y-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm dark:border-amber-800 dark:bg-amber-950">
      {corrections.map((c, i) => (
        <li key={i}>
          <span className="text-red-700 line-through dark:text-red-400">{c.original}</span> →{" "}
          <span className="font-medium text-green-700 dark:text-green-400">{c.corrected}</span>
          <span className="block text-zinc-600 dark:text-zinc-400">{c.explanation}</span>
        </li>
      ))}
    </ul>
  );
}
