import assert from "node:assert/strict";
import { test } from "node:test";
import { pickNextStep, type NextStepFacts } from "./next-step.ts";

const scenarioIds = ["bakery", "doctor", "free", "small-talk"];
const topics = ["Daily life", "Travel", "Work"];

const earlier = new Date("2026-12-01T10:00:00Z");
const later = new Date("2026-12-01T11:00:00Z");

function conversation(scenario: string, mistakes: number, at: Date): NextStepFacts["conversation"] {
  return { id: 1, scenario, mistakes, at };
}

function reading(topic: string, graded: boolean, at: Date): NextStepFacts["reading"] {
  return { id: 7, title: "De markt", topic, graded, at };
}

function pick(facts: NextStepFacts) {
  return pickNextStep(facts, scenarioIds, topics);
}

test("empty DB: the first scenario", () => {
  assert.deepEqual(pick({ conversation: null, reading: null }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});

test("latest reading ungraded: finish it, even after a newer conversation", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 2, later), reading: reading("Travel", false, earlier) }), {
    kind: "finish-reading",
    readingId: 7,
    title: "De markt",
  });
});

test("last was a conversation: the topic after the latest reading's topic", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, later), reading: reading("Daily life", true, earlier) }), {
    kind: "reading",
    topic: "Travel",
  });
});

test("last was a conversation: topic rotation wraps around", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, later), reading: reading("Work", true, earlier) }), {
    kind: "reading",
    topic: "Daily life",
  });
});

test("last was a conversation: a custom topic gives the first topic", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, later), reading: reading("Fietsen", true, earlier) }), {
    kind: "reading",
    topic: "Daily life",
  });
});

test("last was a conversation and no reading yet: the first topic", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 3, later), reading: null }), {
    kind: "reading",
    topic: "Daily life",
  });
});

test("last was a reading, latest conversation had mistakes: practice it again", () => {
  assert.deepEqual(pick({ conversation: conversation("doctor", 2, earlier), reading: reading("Travel", true, later) }), {
    kind: "conversation",
    scenario: "doctor",
    mistakesLastTime: 2,
  });
});

test("last was a reading, latest conversation had no mistakes: the next scenario", () => {
  assert.deepEqual(pick({ conversation: conversation("bakery", 0, earlier), reading: reading("Travel", true, later) }), {
    kind: "conversation",
    scenario: "doctor",
    mistakesLastTime: 0,
  });
});

test("last was a reading and no conversation yet: the first scenario", () => {
  assert.deepEqual(pick({ conversation: null, reading: reading("Travel", true, later) }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});

test("scenario rotation skips free", () => {
  assert.deepEqual(pick({ conversation: conversation("doctor", 0, earlier), reading: reading("Travel", true, later) }), {
    kind: "conversation",
    scenario: "small-talk",
    mistakesLastTime: 0,
  });
});

test("scenario rotation wraps around", () => {
  assert.deepEqual(pick({ conversation: conversation("small-talk", 0, earlier), reading: reading("Travel", true, later) }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});

test("scenario rotation after a free chat without mistakes: the first scenario", () => {
  assert.deepEqual(pick({ conversation: conversation("free", 0, earlier), reading: reading("Travel", true, later) }), {
    kind: "conversation",
    scenario: "bakery",
    mistakesLastTime: 0,
  });
});
