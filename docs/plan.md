# Praat — Plan

_Last updated: 2026-12-29._

**Active phase: Phase 5 (Speaking + voice conversation)**: phase file not written yet. Phases 1 to 4 are done: [`phases/phase-1-text-conversation.md`](phases/phase-1-text-conversation.md), [`phases/phase-2-reading.md`](phases/phase-2-reading.md), [`phases/phase-3-ui-and-flow.md`](phases/phase-3-ui-and-flow.md), [`phases/phase-4-listening.md`](phases/phase-4-listening.md). Each phase gets its own step-by-step file in `docs/phases/` when it becomes active. This file keeps goals, "done when" and status; the phase file keeps the steps.

## Goal

A personal, AI-native app to learn Dutch beyond Duolingo: reading, listening, speaking, and full 1-on-1 conversations with an AI tutor that adapts to my mistakes.

## Principles

- Simple and pragmatic. Build the smallest thing that works, then improve.
- No overengineering: no microservices, no auth, no abstractions "for later".
- One user (me). Runs locally first.
- AI generates the content. No hand-written curriculum.
- Every phase is a valid stopping point.
- AI only where the answer needs language understanding (writing, correcting, grading open answers). Plain code or free data first: validation, string comparison, dictionary lookups, scheduling.

## Stack

| Part | Choice |
|---|---|
| App | Next.js + TypeScript (frontend and backend in one) |
| LLM | Gemini API, free tier (Google AI Studio key) |
| LLM library | Vercel AI SDK (adding Claude or another provider later = new key + one config line) |
| Speech-to-text | Gemini audio input (fallback: browser Web Speech API) |
| Text-to-speech | Gemini TTS (fallback: browser speechSynthesis, nl-NL) |
| Database | SQLite + Drizzle (`@libsql/client` driver) |
| Dictionary | Wiktionary REST API (free, no key) for word lookups |
| Styling | Tailwind |

Free tier notes: rate limits apply; Google may use inputs to improve models. Don't enter work or sensitive personal data.

## Levels

- CEFR level (A1, A2, B1, B2) is a setting stored in the DB, passed into every prompt.
- Content is organized by topic within the current level.
- Short placement check in Phase 1; level-up suggestions in Phase 6.

## Phases

| # | Phase | Status |
|---|---|---|
| 0 | Setup | Done |
| 1 | Text conversation | Done |
| 2 | Reading | Done |
| 3 | UI and flow | Done |
| 4 | Listening | Done |
| 5 | Speaking + voice conversation | Active |
| 6 | Progress and adaptation | Not started |

### Phase 0 — Setup
- Next.js app, Tailwind, Drizzle + SQLite.
- `lib/ai.ts`: single place that picks the model (Gemini via AI SDK).
- `.env.local` with `GOOGLE_GENERATIVE_AI_API_KEY`.
- One test route that calls Gemini and returns Dutch text.
- `.env.example`, `.gitignore` for `.env.local` and `data/`.
- Fill in commands in `CLAUDE.md` and `docs/setup.md`.

**Done when:** `npm run dev` works and the test route returns a Gemini response.

### Phase 1 — Text conversation
- Chat UI with streaming responses.
- Tutor persona: speaks Dutch at my level, keeps the conversation going.
- Inline corrections: each of my messages gets a short correction + explanation.
- Scenario picker (bakery, doctor, job interview, small talk, free chat).
- Save conversations and mistakes to the DB.
- Simple placement check to set my starting level.

**Done when:** I can have a 10-minute conversation and see my corrected mistakes afterwards.

### Phase 2 — Reading
- Generate a short text at my level on a chosen topic.
- Tap a word → translation + save to vocabulary.
- 3–5 comprehension questions, AI-graded.

**Done when:** I can read a generated text, save words, and get graded answers.

### Phase 3 — UI and flow
Design reference: [chat-first home mockup](https://claude.ai/artifact/Bp7n1r72KG3ary4Hc4k69z) (4 screens: first visit, home, conversation, recap). The mockup shows the target; the phase file decides details.
- Home is the tutor: an opening message plus one "next step" card picked by plain rules from my latest conversation, reading and their mistakes (no model call), a few alternatives, and a "continue" link. Typing on home starts a free chat.
- First visit with no level set: the tutor asks for it (placement check or pick A1 to B2).
- Side nav: Tutor, Read (readings + vocabulary), Words, Progress (level, mistakes, past conversations). The Gemini test link leaves the nav.
- Corrections sit behind a marker under each message that opens on click.
- Recap after a conversation or a reading: top 3 corrections, words saved, one "Next" button.
- One visual style across all pages (off-white ground, one teal accent, orange only for corrections, Instrument Sans via `next/font`), checked with `playwright-cli` screenshots and the `web-design-guidelines` audit.
- Progress shows real counts (conversations, readings, words, mistakes); richer stats come in Phase 6.

**Done when:** a fresh database starts me at the level step, home always shows one clear next step, and every conversation or reading ends in a recap that leads to the next one.

### Phase 4 — Listening
- Generate a short dialogue/text, play it with TTS.
- Exercises: comprehension questions and dictation (type what you hear).
- Playback speed control.

**Done when:** I can listen, answer, and get feedback on a dictation.

### Phase 5 — Speaking + voice conversation
- Record audio in the browser → Gemini transcribes and gives feedback (grammar, word choice, obvious pronunciation issues).
- Voice mode for the Phase 1 conversation: I speak, tutor replies with audio.

**Done when:** I can hold a spoken conversation with the tutor.

### Phase 6 — Progress and adaptation
- Mistake log feeds into new exercises and conversations.
- Vocabulary review with simple spaced repetition.
- Basic stats (sessions, words learned, common mistakes).
- Level-up suggestion based on results.

**Done when:** the app picks what I practice based on my weak points.

## Later (only if needed)

- Host it (Vercel + Turso) for phone use.
- Add Claude as a second provider.
- PWA install on phone.

## Open questions

- Local only, or hosted for phone use? (Assumed: local first.)
