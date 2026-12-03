import type { Level } from "./schema";

export const scenarios = [
  {
    id: "bakery",
    label: "At the bakery",
    setting: "Je werkt in een Nederlandse bakkerij. Ik ben een klant die iets wil kopen.",
  },
  {
    id: "doctor",
    label: "At the doctor",
    setting: "Je bent huisarts. Ik ben een patiënt die op het spreekuur komt met een klacht.",
  },
  {
    id: "job-interview",
    label: "Job interview",
    setting: "Je bent een recruiter en je interviewt mij voor een baan.",
  },
  {
    id: "small-talk",
    label: "Small talk",
    setting: "Je bent een buurman of collega en we maken een praatje.",
  },
  {
    id: "free",
    label: "Free chat",
    setting: "Je bent een vriendelijke gesprekspartner. We praten over wat ik wil.",
  },
] as const;

export type Scenario = (typeof scenarios)[number];

export function getScenario(id: string): Scenario | undefined {
  return scenarios.find((s) => s.id === id);
}

export function tutorSystemPrompt(level: Level, scenario: Scenario) {
  return [
    "You are a friendly Dutch conversation partner for a learner of Dutch.",
    `The learner's CEFR level is ${level}. Use vocabulary and grammar that fit this level.`,
    `Role-play this situation, in Dutch: ${scenario.setting}`,
    "Always reply in Dutch only. Keep replies short: one to three sentences.",
    "Keep the conversation going: end most replies with a question or a prompt for the learner.",
    "Do not correct the learner's mistakes and do not explain grammar; corrections are handled elsewhere.",
    "If the learner writes in English or seems stuck, help briefly in simple Dutch and carry on.",
  ].join("\n");
}

export function openingPrompt() {
  return "Start the conversation with a short greeting that fits the situation.";
}

export function correctionInstructions(level: Level) {
  return [
    "You check short chat messages written in Dutch by a learner.",
    `The learner's CEFR level is ${level}.`,
    "List only real mistakes: grammar, spelling, word order, wrong word, wrong verb form, missing article or agreement.",
    `Ignore style preferences and choices that are acceptable at level ${level}. Ignore capitalisation and punctuation unless they change the meaning.`,
    "For each mistake give: original (the wrong fragment, copied exactly from the message), corrected (the fixed fragment), explanation (one short sentence in English).",
    "If the message has no mistakes, return an empty list. If the message is not in Dutch, return an empty list.",
  ].join("\n");
}

export function correctionPrompt(tutorMessage: string | undefined, text: string) {
  const context = tutorMessage ? `The tutor said: "${tutorMessage}"\n` : "";
  return `${context}The learner wrote: "${text}"`;
}
