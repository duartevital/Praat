import { generateText } from "ai";
import { connection } from "next/server";
import { hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { getLevel } from "@/lib/db";

export async function GET() {
  await connection();
  const level = await getLevel();

  if (!hasApiKey()) {
    return Response.json(
      { level, error: "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server." },
      { status: 500 },
    );
  }

  const prompt = `Write two short, friendly sentences in Dutch for a learner at CEFR level ${level}. Only the Dutch text.`;

  try {
    const { text, usage } = await generateText({ model, prompt });
    console.log("[ai]", { model: MODEL_ID, prompt, text, usage });
    return Response.json({ model: MODEL_ID, level, text });
  } catch (error) {
    console.error("[ai]", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: `Gemini call failed: ${message}` }, { status: 502 });
  }
}
