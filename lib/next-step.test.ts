import assert from "node:assert/strict";
import { test } from "node:test";
import { pickNextStep, type NextStepFacts } from "./next-step.ts";

const scenarioIds = ["bakery", "doctor", "free", "small-talk"];
const topics = ["Daily life", "Travel", "Work"];
const situations = ["At the supermarket", "In a café", "At work"];

const first = new Date("2026-12-01T10:00:00Z");
const second = new Date("2026-12-01T11:00:00Z");
const third = new Date("2026-12-01T12:00:00Z");

function conversation(scenario: string, mistakes: number, at: Date): NextStepFacts["conversation"] {
  return { id: 1, scenario, mistakes, at };
}

function reading(topic: string, graded: boolean, at: Date): NextStepFacts["reading"] {
  return { id: 7, title: "De markt", topic, graded, at };
}

function listening(topic: string, graded: boolean, at: Date): NextStepFacts["listening"] {
  return { id: 9, title: "Bij de bakker", topic, graded, at };
}

function pick(facts: Partial<NextStepFacts>) {
  return pickNextStep({ conversation: null, reading: null, listening: null, ...facts }, scenarioIds, topics, situations);
}

test("empty DB: the first scenario", () => {
  assert.deepEqual(pick({}), { kind: "conversation", scenario: "bakery", mistakesLastTime: 0 });
});

test("latest reading ungraded: finish it, even after a newer conversation", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 2, second), reading: reading("Travel", false, first) }), {
    kind: "finish-reading",
    readingId: 7,
    title: "De markt",
  });
});

test("latest listening ungraded: finish it, even after a newer conversation", () => {
  assert.deepEqual(
    pick({
      conversation: conversation("bakery", 2, third),
      reading: reading("Travel", true, first),
      listening: listening("In a café", false, second),
    }),
    { kind: "finish-listening", listeningId: 9, title: "Bij de bakker" },
  );
});

test("a reading and a listening both ungraded: the newest first", () => {
  assert.deepEqual(pick({ reading: reading("Travel", false, first), listening: listening("In a café", false, second) }), {
    kind: "finish-listening",
    listeningId: 9,
    title: "Bij de bakker",
  });
  assert.deepEqual(pick({ reading: reading("Travel", false, second), listening: listening("In a café", false, first) }), {
    kind: "finish-reading",
    readingId: 7,
    title: "De markt",
  });
});

test("last was a conversation: the topic after the latest reading's topic", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, second), reading: reading("Daily life", true, first) }), {
    kind: "reading",
    topic: "Travel",
  });
});

test("last was a conversation: topic rotation wraps around", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, second), reading: reading("Work", true, first) }), {
    kind: "reading",
    topic: "Daily life",
  });
});

test("last was a conversation: a custom topic gives the first topic", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, second), reading: reading("Fietsen", true, first) }), {
    kind: "reading",
    topic: "Daily life",
  });
});

test("last was a conversation and no reading yet: the first topic", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 3, second) }), { kind: "reading", topic: "Daily life" });
});

test("last was a conversation, after an older listening: still a reading", () => {
  assert.deepEqual(
    pick({
      conversation: conversation("bakery", 0, third),
      reading: reading("Daily life", true, first),
      listening: listening("In a café", true, second),
    }),
    { kind: "reading", topic: "Travel" },
  );
});

test("last was a reading: the situation after the latest listening's", () => {
  assert.deepEqual(
    pick({
      conversation: conversation("bakery", 2, second),
      reading: reading("Travel", true, third),
      listening: listening("At the supermarket", true, first),
    }),
    { kind: "listening", topic: "In a café" },
  );
});

test("last was a reading: situation rotation wraps around", () => {
  assert.deepEqual(pick({ reading: reading("Travel", true, second), listening: listening("At work", true, first) }), {
    kind: "listening",
    topic: "At the supermarket",
  });
});

test("last was a reading: a custom situation gives the first situation", () => {
  assert.deepEqual(pick({ reading: reading("Travel", true, second), listening: listening("Op de camping", true, first) }), {
    kind: "listening",
    topic: "At the supermarket",
  });
});

test("last was a reading and no listening yet: the first situation", () => {
  assert.deepEqual(pick({ conversation: conversation("doctor", 2, first), reading: reading("Travel", true, second) }), {
    kind: "listening",
    topic: "At the supermarket",
  });
});

test("last was a listening, latest conversation had mistakes: practice it again", () => {
  assert.deepEqual(
    pick({
      conversation: conversation("doctor", 2, first),
      reading: reading("Travel", true, second),
      listening: listening("In a café", true, third),
    }),
    { kind: "conversation", scenario: "doctor", mistakesLastTime: 2 },
  );
});

test("last was a listening, latest conversation had no mistakes: the next scenario", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, first), listening: listening("In a café", true, second) }), {
    kind: "conversation",
    scenario: "doctor",
    mistakesLastTime: 0,
  });
});

test("last was a listening and no conversation yet: the first scenario", () => {
  assert.deepEqual(pick({ listening: listening("In a café", true, second) }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});

test("scenario rotation skips free", () => {
  assert.deepEqual(pick({ conversation: conversation("doctor", 0, first), listening: listening("In a café", true, second) }), {
    kind: "conversation",
    scenario: "small-talk",
    mistakesLastTime: 0,
  });
});

test("scenario rotation wraps around", () => {
  assert.deepEqual(pick({ conversation: conversation("small-talk", 0, first), listening: listening("In a café", true, second) }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});

test("scenario rotation after a free chat without mistakes: the first scenario", () => {
  assert.deepEqual(pick({ conversation: conversation("free", 0, first), listening: listening("In a café", true, second) }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});
