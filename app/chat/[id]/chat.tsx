"use client";

import { useEffect, useRef, useState } from "react";

type Message = { key: string; role: "user" | "tutor"; content: string };

export function Chat({ conversationId, initialMessages }: { conversationId: number; initialMessages: Message[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const opened = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);

  async function send(text?: string) {
    setBusy(true);
    setError(null);
    const tutorKey = `tutor-${Date.now()}`;
    if (text) setMessages((m) => [...m, { key: `user-${Date.now()}`, role: "user", content: text }]);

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
          <li
            key={m.key}
            className={
              m.role === "user"
                ? "self-end rounded-2xl rounded-br-sm bg-orange-500 px-4 py-2 text-white"
                : "self-start rounded-2xl rounded-bl-sm bg-zinc-100 px-4 py-2 dark:bg-zinc-800"
            }
          >
            {m.content || <span className="text-zinc-400">…</span>}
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
