"use server";

import { redirect } from "next/navigation";
import { db, getLevel } from "@/lib/db";
import { getScenario } from "@/lib/prompts";
import { conversations } from "@/lib/schema";

export async function startConversation(formData: FormData) {
  const scenario = getScenario(String(formData.get("scenario")));
  if (!scenario) throw new Error("Unknown scenario");

  const level = await getLevel();
  const [conversation] = await db
    .insert(conversations)
    .values({ scenario: scenario.id, level })
    .returning({ id: conversations.id });

  redirect(`/chat/${conversation.id}`);
}
