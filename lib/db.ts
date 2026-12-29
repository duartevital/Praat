import { mkdirSync } from "node:fs";
import { count, countDistinct, desc, eq, max, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { redirect } from "next/navigation";
import type { NextStepFacts } from "./next-step";
import * as schema from "./schema";

mkdirSync("data", { recursive: true });

export const db = drizzle({
  connection: { url: schema.DB_URL },
  schema,
});

export async function hasLevel() {
  return (await db.query.settings.findFirst()) !== undefined;
}

export async function getLevel() {
  const row = await db.query.settings.findFirst();
  if (!row) redirect("/level");
  return row.level;
}

export async function setLevel(level: schema.Level) {
  await db
    .insert(schema.settings)
    .values({ id: 1, level })
    .onConflictDoUpdate({ target: schema.settings.id, set: { level } });
}

export async function getNextStepFacts(): Promise<NextStepFacts> {
  const { conversations, messages, mistakes } = schema;

  const conversation = await db
    .select({
      id: conversations.id,
      scenario: conversations.scenario,
      mistakes: count(mistakes.id),
      at: max(messages.createdAt),
    })
    .from(conversations)
    .innerJoin(messages, eq(messages.conversationId, conversations.id))
    .leftJoin(mistakes, eq(mistakes.messageId, messages.id))
    .groupBy(conversations.id)
    .having(sql`sum(${messages.role} = 'user') > 0`)
    .orderBy(desc(conversations.id))
    .limit(1)
    .get();

  const [reading, listening] = await Promise.all([latestText("reading"), latestText("listening")]);

  return {
    conversation: conversation?.at ? { ...conversation, at: conversation.at } : null,
    reading,
    listening,
  };
}

async function latestText(kind: (typeof schema.readingKinds)[number]) {
  const { readings, readingAnswers } = schema;
  const row = await db
    .select({
      id: readings.id,
      title: readings.title,
      topic: readings.topic,
      at: readings.createdAt,
      answers: count(readingAnswers.id),
    })
    .from(readings)
    .leftJoin(readingAnswers, eq(readingAnswers.readingId, readings.id))
    .where(eq(readings.kind, kind))
    .groupBy(readings.id)
    .orderBy(desc(readings.id))
    .limit(1)
    .get();
  return row ? { id: row.id, title: row.title, topic: row.topic, at: row.at, graded: row.answers > 0 } : null;
}

export async function getCounts() {
  const { messages, mistakes, readings, vocabulary } = schema;
  const [conversations, readingCount, listeningCount, words, mistakeCount] = await Promise.all([
    db
      .select({ n: countDistinct(messages.conversationId) })
      .from(messages)
      .where(eq(messages.role, "user"))
      .get(),
    db.$count(readings, eq(readings.kind, "reading")),
    db.$count(readings, eq(readings.kind, "listening")),
    db.$count(vocabulary),
    db.$count(mistakes),
  ]);
  return { conversations: conversations?.n ?? 0, readings: readingCount, listenings: listeningCount, words, mistakes: mistakeCount };
}
