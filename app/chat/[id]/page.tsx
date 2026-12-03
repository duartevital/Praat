import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { getScenario } from "@/lib/prompts";
import { conversations, messages, mistakes } from "@/lib/schema";
import { Chat, type Mistake } from "./chat";

export default function ChatPage({ params }: PageProps<"/chat/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 underline underline-offset-4">
        ← Scenarios
      </Link>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Conversation params={params} />
      </Suspense>
    </main>
  );
}

async function Conversation({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const conversation = await db.select().from(conversations).where(eq(conversations.id, id)).get();
  if (!conversation) notFound();

  const history = await db
    .select({ id: messages.id, role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.id));

  const saved = await db
    .select({ messageId: mistakes.messageId, original: mistakes.original, corrected: mistakes.corrected, explanation: mistakes.explanation })
    .from(mistakes)
    .innerJoin(messages, eq(mistakes.messageId, messages.id))
    .where(eq(messages.conversationId, id))
    .orderBy(asc(mistakes.id));
  const byMessage = Map.groupBy(saved, (m) => m.messageId);

  const label = getScenario(conversation.scenario)?.label ?? conversation.scenario;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {label} <span className="text-base font-normal text-zinc-500">· {conversation.level}</span>
      </h1>
      <Chat
        conversationId={id}
        initialMessages={history.map((m) => ({
          key: `db-${m.id}`,
          role: m.role,
          content: m.content,
          corrections: byMessage.get(m.id)?.map(toMistake),
        }))}
      />
    </>
  );
}

function toMistake({ original, corrected, explanation }: Mistake): Mistake {
  return { original, corrected, explanation };
}
