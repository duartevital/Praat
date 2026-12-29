import type { DialogueLine } from "./ai";

export type DictationWord =
  | { status: "right" | "missing" | "extra"; text: string }
  | { status: "wrong"; text: string; typed: string };

export type DictationResult = { words: DictationWord[]; right: number; total: number };

const MAX_LINES = 3;
const MIN_WORDS = 4;
const MAX_WORDS = 12;

export function pickDictationLines(lines: DialogueLine[]) {
  const suitable = lines
    .map((line, index) => ({ index, words: words(line.text).length }))
    .filter((line) => line.words >= MIN_WORDS && line.words <= MAX_WORDS)
    .map((line) => line.index);
  if (suitable.length <= MAX_LINES) return suitable;
  return [0, 1, 2].map((k) => suitable[Math.round((k * (suitable.length - 1)) / 2)]);
}

export function compareDictation(expected: string, typed: string): DictationResult {
  const want = words(expected);
  const got = words(typed);
  const same = (i: number, j: number) => key(want[i]) === key(got[j]);

  const cost = want.map(() => new Array<number>(got.length + 1).fill(0));
  cost.push(got.map((_, j) => got.length - j).concat(0));
  for (let i = want.length - 1; i >= 0; i--) {
    cost[i][got.length] = want.length - i;
    for (let j = got.length - 1; j >= 0; j--) {
      cost[i][j] = Math.min(cost[i + 1][j + 1] + (same(i, j) ? 0 : 1), cost[i + 1][j] + 1, cost[i][j + 1] + 1);
    }
  }

  const result: DictationWord[] = [];
  let i = 0;
  let j = 0;
  while (i < want.length || j < got.length) {
    const both = i < want.length && j < got.length;
    if (both && same(i, j) && cost[i][j] === cost[i + 1][j + 1]) {
      result.push({ status: "right", text: want[i++] });
      j++;
    } else if (both && cost[i][j] === cost[i + 1][j + 1] + 1) {
      result.push({ status: "wrong", text: want[i++], typed: got[j++] });
    } else if (i < want.length && cost[i][j] === cost[i + 1][j] + 1) {
      result.push({ status: "missing", text: want[i++] });
    } else {
      result.push({ status: "extra", text: got[j++] });
    }
  }

  return { words: result, right: result.filter((word) => word.status === "right").length, total: want.length };
}

function words(text: string) {
  return text.split(/\s+/).filter((word) => key(word) !== "");
}

function key(word: string) {
  return word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}
