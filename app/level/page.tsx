import { connection } from "next/server";
import { Suspense } from "react";
import { getLevel, hasLevel } from "@/lib/db";
import { LevelButtons } from "./level-buttons";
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
  if (!(await hasLevel())) {
    return (
      <>
        <p className="text-muted">No level selected yet. Pick one, or take the placement check below.</p>
        <LevelButtons />
      </>
    );
  }
  return <LevelButtons current={await getLevel()} />;
}
