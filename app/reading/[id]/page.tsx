import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { readingAnswers, readings, vocabulary, type Verdict } from "@/lib/schema";
import { Questions } from "./questions";
import { ReadingText } from "./reading-text";

export default function ReadingTextPage({ params }: PageProps<"/reading/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Link href="/reading" className="text-sm text-zinc-500 underline underline-offset-4">
        ← Reading
      </Link>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Reading params={params} />
      </Suspense>
    </main>
  );
}

async function Reading({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const reading = await db.select().from(readings).where(eq(readings.id, id)).get();
  if (!reading) notFound();

  const saved = await db.select({ lemma: vocabulary.lemma }).from(vocabulary);
  const answers = await db
    .select()
    .from(readingAnswers)
    .where(eq(readingAnswers.readingId, id))
    .orderBy(asc(readingAnswers.questionIndex));

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {reading.title} <span className="text-base font-normal text-zinc-500">· {reading.level}</span>
      </h1>
      <p className="text-sm text-zinc-500">Tap a word for its translation.</p>
      <ReadingText readingId={reading.id} body={reading.body} savedLemmas={saved.map((w) => w.lemma)} />
      <h2 className="text-lg font-semibold">Questions</h2>
      {answers.length > 0 ? (
        <Graded questions={reading.questions} answers={answers} />
      ) : (
        <Questions readingId={reading.id} questions={reading.questions} />
      )}
    </>
  );
}

const verdictLabel: Record<Verdict, { text: string; className: string }> = {
  correct: { text: "✓ Correct", className: "text-green-700 dark:text-green-400" },
  partly: { text: "~ Partly", className: "text-amber-700 dark:text-amber-400" },
  wrong: { text: "✗ Wrong", className: "text-red-700 dark:text-red-400" },
};

function Graded({ questions, answers }: { questions: string[]; answers: (typeof readingAnswers.$inferSelect)[] }) {
  const correct = answers.filter((a) => a.verdict === "correct").length;
  return (
    <div className="flex flex-col gap-4">
      <p className="font-semibold">
        {correct}/{questions.length} correct
      </p>
      <ol className="flex flex-col gap-4">
        {answers.map((a) => (
          <li key={a.id} className="flex flex-col gap-1">
            <span>
              {a.questionIndex + 1}. {questions[a.questionIndex]}
            </span>
            <span className="rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-900">{a.answer || "(no answer)"}</span>
            <span className={`text-sm ${verdictLabel[a.verdict].className}`}>
              {verdictLabel[a.verdict].text}: <span className="text-zinc-600 dark:text-zinc-400">{a.feedback}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
