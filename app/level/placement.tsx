"use client";

import { useState } from "react";
import { createPlacement, gradePlacement, saveLevel, type Grade, type Question } from "./actions";

type State =
  | { step: "idle" }
  | { step: "loading" }
  | { step: "answering"; questions: Question[] }
  | { step: "grading"; questions: Question[] }
  | { step: "graded"; grade: Grade }
  | { step: "saved"; grade: Grade };

const primary =
  "self-start rounded-lg bg-zinc-900 px-4 py-2 text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900";

export function Placement() {
  const [state, setState] = useState<State>({ step: "idle" });
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setError(null);
    setState({ step: "loading" });
    const result = await createPlacement();
    if (!result.ok) {
      setError(result.error);
      setState({ step: "idle" });
      return;
    }
    setAnswers(result.data.map(() => ""));
    setState({ step: "answering", questions: result.data });
  }

  async function grade(questions: Question[]) {
    setError(null);
    setState({ step: "grading", questions });
    const result = await gradePlacement(questions.map((q, i) => ({ ...q, answer: answers[i] })));
    if (!result.ok) {
      setError(result.error);
      setState({ step: "answering", questions });
      return;
    }
    setState({ step: "graded", grade: result.data });
  }

  async function confirm(grade: Grade) {
    await saveLevel(grade.level);
    setState({ step: "saved", grade });
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}

      {(state.step === "idle" || state.step === "loading") && (
        <button onClick={start} disabled={state.step === "loading"} className={primary}>
          {state.step === "loading" ? "Writing questions…" : "Start placement check"}
        </button>
      )}

      {(state.step === "answering" || state.step === "grading") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void grade(state.questions);
          }}
          className="flex flex-col gap-4"
        >
          {state.questions.map((q, i) => (
            <label key={i} className="flex flex-col gap-1">
              <span>
                {i + 1}. {q.question}
              </span>
              <textarea
                value={answers[i]}
                onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
                rows={2}
                className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          ))}
          <button type="submit" disabled={state.step === "grading"} className={primary}>
            {state.step === "grading" ? "Grading…" : "Grade my answers"}
          </button>
        </form>
      )}

      {state.step === "graded" && (
        <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <p>
            Suggested level: <strong>{state.grade.level}</strong>
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{state.grade.reason}</p>
          <div className="flex gap-2">
            <button onClick={() => void confirm(state.grade)} className={primary}>
              Use {state.grade.level}
            </button>
            <button
              onClick={() => setState({ step: "idle" })}
              className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700"
            >
              Keep my current level
            </button>
          </div>
        </div>
      )}

      {state.step === "saved" && <p>Level set to {state.grade.level}.</p>}
    </div>
  );
}
