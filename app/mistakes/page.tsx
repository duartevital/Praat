import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getScenario } from "@/lib/prompts";
import { conversations, messages, mistakes } from "@/lib/schema";

export default function MistakesPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Mistakes</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <MistakeList />
      </Suspense>
    </>
  );
}

async function MistakeList() {
  await connection();
  const rows = await db
    .select({
      id: mistakes.id,
      original: mistakes.original,
      corrected: mistakes.corrected,
      explanation: mistakes.explanation,
      message: messages.content,
      conversationId: conversations.id,
      scenario: conversations.scenario,
      createdAt: conversations.createdAt,
    })
    .from(mistakes)
    .innerJoin(messages, eq(mistakes.messageId, messages.id))
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .orderBy(desc(mistakes.id));

  if (rows.length === 0) return <p className="text-muted">No mistakes yet.</p>;

  const groups = [...Map.groupBy(rows, (r) => r.conversationId).values()];

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => {
        const first = group[0];
        return (
          <section key={first.conversationId} className="flex flex-col gap-3">
            <h2 className="font-medium">
              <Link href={`/chat/${first.conversationId}`} className="hover:underline">
                {getScenario(first.scenario)?.label ?? first.scenario}
              </Link>{" "}
              <span className="text-sm font-normal text-muted">· {formatDate(first.createdAt)}</span>
            </h2>
            <ul className="flex flex-col gap-3">
              {group.map((m) => (
                <li key={m.id} className="rounded-lg border border-line px-4 py-3 text-sm">
                  <p className="text-muted">“{m.message}”</p>
                  <p className="mt-1">
                    <span className="text-correction line-through">{m.original}</span> →{" "}
                    <span className="font-medium text-accent">{m.corrected}</span>
                  </p>
                  <p className="text-muted">{m.explanation}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
