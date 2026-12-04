"use client";

import { useState } from "react";
import { gradeReading } from "../actions";

export function Questions({ readingId, questions }: { readingId: number; questions: string[] }) {
  const [answers, setAnswers] = useState(() => questions.map(() => ""));
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = answers.every((a) => a.trim());

  async function submit() {
    setError(null);
    setGrading(true);
    const result = await gradeReading(readingId, answers);
    if (!result.ok) setError(result.error);
    setGrading(false);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-4"
    >
      {questions.map((question, i) => (
        <label key={i} className="flex flex-col gap-1">
          <span>
            {i + 1}. {question}
          </span>
          <textarea
            value={answers[i]}
            onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
            rows={2}
            maxLength={1000}
            disabled={grading}
            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
      ))}
      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={grading || !complete}
        className="self-start rounded-lg bg-zinc-900 px-4 py-2 text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {grading ? "Checking…" : "Check answers"}
      </button>
      {!complete && <p className="text-sm text-zinc-500">Answer every question to check.</p>}
    </form>
  );
}
