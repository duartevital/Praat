import { connection } from "next/server";
import { Suspense } from "react";
import { getLevel } from "@/lib/db";
import { levels } from "@/lib/schema";
import { saveLevel } from "./actions";
import { Placement } from "./placement";

export default function LevelPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">My level</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <LevelPicker />
      </Suspense>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Placement check</h2>
        <p className="text-sm text-muted">
          8 short questions from A1 to B2. Answer in Dutch and skip what you can&apos;t answer. Uses 2 Gemini calls.
        </p>
        <Placement />
      </section>
    </>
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
              ? "rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong"
              : "rounded-lg border border-line bg-surface px-4 py-2 hover:bg-accent-soft"
          }
        >
          {level}
        </button>
      ))}
    </form>
  );
}
