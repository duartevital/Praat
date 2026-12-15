import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { hasLevel } from "@/lib/db";
import { scenarios } from "@/lib/prompts";
import { startConversation } from "./actions";
import { LevelButtons } from "./level/level-buttons";

export default function Home() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Tutor</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <HomeContent />
      </Suspense>
    </>
  );
}

async function HomeContent() {
  await connection();
  if (!(await hasLevel())) return <LevelStep />;

  return (
    <>
      <p className="text-muted">
        Learn Dutch by talking with an AI tutor. Pick a scenario to start a conversation.
      </p>
      <form action={startConversation} className="grid gap-3 sm:grid-cols-2">
        {scenarios.map((s) => (
          <button
            key={s.id}
            name="scenario"
            value={s.id}
            className="rounded-lg border border-line bg-surface px-4 py-3 text-left hover:bg-accent-soft"
          >
            {s.label}
          </button>
        ))}
      </form>
    </>
  );
}

function LevelStep() {
  return (
    <>
      <p className="max-w-[85%] self-start rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-2">
        No level selected yet. Which level is your Dutch? Pick one, or take the quick test and I&apos;ll suggest one.
      </p>
      <LevelButtons />
      <Link href="/level" className="self-start text-accent-strong underline underline-offset-4">
        Take the quick test
      </Link>
    </>
  );
}
