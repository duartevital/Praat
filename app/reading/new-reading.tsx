"use client";

import { useActionState } from "react";
import { readingTopics } from "@/lib/prompts";
import { createReading } from "./actions";

const button =
  "rounded-lg border border-zinc-300 px-4 py-3 text-left hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-900";

export function NewReading() {
  const [state, action, pending] = useActionState(createReading, null);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {readingTopics.map((topic) => (
          <button key={topic} name="topic" value={topic} disabled={pending} className={button}>
            {topic}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <input
          name="custom"
          maxLength={100}
          placeholder="Or type your own topic"
          disabled={pending}
          className="flex-1 rounded-lg border border-zinc-300 bg-transparent px-4 py-2 dark:border-zinc-700"
        />
        <button name="topic" value="custom" disabled={pending} className={button}>
          Write
        </button>
      </div>
      {pending && <p className="text-sm text-zinc-500">Writing a text…</p>}
    </form>
  );
}
