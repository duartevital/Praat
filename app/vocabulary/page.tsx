import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { readings, vocabulary } from "@/lib/schema";

export default function VocabularyPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Vocabulary</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <WordList />
      </Suspense>
    </>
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
    return <p className="text-muted">No saved words yet. Tap a word in a reading text to save it.</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {rows.map((w) => (
        <li key={w.id} className="flex flex-col gap-1 py-3">
          <p>
            <span className="font-semibold">{w.lemma}</span> — {w.translation}
          </p>
          <p className="text-sm text-muted">
            “{w.example}”
            {w.readingId && (
              <>
                {" "}
                <Link href={`/reading/${w.readingId}`} className="text-muted underline underline-offset-4">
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
