import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { readings } from "@/lib/schema";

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

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {reading.title} <span className="text-base font-normal text-zinc-500">· {reading.level}</span>
      </h1>
      <article className="flex flex-col gap-4 text-lg leading-relaxed">
        {paragraphs(reading.body).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </article>
    </>
  );
}

function paragraphs(body: string) {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
