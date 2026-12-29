import { count, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { readingAnswers, readings } from "@/lib/schema";
import { NewListening } from "./new-listening";

export default function ListeningPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Listening</h1>
      <p className="text-muted">Pick a situation and listen to a short dialogue at your level.</p>
      <NewListening />
      <h2 className="text-lg font-semibold">Past listenings</h2>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <ListeningList />
      </Suspense>
    </>
  );
}

async function ListeningList() {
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
    .where(eq(readings.kind, "listening"))
    .groupBy(readings.id)
    .orderBy(desc(readings.id));

  if (rows.length === 0) return <p className="text-muted">No listenings yet.</p>;

  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={`/listening/${r.id}`} className="flex items-baseline justify-between gap-4 py-3 hover:underline">
            <span>{r.title}</span>
            <span className="text-sm text-muted">
              {r.answered > 0 && <>{r.correct}/{r.answered} · </>}
              {r.topic} · {r.level} · {formatDate(r.createdAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
