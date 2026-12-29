# Praat

A personal, AI-native app for learning Dutch: reading, listening, speaking, and 1-on-1 conversations with an AI tutor that adapts to my mistakes. One user (me), runs locally, built in spare time. I'm around A2 with a 400+ day Duolingo streak and want to go further than Duolingo can take me.

## The docs are the source of truth

All plan documents live in `docs/`. They are **living documents**: they must describe what we are actually building, at all times.

| File | Read it when |
|---|---|
| `docs/plan.md` | Starting any work. Goal, principles, stack, phases, which phase is active |
| `docs/phases/phase-N-<name>.md` | Working on the active phase. Steps as checkboxes, open decisions, notes, outcome |
| `docs/decisions.md` | Questioning or changing a tech choice, provider, library, or approach |
| `docs/setup.md` | Running the app from scratch, env vars, troubleshooting |

Rules:

- This file is enough for most tasks. Open a doc only when the task depends on detail that is not here, and only the relevant one. Once read in a session, don't re-read it unless it changed.
- If implementation shows the plan is wrong, incomplete, or we decide something different, **stop and raise it**. Once agreed, update the docs in the same change as the code. Use the `update-plan` skill.
- Never let code and docs disagree silently. Code that deviates from the plan without a doc update is a bug.
- Record progress without repeating facts. `docs/plan.md` holds which phase is active and its "done when". The phase file holds the steps as checkboxes, the decisions taken in that phase, and notes. Tick boxes in the same PR as the work.
- Only the active phase gets a phase file. Write the next one when the current one finishes, because its steps depend on what the current one produced.

## What we are building, in short

Detail lives in `docs/plan.md`; this is the orientation.

- **Features:** text conversation with corrections (first), reading, listening, speaking, voice conversation, then progress tracking that feeds my weak points back into exercises.
- **Levels:** my CEFR level (A1 to B2) is a setting stored in the DB and passed into every prompt. Content is organized by topic within the level. No hand-built curriculum; the AI generates content.
- **Stack:** one Next.js 16 (App Router) + TypeScript app, Tailwind 4, SQLite via Drizzle and `@libsql/client`, Gemini API on the free tier through the Vercel AI SDK. Browser Web Speech API as a free speech fallback.
- **Deliberately absent:** LangChain, LangGraph, LangSmith, a separate backend, auth, a state library, a component library, hosting. See `docs/decisions.md` before adding any of these.
- **Order of work:** Phase 0 (setup) → 1 (text conversation) → 2 (reading) → 3 (UI and flow) → 4 (listening) → 5 (speaking + voice) → 6 (progress and adaptation). Every phase is a valid stopping point.

## Current state

Phases 1 to 3 done. Phase 1: streaming chat with scenarios, inline corrections, `/conversations`, `/mistakes`, `/level` with placement check. Phase 2: `/reading` generates texts, tapping a word translates it, `/vocabulary` lists saved words, questions are AI-graded. Model is `gemini-3.5-flash-lite`, kept after real use. Phase 3: home is the tutor with one next step, recaps, `/progress`. Phase 4 (listening) active, steps 1 to 5 built: `/listening` generates a two-person dialogue, speech comes from `gemini-3.8-flash-tts` and is kept in `data/audio/`, then questions, a dictation checked by plain code, and a place in the next-step cycle. Left before closing: a few real sessions and the outcome, see `docs/phases/phase-4-listening.md`.

Commands: `npm install`, `npm run dev` (http://localhost:3000), `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run db:push` (apply `lib/schema.ts` to `data/praat.db`). Test route: `/api/test`.

Keep this section current: one or two lines on where we are, plus the build, test and run commands once they exist.

## Working rules

### 1. Never commit without approval

- Do not run `git commit`, `git push`, or open a PR on your own initiative.
- When work is ready, show a summary of what changed and wait for explicit approval.
- Approval covers that change only. The next change needs its own.

### 2. Everything reaches `main` through a pull request

- Never commit to `main` and never push to `main`.
- Work on a branch: `feat/…`, `fix/…`, `chore/…`, `plan/…`.
- When a change gets its own worktree, create it with Orca so it shows in Orca's explorer: `orca worktree create --repo name:Praat --name <name> --base-branch main`. Not `git worktree add`.
- After approval: commit on the branch, push the branch, open a PR against `main`. I review and merge. Do not merge PRs yourself.
- Use the `ship-change` skill for this flow.

### 3. Pragmatic, always

One person, spare time. The simplest thing that works wins.

- Build only what the current phase needs. No speculative abstractions, config options, plugin points or "for later" hooks.
- Plain functions over classes, one file before three, plain React state before a library.
- No new dependency without a clear need. Check "Deliberately absent" above first.
- Small changes: one PR does one thing. Prefer a short diff I can review in a few minutes.
- Tests where they pay for themselves (spaced repetition scheduling, grading, parsing model output). No test scaffolding for its own sake.
- If something seems to need a complex solution, say so and propose the simpler alternative first.

### 4. Communication

- Simple, direct explanations. No fluff, no long summaries.
- Say what changed, why, and how it was checked. If something is untested or broken, say so.
- Ask before choices that are hard to reverse (schema shape, new provider, new service). For small choices, pick the obvious option and mention it.

### 5. AI usage and data safety

- **All model calls go through `lib/ai.ts`.** No provider imports anywhere else. This is what keeps switching or adding providers a one-line change.
- **Prompts live in `lib/prompts.ts`** as plain functions (level, topic, recent mistakes in; string out). No templating library.
- **AI only where it needs language understanding.** Validate input, compare strings, look up words (Wiktionary) and schedule reviews in plain code; never send the model something code can answer. See `docs/decisions.md`.
- Use structured output (AI SDK 7: `generateText` with `output: Output.object({ schema })` and a Zod schema; `generateObject` is deprecated) when the app needs data back (exercises, corrections, grades). `streamText` for conversation.
- Corrections and explanations in English; conversation and exercises in Dutch.
- **Free tier limits:** keep calls small, never call the model in loops or on every keystroke. Before running any script that makes more than a handful of calls (seeding, batch generation), say roughly how many and wait for a go-ahead. Show rate-limit errors as a clear message in the UI, not a crash.
- Log prompts and responses to the console in development. No tracing service.
- Free-tier inputs may be used by Google to improve its models: never send work data or sensitive personal data.
- Never put secrets in the repo, in chat, or in docs. Keys go in the git-ignored `.env.local`.

### 6. Code style

- TypeScript strict. No `any` unless there's no reasonable alternative.
- Don't add inline comments unless absolutely necessary to understand the code. Prefer clear names and small functions; the "why" goes in the commit message or `docs/decisions.md`.
- Server Components by default; `"use client"` only where interaction needs it.
- Next.js 16 and AI SDK 7 differ from older versions. Before using an API you're unsure of, check the installed docs/types (`node_modules/next/dist/docs/`, `node_modules/ai/dist/*.d.ts`) and heed deprecations. `agentRules: false` in `next.config.ts` stops `next dev` from writing its own `AGENTS.md`; this file replaces it.
- `cacheComponents` is on: a route handler or page that reads the DB, env or the model at request time must `await connection()` (from `next/server`), or it gets prerendered at build time.
- Validate input at the boundary (request bodies, model structured output) with Zod. Trust internal code.

## Skills

- `update-plan`: how to change the living docs and keep them consistent.
- `ship-change`: branch → approval → commit → PR.
- `playwright-cli`: drive the running app in a browser (snapshot, click, screenshot) to see UI changes before calling them done. Needs the global `playwright-cli` (see `docs/setup.md`).
- `web-design-guidelines`: audit UI files against Vercel's Web Interface Guidelines (vendored, pinned). A checklist, not law: where it conflicts with this file (e.g. it suggests `nuqs`; we have no state library), this file wins.
