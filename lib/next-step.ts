type Text = { id: number; title: string; topic: string; graded: boolean; at: Date };

export type NextStepFacts = {
  conversation: { id: number; scenario: string; mistakes: number; at: Date } | null;
  reading: Text | null;
  listening: Text | null;
};

export type NextStep =
  | { kind: "finish-reading"; readingId: number; title: string }
  | { kind: "finish-listening"; listeningId: number; title: string }
  | { kind: "reading"; topic: string }
  | { kind: "listening"; topic: string }
  | { kind: "conversation"; scenario: string; mistakesLastTime: number };

const FREE_CHAT = "free";

export function pickNextStep(
  facts: NextStepFacts,
  scenarioIds: readonly string[],
  readingTopics: readonly string[],
  listeningTopics: readonly string[],
): NextStep {
  const { conversation, reading, listening } = facts;

  const readingOpen = reading !== null && !reading.graded;
  const listeningOpen = listening !== null && !listening.graded;
  if (listeningOpen && !(readingOpen && reading.at > listening.at)) {
    return { kind: "finish-listening", listeningId: listening.id, title: listening.title };
  }
  if (readingOpen) return { kind: "finish-reading", readingId: reading.id, title: reading.title };

  const last = lastActivity(facts);
  if (last === "conversation") return { kind: "reading", topic: itemAfter(readingTopics, reading?.topic) };
  if (last === "reading") return { kind: "listening", topic: itemAfter(listeningTopics, listening?.topic) };

  if (conversation && conversation.mistakes > 0) {
    return { kind: "conversation", scenario: conversation.scenario, mistakesLastTime: conversation.mistakes };
  }
  const rotation = scenarioIds.filter((id) => id !== FREE_CHAT);
  return { kind: "conversation", scenario: itemAfter(rotation, conversation?.scenario), mistakesLastTime: 0 };
}

function lastActivity(facts: NextStepFacts) {
  let last: keyof NextStepFacts | null = null;
  for (const kind of ["conversation", "reading", "listening"] as const) {
    const at = facts[kind]?.at;
    if (at && (last === null || at >= facts[last]!.at)) last = kind;
  }
  return last;
}

function itemAfter(list: readonly string[], current: string | undefined) {
  const index = current === undefined ? -1 : list.indexOf(current);
  return list[(index + 1) % list.length];
}
