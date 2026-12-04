import { generateText, Output } from "ai";
import { connection } from "next/server";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { explainInstructions, explainPrompt } from "@/lib/prompts";

const Body = z.object({
  word: z.string().trim().min(1).max(50),
  sentence: z.string().trim().min(1).max(1000),
});

const Explanation = z.object({
  lemma: z.string().trim().min(1),
  translation: z.string().trim().min(1),
  note: z.string().trim(),
});

export async function POST(request: Request) {
  await connection();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Invalid request.");
  if (!hasApiKey()) {
    return fail(500, "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server.");
  }

  const instructions = explainInstructions();
  const prompt = explainPrompt(parsed.data.word, parsed.data.sentence);
  try {
    const { output } = await generateText({ model, instructions, prompt, output: Output.object({ schema: Explanation }) });
    console.log("[ai]", { model: MODEL_ID, prompt, output });
    return Response.json(output);
  } catch (error) {
    console.error("[ai]", error);
    return fail(502, describeAiError(error));
  }
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}
