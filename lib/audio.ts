import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const AUDIO_DIR = path.join("data", "audio");

export function audioFile(readingId: number) {
  return path.join(AUDIO_DIR, `${readingId}.wav`);
}

export function hasAudio(readingId: number) {
  return existsSync(audioFile(readingId));
}

export async function saveAudio(bytes: Uint8Array, readingId: number) {
  await mkdir(AUDIO_DIR, { recursive: true });
  await writeFile(audioFile(readingId), bytes);
}
