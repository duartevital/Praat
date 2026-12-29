import type { Level } from "./schema";

export const scenarios = [
  {
    id: "bakery",
    label: "At the bakery",
    setting: "Je werkt in een Nederlandse bakkerij. Ik ben een klant die iets wil kopen.",
    opening: "Goedemorgen! Wat mag het zijn?",
  },
  {
    id: "doctor",
    label: "At the doctor",
    setting: "Je bent huisarts. Ik ben een patiënt die op het spreekuur komt met een klacht.",
    opening: "Goedemiddag, kom binnen. Wat kan ik voor u doen?",
  },
  {
    id: "job-interview",
    label: "Job interview",
    setting: "Je bent een recruiter en je interviewt mij voor een baan.",
    opening: "Goedendag, welkom! Fijn dat u er bent. Kunt u iets over uzelf vertellen?",
  },
  {
    id: "small-talk",
    label: "Small talk",
    setting: "Je bent een buurman of collega en we maken een praatje.",
    opening: "Hoi! Hoe gaat het met je?",
  },
  {
    id: "free",
    label: "Free chat",
    setting: "Je bent een vriendelijke gesprekspartner. We praten over wat ik wil.",
    opening: "Hallo! Waar wil je vandaag over praten?",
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

export function placementQuestionsPrompt() {
  return [
    "Write a short Dutch placement check for a learner of Dutch.",
    "Give 8 questions: 2 at CEFR A1, 2 at A2, 2 at B1, 2 at B2, in that order.",
    "Each question is written in Dutch and asks for a short written answer of one or two sentences, in Dutch.",
    "Vary the topics and test grammar and vocabulary typical of each level (e.g. present tense, past tense, separable verbs, subordinate clauses, conditional, opinions).",
    "Do not include the answers.",
  ].join("\n");
}

export function placementGradeInstructions() {
  return [
    "You are a Dutch teacher placing a learner on the CEFR scale (A1, A2, B1 or B2).",
    "You get placement questions, each tagged with its target level, and the learner's answers.",
    "Judge grammar, vocabulary and whether the answer fits the question. Empty or English answers count as not answered.",
    "Choose the highest level whose questions the learner answers mostly correctly. If even the A1 questions go badly, choose A1.",
    "Give a reason of one or two short sentences in English.",
  ].join("\n");
}

export function placementGradePrompt(items: { level: Level; question: string; answer: string }[]) {
  return items
    .map((item, i) => `${i + 1}. [${item.level}] ${item.question}\nAnswer: ${item.answer.trim() || "(no answer)"}`)
    .join("\n\n");
}

export const readingTopics = [
  "Daily life",
  "Food and cooking",
  "Travel",
  "Work",
  "Weather and seasons",
  "Dutch culture",
  "A short news item",
  "A short story",
] as const;

const readingLength: Record<Level, string> = {
  A1: "about 80 words",
  A2: "about 150 words",
  B1: "about 250 words",
  B2: "about 350 words",
};

export function readingInstructions(level: Level) {
  return [
    "You write short Dutch reading texts for a learner of Dutch.",
    `The learner's CEFR level is ${level}. Use vocabulary and grammar that fit this level; a few slightly harder words are fine.`,
    `The text is ${readingLength[level]} long, written in natural Dutch, in short paragraphs separated by a blank line.`,
    "Give the text a short Dutch title.",
    "Then write 3 to 5 comprehension questions in Dutch about the text, in the order the answers appear. Each can be answered in one sentence from the text.",
    "Do not include the answers.",
  ].join("\n");
}

export function readingPrompt(topic: string) {
  return `Topic: ${topic}`;
}

export const listeningTopics = [
  "At the supermarket",
  "In a café",
  "At the train station",
  "Making an appointment",
  "Meeting a neighbour",
  "Weekend plans",
  "At work",
  "Asking for directions",
] as const;

const listeningLength: Record<Level, string> = {
  A1: "about 60 words",
  A2: "about 100 words",
  B1: "about 160 words",
  B2: "about 220 words",
};

export function listeningInstructions(level: Level) {
  return [
    "You write short Dutch dialogues that a learner of Dutch will listen to.",
    `The learner's CEFR level is ${level}. Use vocabulary and grammar that fit this level; a few slightly harder words are fine.`,
    "The dialogue is between exactly two people, a woman and a man, in an everyday situation. Give each a common Dutch first name. The woman speaks first and they take turns.",
    `The whole dialogue is ${listeningLength[level]} long, in natural spoken Dutch. Most lines are one or two short sentences of 4 to 12 words.`,
    "Write numbers, times, prices and dates as words (e.g. 'half drie', 'twee euro vijftig'), never as digits. No abbreviations.",
    "speaker: the first name only. text: only the words that are said, without the name, stage directions or quotation marks.",
    "Use only Dutch words, written in the Latin alphabet.",
    "Give the dialogue a short Dutch title.",
    "Then write 3 to 5 comprehension questions in Dutch about the dialogue, in the order the answers appear. Each can be answered in one sentence from the dialogue.",
    "Do not include the answers.",
  ].join("\n");
}

export function listeningPrompt(topic: string) {
  return `Situation: ${topic}`;
}

export function explainInstructions() {
  return [
    "You explain single Dutch words to an English-speaking learner of Dutch.",
    "You get a word and the sentence it appears in. Explain the word as it is used in that sentence.",
    "lemma: the dictionary form. Infinitive for verbs (the full separable verb if the word is part of one, e.g. 'inpakken'), singular for nouns, without the article, base form for adjectives.",
    "translation: a short English translation of the word in this context, a few words at most.",
    "note: one short English sentence on how the word works in this sentence (separable verb, part of a fixed expression, irregular form, false friend, or de/het for a noun).",
  ].join("\n");
}

export function explainPrompt(word: string, sentence: string) {
  return `Word: ${word}\nSentence: ${sentence}`;
}

export function gradeReadingInstructions(level: Level) {
  return [
    "You grade a learner's answers to comprehension questions about a Dutch text.",
    `The learner's CEFR level is ${level}. Answers are usually in Dutch${level === "A1" ? "; English answers are fine at A1" : ""}.`,
    "Grade understanding of the text, not grammar or spelling. An answer with mistakes that shows the right understanding is correct.",
    "verdict: 'correct' if the answer matches the text, 'partly' if it is incomplete or partly right, 'wrong' if it is wrong, off-topic or empty.",
    "feedback: one or two short sentences in English. For partly or wrong, say what the text actually says. You may briefly mention one obvious grammar mistake.",
    "Return one result per question, in the same order.",
  ].join("\n");
}

export function gradeReadingPrompt(body: string, items: { question: string; answer: string }[]) {
  const answers = items
    .map((item, i) => `${i + 1}. ${item.question}\nAnswer: ${item.answer.trim() || "(no answer)"}`)
    .join("\n\n");
  return `Text:\n${body}\n\nQuestions and answers:\n${answers}`;
}
