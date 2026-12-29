import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCounts, getLevel, hasLevel } from "@/lib/db";

const link = "text-accent-strong underline underline-offset-4 hover:text-accent";

export default function ProgressPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Progress</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <ProgressContent />
      </Suspense>
    </>
  );
}

async function ProgressContent() {
  await connection();
  const level = (await hasLevel()) ? await getLevel() : null;
  const counts = await getCounts();
  const tiles = [
    { label: "Conversations", value: counts.conversations, href: "/conversations" },
    { label: "Readings", value: counts.readings, href: "/reading" },
    { label: "Listenings", value: counts.listenings, href: "/listening" },
    { label: "Words saved", value: counts.words, href: "/vocabulary" },
    { label: "Mistakes", value: counts.mistakes, href: "/mistakes" },
  ];

  return (
    <>
      <p>
        {level ? (
          <>
            Level: <span className="font-semibold">{level}</span>
          </>
        ) : (
          "No level selected yet."
        )}{" "}
        <Link href="/level" className={`text-sm ${link}`}>
          {level ? "Change" : "Pick a level"}
        </Link>
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="flex flex-col rounded-lg border border-line bg-surface px-4 py-3 hover:bg-accent-soft">
              <span className="text-2xl font-semibold tabular-nums">{t.value}</span>
              <span className="text-sm text-muted">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href="/conversations" className={link}>
          All conversations
        </Link>
        <Link href="/mistakes" className={link}>
          All mistakes
        </Link>
      </p>
    </>
  );
}
