import assert from "node:assert/strict";
import { test } from "node:test";
import { cutLine } from "./cut-audio.ts";

const RATE = 24000;

type Part = { tone: number; level: number } | { pause: number };

function wav(parts: Part[], channels = 1) {
  const samples = parts.flatMap((part) =>
    "pause" in part
      ? new Array<number>(Math.round(part.pause * RATE)).fill(0)
      : Array.from({ length: Math.round(part.tone * RATE) }, (_, i) => Math.round(part.level * Math.sin(i / 10))),
  );
  const bytes = Buffer.alloc(44 + samples.length * 2);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(channels, 22);
  bytes.writeUInt32LE(RATE, 24);
  bytes.writeUInt32LE(RATE * 2 * channels, 28);
  bytes.writeUInt16LE(2 * channels, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => bytes.writeInt16LE(sample, 44 + i * 2));
  return new Uint8Array(bytes);
}

function measure(cut: Uint8Array | null) {
  assert.ok(cut);
  const buffer = Buffer.from(cut);
  assert.equal(buffer.toString("latin1", 0, 4), "RIFF");
  assert.equal(buffer.readUInt32LE(4), buffer.length - 8);
  assert.equal(buffer.readUInt32LE(24), RATE);
  assert.equal(buffer.readUInt32LE(40), buffer.length - 44);
  let peak = 0;
  for (let at = 44; at < buffer.length; at += 2) peak = Math.max(peak, Math.abs(buffer.readInt16LE(at)));
  return { seconds: (buffer.length - 44) / 2 / RATE, peak };
}

function assertLine(cut: Uint8Array | null, seconds: number, level: number) {
  const measured = measure(cut);
  assert.ok(Math.abs(measured.seconds - seconds) < 0.05, `${measured.seconds} s instead of ${seconds} s`);
  assert.ok(Math.abs(measured.peak - level) < level * 0.01, `peak ${measured.peak} instead of ${level}`);
}

const texts = ["a".repeat(20), "b".repeat(40), "c".repeat(30)];

test("each line is cut at the pauses, with a little room around it", () => {
  const audio = wav([{ tone: 1, level: 5000 }, { pause: 0.6 }, { tone: 2, level: 10000 }, { pause: 0.6 }, { tone: 1.5, level: 15000 }]);
  assertLine(cutLine(audio, texts, 0), 1.1, 5000);
  assertLine(cutLine(audio, texts, 1), 2.2, 10000);
  assertLine(cutLine(audio, texts, 2), 1.6, 15000);
});

test("a pause inside a line stays in that line, even when it is the longest", () => {
  const audio = wav([
    { tone: 1, level: 5000 },
    { pause: 0.5 },
    { tone: 1, level: 10000 },
    { pause: 0.7 },
    { tone: 1, level: 10000 },
    { pause: 0.5 },
    { tone: 1.5, level: 15000 },
  ]);
  assertLine(cutLine(audio, texts, 0), 1.1, 5000);
  assertLine(cutLine(audio, texts, 1), 2.9, 10000);
  assertLine(cutLine(audio, texts, 2), 1.6, 15000);
});

test("no cut when there are fewer pauses than lines need", () => {
  assert.equal(cutLine(wav([{ tone: 3, level: 5000 }, { pause: 0.6 }, { tone: 1.5, level: 5000 }]), texts, 0), null);
});

test("no cut when a line lasts far longer than its text suggests", () => {
  const audio = wav([{ tone: 4, level: 5000 }, { pause: 0.6 }, { tone: 1, level: 5000 }, { pause: 0.6 }, { tone: 1, level: 5000 }]);
  assert.equal(cutLine(audio, texts, 1), null);
});

test("no cut from silence, stereo or something that is not a WAV", () => {
  assert.equal(cutLine(wav([{ pause: 3 }]), texts, 0), null);
  assert.equal(cutLine(wav([{ tone: 1, level: 5000 }], 2), ["a"], 0), null);
  assert.equal(cutLine(new TextEncoder().encode("not a wav file at all"), texts, 0), null);
});
