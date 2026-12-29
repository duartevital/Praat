import { asc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { NextStepCard } from "@/app/next-step-card";
import { db, getNextStepFacts } from "@/lib/db";
import { pickNextStep } from "@/lib/next-step";
import { listeningTopics, readingTopics, scenarios } from "@/lib/prompts";
import { readingAnswers, readings, vocabulary } from "@/lib/schema";
import { Graded, Questions } from "./questions";
import { ReadingText } from "./reading-text";

export default function ReadingTextPage({ params }: PageProps<"/reading/[id]">) {
  return (
    <>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Reading params={params} />
      </Suspense>
    </>
  );
}

async function Reading({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const reading = await db.select().from(readings).where(eq(readings.id, id)).get();
  if (!reading) notFound();
  if (reading.kind === "listening") redirect(`/listening/${id}`);

  const saved = await db
    .select({ id: vocabulary.id, lemma: vocabulary.lemma, translation: vocabulary.translation, readingId: vocabulary.readingId })
    .from(vocabulary)
    .orderBy(asc(vocabulary.id));
  const answers = await db
    .select()
    .from(readingAnswers)
    .where(eq(readingAnswers.readingId, id))
    .orderBy(asc(readingAnswers.questionIndex));

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {reading.title} <span className="text-base font-normal text-muted">· {reading.level}</span>
      </h1>
      <p className="text-sm text-muted">Tap a word for its translation.</p>
      <ReadingText readingId={reading.id} body={reading.body} savedLemmas={saved.map((w) => w.lemma)} />
      <h2 className="text-lg font-semibold">Questions</h2>
      {answers.length > 0 ? (
        <>
          <Graded questions={reading.questions} answers={answers} />
          <Recap
            correct={answers.filter((a) => a.verdict === "correct").length}
            total={reading.questions.length}
            words={saved.filter((w) => w.readingId === id)}
          />
        </>
      ) : (
        <Questions readingId={reading.id} questions={reading.questions} />
      )}
    </>
  );
}

async function Recap({ correct, total, words }: { correct: number; total: number; words: { id: number; lemma: string; translation: string }[] }) {
  const step = pickNextStep(
    await getNextStepFacts(),
    scenarios.map((s) => s.id),
    readingTopics,
    listeningTopics,
  );

  return (
    <>
      <h2 className="text-lg font-semibold">Recap</h2>
      <p className="font-semibold">
        {correct}/{total} correct
      </p>
      {words.length === 0 ? (
        <p className="text-sm text-muted">No words saved from this text.</p>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted">{words.length === 1 ? "1 word" : `${words.length} words`} saved from this text</p>
          <ul>
            {words.map((w) => (
              <li key={w.id}>
                <span className="font-semibold">{w.lemma}</span> — {w.translation}
              </li>
            ))}
          </ul>
        </div>
      )}
      <NextStepCard step={step} />
    </>
  );
}
