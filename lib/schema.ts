import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const DB_URL = "file:./data/praat.db";

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  level: text("level", { enum: ["A1", "A2", "B1", "B2"] })
    .notNull()
    .default("A2"),
});
