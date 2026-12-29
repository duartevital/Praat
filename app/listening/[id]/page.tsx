import { asc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Graded, Questions } from "@/app/reading/[id]/questions";
import { ReadingText } from "@/app/reading/[id]/reading-text";
import { hasAudio } from "@/lib/audio";
import { db } from "@/lib/db";
import { bodyToLines } from "@/lib/dialogue";
import { compareDictation, pickDictationLines } from "@/lib/dictation";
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

  const saved = await db.select({ lemma: vocabulary.lemma }).from(vocabulary);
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
    </>
  );
}
