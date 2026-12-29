import { asc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { NextStepCard } from "@/app/next-step-card";
import { Graded, Questions } from "@/app/reading/[id]/questions";
import { ReadingText } from "@/app/reading/[id]/reading-text";
import { hasAudio } from "@/lib/audio";
import { db, getNextStepFacts } from "@/lib/db";
import { bodyToLines } from "@/lib/dialogue";
import { compareDictation, pickDictationLines } from "@/lib/dictation";
import { pickNextStep } from "@/lib/next-step";
import { listeningTopics, readingTopics, scenarios } from "@/lib/prompts";
import { dictationAnswers, readingAnswers, readings, vocabulary } from "@/lib/schema";
import { Dictation, type DictationItem } from "./dictation";
import { Player } from "./player";

export default function ListeningDialoguePage({ params }: PageProps<"/listening/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Listening params={params} />
    </Suspense>
  );
}

async function Listening({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const listening = await db.select().from(readings).where(eq(readings.id, id)).get();
  if (!listening) notFound();
  if (listening.kind !== "listening") redirect(`/reading/${id}`);

  const saved = await db
    .select({ id: vocabulary.id, lemma: vocabulary.lemma, translation: vocabulary.translation, readingId: vocabulary.readingId })
    .from(vocabulary)
    .orderBy(asc(vocabulary.id));
  const answers = await db
    .select()
    .from(readingAnswers)
    .where(eq(readingAnswers.readingId, id))
    .orderBy(asc(readingAnswers.questionIndex));
  const typed = await db
    .select({ lineIndex: dictationAnswers.lineIndex, answer: dictationAnswers.answer })
    .from(dictationAnswers)
    .where(eq(dictationAnswers.readingId, id));

  const lines = bodyToLines(listening.body);
  const dictation: DictationItem[] = pickDictationLines(lines).map((index) => {
    const answer = typed.find((row) => row.lineIndex === index)?.answer;
    return {
      index,
      line: lines[index],
      hasAudio: hasAudio(id, index),
      typed: answer,
      result: answer === undefined ? undefined : compareDictation(lines[index].text, answer),
    };
  });

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {listening.title} <span className="text-base font-normal text-muted">· {listening.level}</span>
      </h1>
      <Player listeningId={id} hasAudio={hasAudio(id)} lines={lines} />
      <details className="group flex flex-col">
        <summary className="cursor-pointer self-start text-accent-strong underline underline-offset-4 hover:text-accent">
          <span className="group-open:hidden">Show transcript</span>
          <span className="hidden group-open:inline">Hide transcript</span>
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <p className="text-sm text-muted">Tap a word for its translation.</p>
          <ReadingText readingId={id} body={listening.body} savedLemmas={saved.map((w) => w.lemma)} />
        </div>
      </details>
      <h2 className="text-lg font-semibold">Questions</h2>
      {answers.length > 0 ? (
        <Graded questions={listening.questions} answers={answers} />
      ) : (
        <Questions readingId={id} questions={listening.questions} />
      )}
      {dictation.length > 0 && (
        <>
          <h2 className="text-lg font-semibold">Dictation</h2>
          <Dictation listeningId={id} items={dictation} checked={typed.length > 0} />
        </>
      )}
      {answers.length > 0 && (
        <Recap
          correct={answers.filter((a) => a.verdict === "correct").length}
          total={listening.questions.length}
          dictation={typed.length > 0 ? dictation : null}
          words={saved.filter((w) => w.readingId === id)}
        />
      )}
    </>
  );
}

async function Recap({
  correct,
  total,
  dictation,
  words,
}: {
  correct: number;
  total: number;
  dictation: DictationItem[] | null;
  words: { id: number; lemma: string; translation: string }[];
}) {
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
        {dictation && (
          <>
            {" "}
            · dictation {dictation.reduce((sum, item) => sum + (item.result?.right ?? 0), 0)}/
            {dictation.reduce((sum, item) => sum + (item.result?.total ?? 0), 0)} words
          </>
        )}
      </p>
      {words.length === 0 ? (
        <p className="text-sm text-muted">No words saved from this dialogue.</p>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted">{words.length === 1 ? "1 word" : `${words.length} words`} saved from this dialogue</p>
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
