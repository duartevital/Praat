"use server";

import { generateText, Output } from "ai";
import { refresh } from "next/cache";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { setLevel } from "@/lib/db";
import { placementGradeInstructions, placementGradePrompt, placementQuestionsPrompt } from "@/lib/prompts";
import { levels } from "@/lib/schema";

const Level = z.enum(levels);

const Question = z.object({ level: Level, question: z.string().min(1) });
export type Question = z.infer<typeof Question>;

const Questions = z.object({ questions: z.array(Question).length(8) });

const Grade = z.object({ level: Level, reason: z.string().min(1) });
export type Grade = z.infer<typeof Grade>;

const Answers = z.array(Question.extend({ answer: z.string().max(1000) })).length(8);

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const missingKey = "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server.";

export async function createPlacement(): Promise<Result<Question[]>> {
  if (!hasApiKey()) return { ok: false, error: missingKey };
  const prompt = placementQuestionsPrompt();
  try {
    const { output } = await generateText({ model, prompt, output: Output.object({ schema: Questions }) });
    console.log("[ai]", { model: MODEL_ID, prompt, output });
    return { ok: true, data: output.questions };
  } catch (error) {
    console.error("[ai]", error);
    return { ok: false, error: describeAiError(error) };
  }
}

export async function gradePlacement(answers: z.infer<typeof Answers>): Promise<Result<Grade>> {
  const parsed = Answers.safeParse(answers);
  if (!parsed.success) return { ok: false, error: "Invalid answers." };
  if (!hasApiKey()) return { ok: false, error: missingKey };

  const instructions = placementGradeInstructions();
  const prompt = placementGradePrompt(parsed.data);
  try {
    const { output } = await generateText({ model, instructions, prompt, output: Output.object({ schema: Grade }) });
    console.log("[ai]", { model: MODEL_ID, instructions, prompt, output });
    return { ok: true, data: output };
  } catch (error) {
    console.error("[ai]", error);
    return { ok: false, error: describeAiError(error) };
  }
}

export async function saveLevel(level: string) {
  const parsed = Level.safeParse(level);
  if (!parsed.success) throw new Error("Invalid level");
  await setLevel(parsed.data);
  refresh();
}
