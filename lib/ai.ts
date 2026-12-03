import { google } from "@ai-sdk/google";

export const MODEL_ID = "gemini-3.5-flash-lite";

export const model = google(MODEL_ID);

export function hasApiKey() {
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}
