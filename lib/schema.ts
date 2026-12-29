import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const DB_URL = "file:./data/praat.db";

export const levels =["A1", "A2", "B1", "B2"] as const;

export type Level = (typeof levels)[number];

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  level: text("level", { enum: levels }).notNull().default("A2"),
});

export const conversations = sqliteTable("conversations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  scenario: text("scenario").notNull(),
  level: text("level", { enum: levels }).notNull(),
  createdAt: createdAt(),
});

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  conversationId: integer("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["user", "tutor"] }).notNull(),
  content: text("content").notNull(),
  createdAt: createdAt(),
});

export const mistakes = sqliteTable("mistakes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  messageId: integer("message_id")
    .notNull()
    .references(() => messages.id, { onDelete: "cascade" }),
  original: text("original").notNull(),
  corrected: text("corrected").notNull(),
  explanation: text("explanation").notNull(),
  createdAt: createdAt(),
});

export const verdicts = ["correct", "partly", "wrong"] as const;

export type Verdict = (typeof verdicts)[number];

export const readingKinds = ["reading", "listening"] as const;

export const readings = sqliteTable("readings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: readingKinds }).notNull().default("reading"),
  topic: text("topic").notNull(),
  level: text("level", { enum: levels }).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  questions: text("questions", { mode: "json" }).$type<string[]>().notNull(),
  createdAt: createdAt(),
});

export const readingAnswers = sqliteTable("reading_answers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  readingId: integer("reading_id")
    .notNull()
    .references(() => readings.id, { onDelete: "cascade" }),
  questionIndex: integer("question_index").notNull(),
  answer: text("answer").notNull(),
  verdict: text("verdict", { enum: verdicts }).notNull(),
  feedback: text("feedback").notNull(),
  createdAt: createdAt(),
});

export const dictationAnswers = sqliteTable("dictation_answers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  readingId: integer("reading_id")
    .notNull()
    .references(() => readings.id, { onDelete: "cascade" }),
  lineIndex: integer("line_index").notNull(),
  answer: text("answer").notNull(),
  createdAt: createdAt(),
});

export const vocabulary = sqliteTable("vocabulary", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lemma: text("lemma").notNull().unique(),
  translation: text("translation").notNull(),
  example: text("example").notNull(),
  readingId: integer("reading_id").references(() => readings.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});
