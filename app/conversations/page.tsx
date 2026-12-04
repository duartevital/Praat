import { count, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { getScenario } from "@/lib/prompts";
import { conversations, messages, mistakes } from "@/lib/schema";
import { formatDate } from "@/lib/format";

export default function ConversationsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 underline underline-offset-4">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Conversations</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ConversationList />
      </Suspense>
    </main>
  );
}

async function ConversationList() {
  await connection();
  const rows = await db
    .select({
      id: conversations.id,
      scenario: conversations.scenario,
      level: conversations.level,
      createdAt: conversations.createdAt,
      mistakes: count(mistakes.id),
    })
    .from(conversations)
    .leftJoin(messages, eq(messages.conversationId, conversations.id))
    .leftJoin(mistakes, eq(mistakes.messageId, messages.id))
    .groupBy(conversations.id)
    .having(sql`sum(${messages.role} = 'user') > 0`)
    .orderBy(desc(conversations.id));

  if (rows.length === 0) return <p className="text-zinc-500">No conversations yet.</p>;

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {rows.map((c) => (
        <li key={c.id}>
          <Link href={`/chat/${c.id}`} className="flex items-baseline justify-between gap-4 py-3 hover:underline">
            <span>
              {getScenario(c.scenario)?.label ?? c.scenario}{" "}
              <span className="text-sm text-zinc-500">· {c.level} · {formatDate(c.createdAt)}</span>
            </span>
            <span className="text-sm text-zinc-500">
              {c.mistakes} {c.mistakes === 1 ? "mistake" : "mistakes"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
