import { google, type GoogleSpeechModelOptions } from "@ai-sdk/google";
import { APICallError, generateSpeech, RetryError } from "ai";

export const MODEL_ID = "gemini-3.5-flash-lite";

export const model = google(MODEL_ID);

export const SPEECH_MODEL_ID = "gemini-3.8-flash-tts";

const speechModel = google.speech(SPEECH_MODEL_ID);

const voices = ["Kore", "Puck"];

const speechStyle = "Everyday conversation, spoken clearly at a calm pace";

export type DialogueLine = { speaker: string; text: string };

function speakerNames(lines: DialogueLine[]) {
  return [...new Set(lines.map((line) => line.speaker))];
}

export async function speakDialogue(lines: DialogueLine[]) {
  const options: GoogleSpeechModelOptions = {
    multiSpeakerVoiceConfig: {
      speakerVoiceConfigs: speakerNames(lines).map((speaker, i) => ({
        speaker,
        voiceConfig: { prebuiltVoiceConfig: { voiceName: voices[i] } },
      })),
    },
    turns: lines.map(({ speaker, text }) => ({ text, speechMetadata: { speaker } })),
  };
  return speak(lines, { text: "", providerOptions: { google: options } });
}

export async function speakLine(lines: DialogueLine[], index: number) {
  const line = lines[index];
  const voice = voices[speakerNames(lines).indexOf(line.speaker)];
  return speak([line], { text: line.text, voice });
}

type SpeechInput = Pick<Parameters<typeof generateSpeech>[0], "text" | "voice" | "providerOptions">;

async function speak(lines: DialogueLine[], input: SpeechInput) {
  const { audio, warnings } = await generateSpeech({
    model: speechModel,
    language: "nl-NL",
    instructions: speechStyle,
    maxRetries: 0,
    ...input,
  });
  console.log("[ai]", { model: SPEECH_MODEL_ID, lines, bytes: audio.uint8Array.length, warnings });
  return audio.uint8Array;
}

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
