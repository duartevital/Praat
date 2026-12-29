"use client";

import { useState } from "react";
import type { readingAnswers, Verdict } from "@/lib/schema";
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
            className="rounded-lg border border-line bg-surface px-3 py-2"
          />
        </label>
      ))}
      {error && (
        <p role="alert" className="rounded-lg border border-correction-line bg-correction-soft px-4 py-2 text-sm text-correction">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={grading || !complete}
        className="self-start rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong disabled:opacity-40"
      >
        {grading ? "Checking…" : "Check answers"}
      </button>
      {!complete && <p className="text-sm text-muted">Answer every question to check.</p>}
    </form>
  );
}

const verdictLabel: Record<Verdict, { text: string; className: string }> = {
  correct: { text: "✓ Correct", className: "text-accent" },
  partly: { text: "~ Partly", className: "text-correction" },
  wrong: { text: "✗ Wrong", className: "text-correction" },
};

export function Graded({ questions, answers }: { questions: string[]; answers: (typeof readingAnswers.$inferSelect)[] }) {
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {answers.map((a) => (
          <li key={a.id} className="flex flex-col gap-1">
            <span>
              {a.questionIndex + 1}. {questions[a.questionIndex]}
            </span>
            <span className="rounded-lg border border-line bg-surface px-3 py-2">{a.answer || "(no answer)"}</span>
            <span className={`text-sm ${verdictLabel[a.verdict].className}`}>
              {verdictLabel[a.verdict].text}: <span className="text-muted">{a.feedback}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
