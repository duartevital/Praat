"use server";

import { generateText, Output } from "ai";
import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID, speakDialogue } from "@/lib/ai";
import { hasAudio, saveAudio } from "@/lib/audio";
import { db, getLevel } from "@/lib/db";
import { bodyToLines, linesToBody } from "@/lib/dialogue";
import { listeningInstructions, listeningPrompt } from "@/lib/prompts";
import { readings } from "@/lib/schema";

const Listening = z.object({
  title: z.string().min(1),
  lines: z.array(z.object({ speaker: z.string().min(1).max(40), text: z.string().min(1) })).min(2),
  questions: z.array(z.string().min(1)).min(3).max(5),
});

const Topic = z.string().trim().min(1).max(100);

const missingKey = "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server.";

export type CreateListeningState = { error: string } | null;

export async function createListening(_prev: CreateListeningState, formData: FormData): Promise<CreateListeningState> {
  const choice = formData.get("topic");
  const topic = Topic.safeParse(choice === "custom" ? formData.get("custom") : choice);
  if (!topic.success) return { error: "Type a topic (up to 100 characters)." };
  if (!hasApiKey()) return { error: missingKey };

  const level = await getLevel();
  const instructions = listeningInstructions(level);
  const prompt = listeningPrompt(topic.data);
  let id: number;
  try {
    const { output } = await generateText({ model, instructions, prompt, output: Output.object({ schema: Listening }) });
    console.log("[ai]", { model: MODEL_ID, instructions, prompt, output });
    const body = linesToBody(output.lines);
    if (new Set(bodyToLines(body).map((line) => line.speaker)).size !== 2) {
      return { error: "The dialogue did not come back with two speakers. Try again." };
    }
    const [row] = await db
      .insert(readings)
      .values({ kind: "listening", topic: topic.data, level, title: output.title, body, questions: output.questions })
      .returning({ id: readings.id });
    id = row.id;
  } catch (error) {
    console.error("[ai]", error);
    return { error: describeAiError(error) };
  }
  redirect(`/listening/${id}`);
}

export async function makeAudio(listeningId: number): Promise<{ ok: true } | { ok: false; error: string }> {
  const listening = await db
    .select({ body: readings.body })
    .from(readings)
    .where(and(eq(readings.id, listeningId), eq(readings.kind, "listening")))
    .get();
  if (!listening) return { ok: false, error: "Listening not found." };

  if (!hasAudio(listeningId)) {
    if (!hasApiKey()) return { ok: false, error: missingKey };
    try {
      await saveAudio(await speakDialogue(bodyToLines(listening.body)), listeningId);
    } catch (error) {
      console.error("[ai]", error);
      return { ok: false, error: describeAiError(error) };
    }
  }
  refresh();
  return { ok: true };
}
