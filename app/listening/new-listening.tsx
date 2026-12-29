"use client";

import { useActionState } from "react";
import { listeningTopics } from "@/lib/prompts";
import { createListening } from "./actions";

const button =
  "rounded-lg border border-line bg-surface px-4 py-3 text-left hover:bg-accent-soft disabled:opacity-40";

export function NewListening() {
  const [state, action, pending] = useActionState(createListening, null);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state && (
        <p role="alert" className="rounded-lg border border-correction-line bg-correction-soft px-4 py-2 text-sm text-correction">
          {state.error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {listeningTopics.map((topic) => (
          <button key={topic} name="topic" value={topic} disabled={pending} className={button}>
            {topic}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <input
          name="custom"
          maxLength={100}
          autoComplete="off"
          aria-label="Your own topic"
          placeholder="Or type your own topic…"
          disabled={pending}
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-4 py-2"
        />
        <button name="topic" value="custom" disabled={pending} className={button}>
          Write
        </button>
      </div>
      {pending && <p className="text-sm text-muted">Writing a dialogue…</p>}
    </form>
  );
}
