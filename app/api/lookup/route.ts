import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { lookupWord } from "@/lib/dictionary";
import { vocabulary } from "@/lib/schema";

const Body = z.object({ word: z.string().trim().min(1).max(50) });

export async function POST(request: Request) {
  await connection();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  const word = parsed.data.word;

  const saved = await db.select().from(vocabulary).where(eq(vocabulary.lemma, word.toLowerCase())).get();
  if (saved) {
    return Response.json({ source: "saved", senses: [{ lemma: saved.lemma, partOfSpeech: "", translation: saved.translation }] });
  }

  try {
    const senses = await lookupWord(word);
    if (process.env.NODE_ENV === "development") console.log("[dictionary]", { word, senses });
    return Response.json({ source: "dictionary", senses });
  } catch (error) {
    console.error("[dictionary]", error);
    return Response.json({ error: "Dictionary lookup failed. Try “Explain in this sentence”." }, { status: 502 });
  }
}
