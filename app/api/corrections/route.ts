import { generateText, Output } from "ai";
import { and, desc, eq, lt } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { db } from "@/lib/db";
import { correctionInstructions, correctionPrompt } from "@/lib/prompts";
import { conversations, messages, mistakes } from "@/lib/schema";

const Body = z.object({ messageId: z.number().int().positive() });

const Correction = z.object({
  mistakes: z.array(
    z.object({
      original: z.string().min(1),
      corrected: z.string().min(1),
      explanation: z.string().min(1),
    }),
  ),
});

export async function POST(request: Request) {
  await connection();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Invalid request.");
  const { messageId } = parsed.data;

  if (!hasApiKey()) {
    return fail(500, "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server.");
  }

  const message = await db
    .select({ content: messages.content, role: messages.role, level: conversations.level, conversationId: messages.conversationId })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(eq(messages.id, messageId))
    .get();
  if (!message || message.role !== "user") return fail(404, "Message not found.");

  const previous = await db
    .select({ content: messages.content })
    .from(messages)
    .where(and(eq(messages.conversationId, message.conversationId), lt(messages.id, messageId), eq(messages.role, "tutor")))
    .orderBy(desc(messages.id))
    .get();

  const instructions = correctionInstructions(message.level);
  const prompt = correctionPrompt(previous?.content, message.content);

  let found: z.infer<typeof Correction>["mistakes"];
  try {
    const { output } = await generateText({ model, instructions, prompt, output: Output.object({ schema: Correction }) });
    found = output.mistakes;
    console.log("[ai]", { model: MODEL_ID, instructions, prompt, output });
  } catch (error) {
    console.error("[ai]", error);
    return fail(502, describeAiError(error));
  }

  if (found.length > 0) {
    await db.insert(mistakes).values(found.map((m) => ({ ...m, messageId })));
  }
  return Response.json({ mistakes: found });
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}
