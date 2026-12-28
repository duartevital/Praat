import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { getScenario } from "@/lib/prompts";
import { conversations, messages, mistakes } from "@/lib/schema";
import { Chat, type Mistake } from "./chat";

export default function ChatPage({ params }: PageProps<"/chat/[id]">) {
  return (
    <>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Conversation params={params} />
      </Suspense>
    </>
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
        {label} <span className="text-base font-normal text-muted">· {conversation.level}</span>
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
