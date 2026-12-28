export type NextStepFacts = {
  conversation: { id: number; scenario: string; mistakes: number; at: Date } | null;
  reading: { id: number; title: string; topic: string; graded: boolean; at: Date } | null;
};

export type NextStep =
  | { kind: "finish-reading"; readingId: number; title: string }
  | { kind: "reading"; topic: string }
  | { kind: "conversation"; scenario: string; mistakesLastTime: number };

const FREE_CHAT = "free";

export function pickNextStep(
  facts: NextStepFacts,
  scenarioIds: readonly string[],
  topics: readonly string[],
): NextStep {
  const { conversation, reading } = facts;

  if (reading && !reading.graded) return { kind: "finish-reading", readingId: reading.id, title: reading.title };

  const lastWasConversation = conversation !== null && (reading === null || conversation.at > reading.at);
  if (lastWasConversation) return { kind: "reading", topic: itemAfter(topics, reading?.topic) };

  if (conversation && conversation.mistakes > 0) {
    return { kind: "conversation", scenario: conversation.scenario, mistakesLastTime: conversation.mistakes };
  }
  const rotation = scenarioIds.filter((id) => id !== FREE_CHAT);
  return { kind: "conversation", scenario: itemAfter(rotation, conversation?.scenario), mistakesLastTime: 0 };
}

function itemAfter(list: readonly string[], current: string | undefined) {
  const index = current === undefined ? -1 : list.indexOf(current);
  return list[(index + 1) % list.length];
}
