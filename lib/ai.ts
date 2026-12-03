import { google } from "@ai-sdk/google";
import { APICallError, RetryError } from "ai";

export const MODEL_ID = "gemini-3.5-flash-lite";

export const model = google(MODEL_ID);

export function hasApiKey() {
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

export function describeAiError(error: unknown) {
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  if (APICallError.isInstance(cause) && cause.statusCode === 429) {
    return "Gemini free-tier rate limit reached. Wait a minute and try again.";
  }
  const message = cause instanceof Error ? cause.message : "Unknown error";
  return `Gemini call failed: ${message}`;
}
