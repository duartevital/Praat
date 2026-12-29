# Decisions

_Last updated: 2026-12-29._

Living log of non-obvious choices. Newest first. Keep each entry short: what, why, alternatives rejected.

Format:

```
## YYYY-MM-DD — Title
**Decision:** ...
**Why:** ...
**Rejected:** ...
```

---

## 2026-12-29 — Gemini TTS for listening audio
**Decision:** Speech comes from `gemini-3.8-flash-tts` through `generateSpeech` (`ai`) and `google.speech()` (`@ai-sdk/google`), only in `lib/ai.ts`. Two fixed voices: the first speaker gets `Kore`, the second `Puck`. Audio is made once per listening, on a click, and kept as WAV in `data/audio/`. Dictation lines are cut from that file by plain code (`lib/cut-audio.ts`), with a speech call per line only when the cut is not reliable. When a speech call fails, the page offers the browser's `speechSynthesis` (nl-NL).
**Why:** Same provider and key as the text model and no new dependency. It speaks Dutch, does two speakers in one call and is free on the free tier. Keeping the file means replaying and changing speed cost no call.
**Rejected:** The browser voice as the main voice (quality depends on the installed voices, and there is often only one Dutch voice). A separate TTS provider (another key and dependency). `gemini-3.8-flash-lite-tts` stays the fallback if limits or speed become a problem.
**Trade-offs:** Google does not publish free-tier limits for the speech models. WAV is about 3 MB per minute of audio.

## 2026-12-15 — Node's built-in test runner
**Decision:** Tests use `node:test`, run with `npm test` (`node --test "lib/**/*.test.ts"`). Node runs the TypeScript files directly; tested modules import only types and use relative `.ts` imports (`allowImportingTsExtensions` in `tsconfig.json`). Only pure logic gets tests (first: the Phase 3 next-step rules); pages are checked in the browser.
**Why:** The next-step rules have enough branches to break silently, and the built-in runner costs no dependency or config.
**Rejected:** Vitest or Jest (a dependency and config for a handful of tests), no tests at all (Phase 2's choice, fine for code with no branches).

## 2026-12-04 — Chat-first home with a "next step" card
**Decision:** A UI and flow phase (Phase 3) before listening. Home is the tutor conversation, with one suggested next step chosen by plain rules, a slim side nav, tap-to-open corrections and a recap after every session. Target: the [mockup](https://claude.ai/artifact/Bp7n1r72KG3ary4Hc4k69z). Phases after it are renumbered (listening 4, speaking 5, progress 6).
**Why:** As a new user it was unclear where to start or whether I was progressing. Comparable apps (Speak, Busuu, Babbel, Langua) solve this with a single obvious next action and a short recap; chat-first fits Praat's strongest feature, the tutor. Doing it before listening means later phases slot into the same navigation.
**Rejected:** a dashboard of widgets (becomes a menu again), a guided course path (needs a curriculum we don't have), adding a component library or a third-party "taste" skill (the latter targets landing pages).

## 2026-12-03 — AI only where it needs language understanding
**Decision:** A model call only when the answer needs language understanding: writing texts, correcting messages, placement, grading open answers, explaining a word in context. Everything else is plain code or free data: input validation before any call, fixed opening lines, dictionary lookups, string comparison (dictation), spaced repetition.
**Why:** Free-tier limits, speed, and deterministic results where they are possible. The first Phase 2 build called the model on empty answers and on every tapped word.
**Rejected:** AI for everything because the app is "AI-native".

## 2026-12-03 — Wiktionary for word lookups
**Decision:** Tapping a word queries the English Wiktionary REST API (`/api/rest_v1/page/definition/{word}`), following "inflection of" links to the base form. The model is only used behind "Explain in this sentence".
**Why:** Free, no key, instant, covers inflected forms. Only single Dutch words leave the app.
**Rejected:** A model call per tap (slow, spends free-tier calls). A local dictionary file such as FreeDict (a data file and import script to maintain, smaller coverage). DeepL / LibreTranslate (key or self-hosting, translation not dictionary).

## 2026-12-03 — libsql as the SQLite driver
**Decision:** Drizzle over `@libsql/client` (`drizzle-orm/libsql`), database file `data/praat.db`.
**Why:** Pure JS on Windows, no native compile. Same `file:` URL locally, and the same client talks to Turso if we ever host.
**Rejected:** `better-sqlite3` (native module; needs a prebuild or a C++ toolchain on Windows).

## 2026-12-03 — No LangChain / LangGraph / LangSmith
**Decision:** Use plain TypeScript + Vercel AI SDK. No LLM orchestration framework.
**Why:** The AI SDK already covers model calls, streaming, structured output, tools, and audio. Our flows are single calls (context in → reply out), not multi-step graphs. Fewer layers = easier debugging and fewer breaking upgrades.
**Rejected:** LangChain (duplicates the AI SDK), LangGraph (no multi-step agents needed), LangSmith (console logging is enough for now; AI SDK supports OpenTelemetry if we need tracing later).

## 2026-12-03 — Gemini API free tier as the only provider (for now)
**Decision:** Start with Gemini via a Google AI Studio API key on the free tier.
**Why:** The owner has no API keys, only chat subscriptions, which can't be used by an app. The free tier needs no credit card and covers text, audio input, and TTS — every planned feature.
**Rejected:** Pay-as-you-go keys (not needed yet), local models via Ollama (weaker Dutch, needs a GPU), routing through chat subscriptions (against provider terms, fragile).
**Trade-offs:** rate limits; Google may use free-tier inputs to improve models.

## 2026-12-03 — Vercel AI SDK for provider flexibility
**Decision:** All model calls go through the AI SDK, in one file (`lib/ai.ts`).
**Why:** One API for Gemini, Claude, OpenAI, etc. Adding a provider later is a package install and one line. No custom provider abstraction needed.

## 2026-12-03 — Next.js + TypeScript
**Decision:** One Next.js app (App Router) for frontend and backend.
**Why:** One language, one service. Browser APIs for microphone/audio are available. Works on a phone browser later. Claude Code is strong with this stack.
**Rejected:** Separate Python/.NET backend (two services for a single-user app), native mobile (much more work, not needed yet).

## 2026-12-03 — SQLite + Drizzle
**Decision:** SQLite file database with Drizzle ORM.
**Why:** Single user, no server to run. Stores vocabulary, mistakes, conversations, results, level. Same setup as PortfolioV3.
**Rejected:** Postgres (overkill for now). If hosted later: Turso (hosted SQLite), minimal code change.

## 2026-12-03 — CEFR level as a setting, not a course structure
**Decision:** Store the current CEFR level (A1–B2) and pass it into every prompt. Organize content by topic. No hand-built curriculum.
**Why:** The AI generates content at the right level on demand. Building an A1→B2 course is a lot of content work with little benefit for one learner already around A2.

## 2026-12-03 — Local first
**Decision:** Run locally on the owner's machine. Hosting is a "later, if needed" item.
**Why:** Simplest setup. Hosting (Vercel + Turso) can be added without major changes. *(Assumed — owner to confirm.)*
