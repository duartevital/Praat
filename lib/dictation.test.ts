import assert from "node:assert/strict";
import { test } from "node:test";
import { compareDictation, pickDictationLines } from "./dictation.ts";

function statuses(expected: string, typed: string) {
  return compareDictation(expected, typed).words.map((word) => `${word.status}:${word.text}`);
}

function line(text: string) {
  return { speaker: "Sanne", text };
}

const short = line("Ja, dat klopt.");
const long = line("Ik ga morgen met de trein naar Amsterdam omdat ik daar een afspraak heb bij de tandarts.");
const good = (n: number) => line(`Dit is een goede zin nummer ${"x".repeat(n + 1)}.`);

test("exact match: every word right", () => {
  const result = compareDictation("Ik ga naar de markt.", "Ik ga naar de markt.");
  assert.equal(result.right, 5);
  assert.equal(result.total, 5);
  assert.ok(result.words.every((word) => word.status === "right"));
});

test("case, punctuation and accents are ignored", () => {
  const result = compareDictation("Eén koffie, alstublieft! Zo'n café is prima.", "een KOFFIE alstublieft zon cafe is prima");
  assert.equal(result.right, 7);
  assert.equal(result.total, 7);
});

test("right words keep the spelling of the correct sentence", () => {
  assert.deepEqual(statuses("Eén koffie, alstublieft!", "een koffie alstublieft"), ["right:Eén", "right:koffie,", "right:alstublieft!"]);
});

test("a wrong word is marked and carries what was typed", () => {
  const result = compareDictation("Ik zoek de melk.", "Ik zoek de mlek");
  assert.deepEqual(result.words[3], { status: "wrong", text: "melk.", typed: "mlek" });
  assert.equal(result.right, 3);
  assert.equal(result.total, 4);
});

test("a wrong, a missing and an extra word in one sentence", () => {
  assert.deepEqual(statuses("Die staat in gangpad vier naast de koffie.", "Die staat nu in gangpad vijf naast koffie"), [
    "right:Die",
    "right:staat",
    "extra:nu",
    "right:in",
    "right:gangpad",
    "wrong:vier",
    "right:naast",
    "missing:de",
    "right:koffie.",
  ]);
});

test("a missing first word does not mark the rest wrong", () => {
  assert.deepEqual(statuses("Ik ga naar huis.", "ga naar huis"), ["missing:Ik", "right:ga", "right:naar", "right:huis."]);
});

test("empty input: every word missing", () => {
  const result = compareDictation("Tot morgen dan.", "   ");
  assert.equal(result.right, 0);
  assert.equal(result.total, 3);
  assert.ok(result.words.every((word) => word.status === "missing"));
});

test("only lines of 4 to 12 words are picked", () => {
  assert.deepEqual(pickDictationLines([short, good(0), long, good(1)]), [1, 3]);
});

test("a dialogue with fewer than 3 suitable lines gives the ones there are", () => {
  assert.deepEqual(pickDictationLines([short, good(0), short]), [1]);
  assert.deepEqual(pickDictationLines([short, long]), []);
});

test("with more than 3 suitable lines: the first, the middle and the last", () => {
  const lines = [good(0), short, good(1), good(2), good(3), long, good(4), good(5), good(6)];
  assert.deepEqual(pickDictationLines(lines), [0, 4, 8]);
});

test("4 suitable lines give 3 different ones", () => {
  assert.deepEqual(pickDictationLines([good(0), good(1), good(2), good(3)]), [0, 2, 3]);
});
