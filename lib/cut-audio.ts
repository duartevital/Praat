const FRAME_SECONDS = 0.01;
const SILENCE = 0.02;
const MIN_PAUSE = 0.15;
const PADDING = 0.1;
const MAX_PACE_DIFFERENCE = 1.8;
const SHORT_LINE_SLACK = 0.5;

type Span = { start: number; end: number };

type Wav = { samples: Int16Array; rate: number };

export function cutLine(bytes: Uint8Array, texts: string[], index: number): Uint8Array | null {
  const wav = readWav(bytes);
  if (!wav) return null;
  const spans = findLines(wav, texts);
  if (!spans) return null;
  const start = Math.max(0, spans[index].start - PADDING);
  const end = spans[index].end + PADDING;
  return writeWav(wav.samples.subarray(Math.round(start * wav.rate), Math.round(end * wav.rate)), wav.rate);
}

function findLines(wav: Wav, texts: string[]): Span[] | null {
  const sounds = findSounds(wav);
  if (sounds.length < texts.length) return null;

  const speech = sounds.reduce((sum, sound) => sum + sound.end - sound.start, 0);
  const letters = texts.map(countLetters);
  const allLetters = letters.reduce((sum, count) => sum + count, 0);
  const expected = letters.map((count) => (count / allLetters) * speech);

  const spans = splitByPace(sounds, expected);
  const plausible = spans.every((span, i) => Math.abs(paceDifference(span.end - span.start, expected[i])) < Math.log(MAX_PACE_DIFFERENCE));
  return plausible ? spans : null;
}

// Finds the split where the longest pauses fall between lines and each line lasts about as long as its text suggests.
function splitByPace(sounds: Span[], expected: number[]): Span[] {
  const best = expected.map(() => sounds.map(() => ({ cost: Infinity, from: 0 })));
  expected.forEach((seconds, line) => {
    for (let last = line; last < sounds.length; last++) {
      for (let from = line; from <= last; from++) {
        if (line === 0 && from > 0) break;
        const before = line === 0 ? 0 : best[line - 1][from - 1].cost - (sounds[from].start - sounds[from - 1].end);
        const cost = before + paceDifference(sounds[last].end - sounds[from].start, seconds) ** 2;
        if (cost < best[line][last].cost) best[line][last] = { cost, from };
      }
    }
  });

  const spans: Span[] = [];
  let last = sounds.length - 1;
  for (let line = expected.length - 1; line >= 0; line--) {
    const { from } = best[line][last];
    spans.unshift({ start: sounds[from].start, end: sounds[last].end });
    last = from - 1;
  }
  return spans;
}

function paceDifference(actual: number, expected: number) {
  return Math.log((actual + SHORT_LINE_SLACK) / (expected + SHORT_LINE_SLACK));
}

function findSounds({ samples, rate }: Wav): Span[] {
  const size = Math.round(rate * FRAME_SECONDS);
  const levels: number[] = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += samples[j] * samples[j];
    levels.push(Math.sqrt(sum / size));
  }
  const threshold = levels.reduce((max, level) => Math.max(max, level), 0) * SILENCE;

  const sounds: Span[] = [];
  levels.forEach((level, i) => {
    if (level <= threshold) return;
    const start = i * FRAME_SECONDS;
    const previous = sounds.at(-1);
    if (previous && start - previous.end < MIN_PAUSE) previous.end = start + FRAME_SECONDS;
    else sounds.push({ start, end: start + FRAME_SECONDS });
  });
  return sounds;
}

function countLetters(text: string) {
  return Math.max(1, text.replace(/[^\p{L}\p{N}]/gu, "").length);
}

function readWav(bytes: Uint8Array): Wav | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 12 || tag(bytes, 0) !== "RIFF" || tag(bytes, 8) !== "WAVE") return null;
  let rate = 0;
  for (let at = 12; at + 8 <= bytes.length; ) {
    const size = view.getUint32(at + 4, true);
    const start = at + 8;
    if (tag(bytes, at) === "fmt ") {
      const isMono16BitPcm = view.getUint16(start, true) === 1 && view.getUint16(start + 2, true) === 1 && view.getUint16(start + 14, true) === 16;
      if (!isMono16BitPcm) return null;
      rate = view.getUint32(start + 4, true);
    }
    if (tag(bytes, at) === "data") {
      if (!rate) return null;
      const end = Math.min(start + size, bytes.length);
      const samples = new Int16Array(Math.floor((end - start) / 2));
      for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(start + i * 2, true);
      return { samples, rate };
    }
    at = start + size + (size % 2);
  }
  return null;
}

function writeWav(samples: Int16Array, rate: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => bytes.set(new TextEncoder().encode(value), at);
  text(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => view.setInt16(44 + i * 2, sample, true));
  return bytes;
}

function tag(bytes: Uint8Array, at: number) {
  return String.fromCharCode(...bytes.subarray(at, at + 4));
}
