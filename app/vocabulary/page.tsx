import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { readings, vocabulary } from "@/lib/schema";

export default function VocabularyPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 underline underline-offset-4">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Vocabulary</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <WordList />
      </Suspense>
    </main>
  );
}

async function WordList() {
  await connection();
  const rows = await db
    .select({
      id: vocabulary.id,
      lemma: vocabulary.lemma,
      translation: vocabulary.translation,
      example: vocabulary.example,
      readingId: vocabulary.readingId,
      readingTitle: readings.title,
    })
    .from(vocabulary)
    .leftJoin(readings, eq(vocabulary.readingId, readings.id))
    .orderBy(desc(vocabulary.id));

  if (rows.length === 0) {
    return <p className="text-zinc-500">No saved words yet. Tap a word in a reading text to save it.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {rows.map((w) => (
        <li key={w.id} className="flex flex-col gap-1 py-3">
          <p>
            <span className="font-semibold">{w.lemma}</span> — {w.translation}
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            “{w.example}”
            {w.readingId && (
              <>
                {" "}
                <Link href={`/reading/${w.readingId}`} className="text-zinc-500 underline underline-offset-4">
                  {w.readingTitle}
                </Link>
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}
