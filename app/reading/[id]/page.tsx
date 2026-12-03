import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { readings, vocabulary } from "@/lib/schema";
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

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {reading.title} <span className="text-base font-normal text-zinc-500">· {reading.level}</span>
      </h1>
      <p className="text-sm text-zinc-500">Tap a word for its translation.</p>
      <ReadingText readingId={reading.id} body={reading.body} savedLemmas={saved.map((w) => w.lemma)} />
    </>
  );
}
