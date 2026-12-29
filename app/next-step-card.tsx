"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { NextStep } from "@/lib/next-step";
import { getScenario } from "@/lib/prompts";
import { startConversation } from "./actions";
import { createListening } from "./listening/actions";
import { createReading } from "./reading/actions";

const button = "self-start rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong disabled:opacity-40";

export function NextStepCard({ step }: { step: NextStep }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">Next step</p>
      <h2 className="text-lg font-semibold">{nextStepTitle(step)}</h2>
      <NextStepButton step={step} />
    </section>
  );
}

function nextStepTitle(step: NextStep) {
  if (step.kind === "finish-reading") return `Finish your reading: ${step.title}`;
  if (step.kind === "finish-listening") return `Finish your listening: ${step.title}`;
  if (step.kind === "reading") return `Read a text about ${step.topic}`;
  if (step.kind === "listening") return `Listen to a dialogue: ${step.topic}`;
  const label = getScenario(step.scenario)?.label ?? step.scenario;
  if (step.mistakesLastTime === 0) return `Talk: ${label}`;
  const mistakes = step.mistakesLastTime === 1 ? "1 mistake" : `${step.mistakesLastTime} mistakes`;
  return `Practice ${label} again (${mistakes} last time)`;
}

function NextStepButton({ step }: { step: NextStep }) {
  if (step.kind === "finish-reading") {
    return (
      <Link href={`/reading/${step.readingId}`} className={button}>
        Open the text
      </Link>
    );
  }
  if (step.kind === "finish-listening") {
    return (
      <Link href={`/listening/${step.listeningId}`} className={button}>
        Open the dialogue
      </Link>
    );
  }
  if (step.kind === "reading") {
    return <CreateButton create={createReading} topic={step.topic} label="Start reading" pendingLabel="Writing a text…" />;
  }
  if (step.kind === "listening") {
    return <CreateButton create={createListening} topic={step.topic} label="Start listening" pendingLabel="Writing a dialogue…" />;
  }
  return (
    <form action={startConversation} className="flex">
      <button name="scenario" value={step.scenario} className={button}>
        Start the conversation
      </button>
    </form>
  );
}

function CreateButton({
  create,
  topic,
  label,
  pendingLabel,
}: {
  create: typeof createReading;
  topic: string;
  label: string;
  pendingLabel: string;
}) {
  const [state, action, pending] = useActionState(create, null);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state && (
        <p role="alert" className="rounded-lg border border-correction-line bg-correction-soft px-4 py-2 text-sm text-correction">
          {state.error}
        </p>
      )}
      <button name="topic" value={topic} disabled={pending} className={button}>
        {pending ? pendingLabel : label}
      </button>
    </form>
  );
}
