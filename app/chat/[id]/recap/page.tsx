import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { NextStepCard } from "@/app/next-step-card";
import { db, getNextStepFacts } from "@/lib/db";
import { pickNextStep } from "@/lib/next-step";
import { getScenario, listeningTopics, readingTopics, scenarios } from "@/lib/prompts";
import { conversations, messages, mistakes } from "@/lib/schema";

const SHOWN = 3;

const smallLink = "text-accent-strong underline underline-offset-4 hover:text-accent";

export default function RecapPage({ params }: PageProps<"/chat/[id]/recap">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Recap params={params} />
    </Suspense>
  );
}

async function Recap({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const conversation = await db.select().from(conversations).where(eq(conversations.id, id)).get();
  if (!conversation) notFound();

  const saved = await db
    .select({ id: mistakes.id, original: mistakes.original, corrected: mistakes.corrected, explanation: mistakes.explanation })
    .from(mistakes)
    .innerJoin(messages, eq(mistakes.messageId, messages.id))
    .where(eq(messages.conversationId, id))
    .orderBy(asc(mistakes.id));

  const step = pickNextStep(
    await getNextStepFacts(),
    scenarios.map((s) => s.id),
    readingTopics,
    listeningTopics,
  );

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        Recap <span className="text-base font-normal text-muted">· {getScenario(conversation.scenario)?.label ?? conversation.scenario}</span>
      </h1>
      <p>{mistakeLine(saved.length)}</p>
      {saved.length > 0 && (
        <ul className="flex flex-col gap-3">
          {saved.slice(0, SHOWN).map((m) => (
            <li key={m.id} className="rounded-lg border border-correction-line bg-correction-soft px-4 py-3 text-sm">
              <span className="text-correction line-through">{m.original}</span> →{" "}
              <span className="font-medium text-accent">{m.corrected}</span>
              <span className="block text-muted">{m.explanation}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {saved.length > SHOWN && (
          <Link href="/mistakes" className={smallLink}>
            See all {saved.length} in Mistakes
          </Link>
        )}
        <Link href={`/chat/${id}`} className={smallLink}>
          Back to the conversation
        </Link>
      </p>
      <NextStepCard step={step} />
    </>
  );
}

function mistakeLine(count: number) {
  if (count === 0) return "No mistakes in this conversation.";
  if (count === 1) return "1 mistake in this conversation.";
  return `${count} mistakes in this conversation.`;
}
