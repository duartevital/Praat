import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getLevel } from "@/lib/db";
import { levels } from "@/lib/schema";
import { saveLevel } from "./actions";
import { Placement } from "./placement";

export default function LevelPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 underline underline-offset-4">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">My level</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <LevelPicker />
      </Suspense>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Placement check</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          8 short questions from A1 to B2. Answer in Dutch and skip what you can&apos;t answer. Uses 2 Gemini calls.
        </p>
        <Placement />
      </section>
    </main>
  );
}

async function LevelPicker() {
  await connection();
  const current = await getLevel();

  async function pick(formData: FormData) {
    "use server";
    await saveLevel(String(formData.get("level")));
  }

  return (
    <form action={pick} className="flex gap-2">
      {levels.map((level) => (
        <button
          key={level}
          name="level"
          value={level}
          className={
            level === current
              ? "rounded-lg bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "rounded-lg border border-zinc-300 px-4 py-2 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          }
        >
          {level}
        </button>
      ))}
    </form>
  );
}
