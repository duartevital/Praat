import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCounts, getNextStepFacts, hasLevel } from "@/lib/db";
import { pickNextStep } from "@/lib/next-step";
import { getScenario, listeningTopics, readingTopics, scenarios } from "@/lib/prompts";
import { startConversation, startFreeChat } from "./actions";
import { LevelButtons } from "./level/level-buttons";
import { NextStepCard } from "./next-step-card";

const smallLink = "cursor-pointer text-accent-strong underline underline-offset-4 hover:text-accent";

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

  const facts = await getNextStepFacts();
  const step = pickNextStep(
    facts,
    scenarios.map((s) => s.id),
    readingTopics,
    listeningTopics,
  );
  const latest = facts.conversation;
  const counts = await getCounts();

  return (
    <>
      <p lang="nl" className="max-w-[85%] self-start rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-2">
        Hoi! Fijn dat je er bent. Zullen we verder gaan met je Nederlands?
      </p>
      <form action={startFreeChat} className="flex gap-2">
        <input
          name="text"
          lang="nl"
          required
          maxLength={2000}
          autoComplete="off"
          aria-label="Bericht aan je tutor"
          placeholder="Typ iets in het Nederlands…"
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-4 py-2"
        />
        <button className="rounded-lg bg-accent px-4 py-2 text-white hover:bg-accent-strong">Send</button>
      </form>
      <NextStepCard step={step} />
      <form action={startConversation} className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <span className="text-muted">Or pick something else:</span>
        {latest && (
          <Link href={`/chat/${latest.id}`} className={smallLink}>
            Continue: {getScenario(latest.scenario)?.label ?? latest.scenario}
          </Link>
        )}
        {scenarios.map((s) => (
          <button key={s.id} name="scenario" value={s.id} className={smallLink}>
            {s.label}
          </button>
        ))}
        <Link href="/reading" className={smallLink}>
          Read a text
        </Link>
        <Link href="/listening" className={smallLink}>
          Listen to a dialogue
        </Link>
      </form>
      <Link href="/progress" className="self-start text-sm text-muted hover:text-ink hover:underline">
        Conversations {counts.conversations} · Readings {counts.readings} · Listenings {counts.listenings} · Words {counts.words} · Mistakes {counts.mistakes}
      </Link>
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
      <Link href="/level" className={`self-start ${smallLink}`}>
        Take the quick test
      </Link>
    </>
  );
}
