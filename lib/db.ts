import { mkdirSync } from "node:fs";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

mkdirSync("data", { recursive: true });

export const db = drizzle({
  connection: { url: schema.DB_URL },
  schema,
});

export async function getLevel() {
  const row = await db.query.settings.findFirst();
  if (row) return row.level;
  const [created] = await db.insert(schema.settings).values({ id: 1 }).returning();
  return created.level;
}

export async function setLevel(level: schema.Level) {
  await db
    .insert(schema.settings)
    .values({ id: 1, level })
    .onConflictDoUpdate({ target: schema.settings.id, set: { level } });
}
