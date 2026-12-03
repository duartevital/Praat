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
