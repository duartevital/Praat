import assert from "node:assert/strict";
import { test } from "node:test";
import { bodyToLines, hasForeignScript, linesToBody } from "./dialogue.ts";

const lines = [
  { speaker: "Sanne", text: "Hoi Tom! Hoe gaat het?" },
  { speaker: "Tom", text: "Goed, dank je. En met jou?" },
  { speaker: "Sanne", text: "Ook goed." },
];

test("lines become one 'Name: text' paragraph each", () => {
  assert.equal(linesToBody(lines), "Sanne: Hoi Tom! Hoe gaat het?\n\nTom: Goed, dank je. En met jou?\n\nSanne: Ook goed.");
});

test("a body turns back into the same lines", () => {
  assert.deepEqual(bodyToLines(linesToBody(lines)), lines);
});

test("a colon inside the text stays in the text", () => {
  const withColon = [{ speaker: "Tom", text: "Ze zei: tot morgen." }];
  assert.deepEqual(bodyToLines(linesToBody(withColon)), withColon);
});

test("line breaks and extra spaces inside a line are flattened", () => {
  const messy = [{ speaker: " Sanne ", text: "Hoi.\n\nTot  straks. " }];
  assert.deepEqual(bodyToLines(linesToBody(messy)), [{ speaker: "Sanne", text: "Hoi. Tot straks." }]);
});

test("a colon in a name is dropped, so the name still ends at the first colon", () => {
  assert.deepEqual(bodyToLines(linesToBody([{ speaker: "Tom:", text: "Hallo." }])), [{ speaker: "Tom", text: "Hallo." }]);
});

test("a word in another script is found", () => {
  assert.equal(hasForeignScript("Dat is acht सात twee..."), true);
  assert.equal(hasForeignScript("Dat is acht семь twee..."), true);
  assert.equal(hasForeignScript("Dat is ७ euro."), true);
});

test("Dutch with accents, digits and punctuation is fine", () => {
  assert.equal(hasForeignScript("Eén café, twee ideeën… ‘s Avonds om 8 uur kost het € 2,50 – oké?"), false);
});
