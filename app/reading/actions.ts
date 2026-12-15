"use server";

import { generateText, Output } from "ai";
import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { db, getLevel } from "@/lib/db";
import { gradeReadingInstructions, gradeReadingPrompt, readingInstructions, readingPrompt } from "@/lib/prompts";
import { readingAnswers, readings, verdicts, vocabulary } from "@/lib/schema";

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

const Word = z.object({
  lemma: z.string().trim().min(1).max(100),
  translation: z.string().trim().min(1).max(200),
  example: z.string().trim().min(1).max(1000),
  readingId: z.number().int().positive(),
});

export async function saveWord(word: z.infer<typeof Word>): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = Word.safeParse(word);
  if (!parsed.success) return { ok: false, error: "Invalid word." };
  await db.insert(vocabulary).values(parsed.data).onConflictDoNothing({ target: vocabulary.lemma });
  refresh();
  return { ok: true };
}

const Answers = z.array(z.string().trim().min(1).max(1000));

const Grades = z.object({
  results: z.array(z.object({ verdict: z.enum(verdicts), feedback: z.string().min(1) })),
});

export async function gradeReading(readingId: number, answers: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = Answers.safeParse(answers);
  if (!parsed.success) return { ok: false, error: "Answer every question first." };

  const reading = await db.select().from(readings).where(eq(readings.id, readingId)).get();
  if (!reading) return { ok: false, error: "Reading not found." };
  if (parsed.data.length !== reading.questions.length) return { ok: false, error: "Answer every question." };
  const graded = await db.select({ id: readingAnswers.id }).from(readingAnswers).where(eq(readingAnswers.readingId, readingId)).get();
  if (graded) return { ok: false, error: "This reading is already graded." };
  if (!hasApiKey()) return { ok: false, error: missingKey };

  const items = reading.questions.map((question, i) => ({ question, answer: parsed.data[i] }));
  const instructions = gradeReadingInstructions(reading.level);
  const prompt = gradeReadingPrompt(reading.body, items);
  try {
    const { output } = await generateText({ model, instructions, prompt, output: Output.object({ schema: Grades }) });
    console.log("[ai]", { model: MODEL_ID, instructions, prompt, output });
    if (output.results.length !== items.length) return { ok: false, error: "Grading came back incomplete. Try again." };
    await db.insert(readingAnswers).values(
      output.results.map((r, i) => ({ readingId, questionIndex: i, answer: items[i].answer, ...r })),
    );
  } catch (error) {
    console.error("[ai]", error);
    return { ok: false, error: describeAiError(error) };
  }
  refresh();
  return { ok: true };
}
