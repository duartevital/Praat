"use server";

import { generateText, Output } from "ai";
import { redirect } from "next/navigation";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { db, getLevel } from "@/lib/db";
import { readingInstructions, readingPrompt } from "@/lib/prompts";
import { readings } from "@/lib/schema";

const Reading = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  questions: z.array(z.string().min(1)).min(3).max(5),
});

const Topic = z.string().trim().min(1).max(100);

const missingKey = "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server.";

export type CreateReadingState = { error: string } | null;

export async function createReading(_prev: CreateReadingState, formData: FormData): Promise<CreateReadingState> {
  const choice = formData.get("topic");
  const topic = Topic.safeParse(choice === "custom" ? formData.get("custom") : choice);
  if (!topic.success) return { error: "Type a topic (up to 100 characters)." };
  if (!hasApiKey()) return { error: missingKey };

  const level = await getLevel();
  const instructions = readingInstructions(level);
  const prompt = readingPrompt(topic.data);
  let id: number;
  try {
    const { output } = await generateText({ model, instructions, prompt, output: Output.object({ schema: Reading }) });
    console.log("[ai]", { model: MODEL_ID, instructions, prompt, output });
    const [row] = await db
      .insert(readings)
      .values({ topic: topic.data, level, ...output })
      .returning({ id: readings.id });
    id = row.id;
  } catch (error) {
    console.error("[ai]", error);
    return { error: describeAiError(error) };
  }
  redirect(`/reading/${id}`);
}
