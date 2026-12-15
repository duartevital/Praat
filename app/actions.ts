"use server";

import { redirect } from "next/navigation";
import { db, getLevel } from "@/lib/db";
import { getScenario } from "@/lib/prompts";
import { conversations, messages } from "@/lib/schema";

export async function startConversation(formData: FormData) {
  const scenario = getScenario(String(formData.get("scenario")));
  if (!scenario) throw new Error("Unknown scenario");

  const level = await getLevel();
  const [conversation] = await db
    .insert(conversations)
    .values({ scenario: scenario.id, level })
    .returning({ id: conversations.id });
  await db.insert(messages).values({ conversationId: conversation.id, role: "tutor", content: scenario.opening });

  redirect(`/chat/${conversation.id}`);
}

export async function startFreeChat(formData: FormData) {
  const text = String(formData.get("text") ?? "").trim();
  if (!text) return;

  const level = await getLevel();
  const [conversation] = await db
    .insert(conversations)
    .values({ scenario: "free", level })
    .returning({ id: conversations.id });

  redirect(`/chat/${conversation.id}?first=${encodeURIComponent(text)}`);
}
