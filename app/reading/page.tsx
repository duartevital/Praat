import { count, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { readingAnswers, readings } from "@/lib/schema";
import { NewReading } from "./new-reading";

export default function ReadingPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 underline underline-offset-4">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Reading</h1>
      <p className="text-zinc-600 dark:text-zinc-400">Pick a topic and get a short text at your level.</p>
      <NewReading />
      <h2 className="text-lg font-semibold">Past readings</h2>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ReadingList />
      </Suspense>
    </main>
  );
}

async function ReadingList() {
  await connection();
  const rows = await db
    .select({
      id: readings.id,
      title: readings.title,
      topic: readings.topic,
      level: readings.level,
      createdAt: readings.createdAt,
      answered: count(readingAnswers.id),
      correct: sql<number>`coalesce(sum(${readingAnswers.verdict} = 'correct'), 0)`,
    })
    .from(readings)
    .leftJoin(readingAnswers, eq(readingAnswers.readingId, readings.id))
    .groupBy(readings.id)
    .orderBy(desc(readings.id));

  if (rows.length === 0) return <p className="text-zinc-500">No readings yet.</p>;

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={`/reading/${r.id}`} className="flex items-baseline justify-between gap-4 py-3 hover:underline">
            <span>{r.title}</span>
            <span className="text-sm text-zinc-500">
              {r.answered > 0 && <>{r.correct}/{r.answered} · </>}
              {r.topic} · {r.level} · {formatDate(r.createdAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
