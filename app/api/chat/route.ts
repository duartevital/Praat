import { streamText, type ModelMessage, type TextStreamPart, type ToolSet } from "ai";
import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { describeAiError, hasApiKey, model, MODEL_ID } from "@/lib/ai";
import { db } from "@/lib/db";
import { getScenario, tutorSystemPrompt } from "@/lib/prompts";
import { conversations, messages } from "@/lib/schema";

const Body = z.object({
  conversationId: z.number().int().positive(),
  text: z.string().trim().min(1).max(2000),
});

type Parts = AsyncIterator<TextStreamPart<ToolSet>>;

export async function POST(request: Request) {
  await connection();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Invalid request.");
  const { conversationId, text } = parsed.data;

  if (!hasApiKey()) {
    return fail(500, "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local and restart the dev server.");
  }

  const conversation = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .get();
  const scenario = conversation && getScenario(conversation.scenario);
  if (!conversation || !scenario) return fail(404, "Conversation not found.");

  const [userMessage] = await db
    .insert(messages)
    .values({ conversationId, role: "user", content: text })
    .returning({ id: messages.id });

  const history = await db
    .select({ role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.id));

  const instructions = tutorSystemPrompt(conversation.level, scenario);
  const result = streamText({
    model,
    instructions,
    messages: history.map(toModelMessage),
  });

  const parts: Parts = result.stream[Symbol.asyncIterator]();
  let first: string;
  try {
    first = await firstText(parts);
  } catch (error) {
    console.error("[ai]", error);
    return fail(502, describeAiError(error));
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
      void pump(controller);
    },
  });

  async function pump(controller: ReadableStreamDefaultController<Uint8Array>) {
    let reply = first;
    try {
      for (let part = await parts.next(); !part.done; part = await parts.next()) {
        if (part.value.type === "error") throw part.value.error;
        if (part.value.type === "text-delta") {
          reply += part.value.text;
          controller.enqueue(encoder.encode(part.value.text));
        }
      }
      await db.insert(messages).values({ conversationId, role: "tutor", content: reply });
      console.log("[ai]", { model: MODEL_ID, instructions, history, reply });
      controller.close();
    } catch (error) {
      console.error("[ai]", error);
      controller.error(error);
    }
  }

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Message-Id": String(userMessage.id) },
  });
}

async function firstText(parts: Parts) {
  for (let part = await parts.next(); !part.done; part = await parts.next()) {
    if (part.value.type === "error") throw part.value.error;
    if (part.value.type === "text-delta" && part.value.text) return part.value.text;
  }
  throw new Error("The model returned no text.");
}

function toModelMessage(message: { role: "user" | "tutor"; content: string }): ModelMessage {
  return message.role === "user"
    ? { role: "user", content: message.content }
    : { role: "assistant", content: message.content };
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}
