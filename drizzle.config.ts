import { mkdirSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { DB_URL } from "./lib/schema";

mkdirSync("data", { recursive: true });

export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: DB_URL },
});
