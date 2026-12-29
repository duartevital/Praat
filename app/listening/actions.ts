"use server";

import { generateText, Output } from "ai";
import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID, speakDialogue, speakLine } from "@/lib/ai";
import { hasAudio, readAudio, saveAudio } from "@/lib/audio";
import { cutLine } from "@/lib/cut-audio";
import { db, getLevel } from "@/lib/db";
import { bodyToLines, hasForeignScript, linesToBody } from "@/lib/dialogue";
import { pickDictationLines } from "@/lib/dictation";
import { listeningInstructions, listeningPrompt } from "@/lib/prompts";
import { dictationAnswers, readings } from "@/lib/schema";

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
    if (hasForeignScript([output.title, body, ...output.questions].join(" "))) {
      return { error: "The dialogue came back with a word that isn't Dutch. Try again." };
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

type Result = { ok: true } | { ok: false; error: string };

function findListening(listeningId: number) {
  return db
    .select({ body: readings.body })
    .from(readings)
    .where(and(eq(readings.id, listeningId), eq(readings.kind, "listening")))
    .get();
}

async function makeAudioFile(listeningId: number, lineIndex: number | undefined, speak: () => Promise<Uint8Array>): Promise<Result> {
  if (hasAudio(listeningId, lineIndex)) return { ok: true };
  if (!hasApiKey()) return { ok: false, error: missingKey };
  try {
    await saveAudio(await speak(), listeningId, lineIndex);
  } catch (error) {
    console.error("[ai]", error);
    return { ok: false, error: describeAiError(error) };
  }
  return { ok: true };
}

export async function makeAudio(listeningId: number): Promise<Result> {
  const listening = await findListening(listeningId);
  if (!listening) return { ok: false, error: "Listening not found." };

  const result = await makeAudioFile(listeningId, undefined, () => speakDialogue(bodyToLines(listening.body)));
  if (result.ok) refresh();
  return result;
}

export async function makeLineAudio(listeningId: number, lineIndex: number): Promise<Result> {
  const listening = await findListening(listeningId);
  if (!listening) return { ok: false, error: "Listening not found." };
  const lines = bodyToLines(listening.body);
  if (!pickDictationLines(lines).includes(lineIndex)) return { ok: false, error: "That line is not part of the dictation." };

  if (hasAudio(listeningId) && !hasAudio(listeningId, lineIndex)) {
    const cut = cutLine(await readAudio(listeningId), lines.map((line) => line.text), lineIndex);
    if (cut) await saveAudio(cut, listeningId, lineIndex);
  }
  return makeAudioFile(listeningId, lineIndex, () => speakLine(lines, lineIndex));
}

const DictationAnswers = z.array(z.string().trim().max(500));

export async function checkDictation(listeningId: number, answers: string[]): Promise<Result> {
  const parsed = DictationAnswers.safeParse(answers);
  const listening = await findListening(listeningId);
  if (!listening) return { ok: false, error: "Listening not found." };
  const picked = pickDictationLines(bodyToLines(listening.body));
  if (!parsed.success || parsed.data.length !== picked.length || parsed.data.every((answer) => answer === "")) {
    return { ok: false, error: "Type what you hear first." };
  }
  const done = await db
    .select({ id: dictationAnswers.id })
    .from(dictationAnswers)
    .where(eq(dictationAnswers.readingId, listeningId))
    .get();
  if (done) return { ok: false, error: "This dictation is already checked." };

  await db
    .insert(dictationAnswers)
    .values(picked.map((lineIndex, i) => ({ readingId: listeningId, lineIndex, answer: parsed.data[i] })));
  refresh();
  return { ok: true };
}
