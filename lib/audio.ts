import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const AUDIO_DIR = path.join("data", "audio");

export function audioFile(readingId: number, lineIndex?: number) {
  return path.join(AUDIO_DIR, lineIndex === undefined ? `${readingId}.wav` : `${readingId}-${lineIndex}.wav`);
}

export function hasAudio(readingId: number, lineIndex?: number) {
  return existsSync(audioFile(readingId, lineIndex));
}

export function readAudio(readingId: number) {
  return readFile(audioFile(readingId));
}

export async function saveAudio(bytes: Uint8Array, readingId: number, lineIndex?: number) {
  await mkdir(AUDIO_DIR, { recursive: true });
  await writeFile(audioFile(readingId, lineIndex), bytes);
}
