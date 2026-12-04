# Phase 1: Text conversation

_Last updated: 2026-12-04. Status: **done**. All steps done._

Goal and "done when" are in `docs/plan.md`. This file holds the steps.

Rules:
- Each PR leaves the app usable. Stopping after any PR is fine.
- All prompts in `lib/prompts.ts`, all model calls through `lib/ai.ts`. The level always comes from `getLevel()`.
- Conversation in Dutch; corrections and explanations in English.
- Every route or page that reads the DB or calls the model starts with `await connection()`.
- A model error (rate limit, overload, missing key) shows as a clear message in the chat, never a crash or a blank reply.
- No new dependencies unless a decision below names one.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Schema | Three tables. `conversations` (id, scenario, level, createdAt). `messages` (id, conversationId, role `user`/`tutor`, content, createdAt). `mistakes` (id, messageId, original, corrected, explanation, createdAt): one row per mistake. A message with no mistakes has no rows and stores nothing extra. Level is copied onto the conversation so old ones keep their level after it changes | Step 1 | decided 2026-12-03: as proposed |
| D2 | Streaming to the browser | Route returns `streamText(...).toTextStreamResponse()`; the client reads it with `fetch` and a `ReadableStream` reader into plain React state (~30 lines). No new dependency. Alternative: `useChat` from `@ai-sdk/react` (new dependency, more features than we need) | Step 2 | decided 2026-12-03: plain `fetch`, no new dependency. The route builds its own plain-text stream from `result.stream` instead of `toTextStreamResponse()`, so it can wait for the first chunk and return a clear JSON error (rate limit, overload) instead of an empty 200 |
| D3 | How corrections are made | A separate structured call per user message: `generateText` with `Output.object` and a Zod schema (`mistakes: [{ original, corrected, explanation }]`), run alongside the streamed tutor reply. Clean data for the DB and Phase 6. Cost: 2 calls per turn instead of 1, about 60 calls for a 10-minute chat. Alternative: one call that streams the reply and appends corrections in a marked block we parse (1 call, fragile parsing) | Step 3 | decided 2026-12-03: as proposed |
| D4 | Scenarios | A fixed list in `lib/prompts.ts`: bakery, doctor, job interview, small talk, free chat. Each is an id, an English label, one Dutch line describing the setting for the tutor, and a fixed Dutch opening line that is saved as the tutor's first message when the conversation starts. No DB table | Step 2 | decided 2026-12-03: as proposed; the opening line replaced a model-written greeting later the same day, since a greeting needs no model call |
| D5 | Placement check | 2 calls. Call 1 generates 8 short open questions (2 each at A1, A2, B1, B2) as structured output. I answer them on one page. Call 2 grades the answers and returns a suggested level with a one-line reason. I confirm, then it is saved to `settings`. Plus a plain level picker for manual override | Step 5 | decided 2026-12-03: as proposed |
| D6 | Test framework | None this phase. Model output is checked by Zod at the boundary; nothing else has logic worth a test yet. Revisit in Phase 6 (spaced repetition) | — | decided 2026-12-03: as proposed; no test framework was needed in steps 1 to 5 |

## Steps

### 1. Schema — PR 1
- [x] `lib/schema.ts`: `conversations`, `messages`, `mistakes` as agreed in D1
- [x] `npm run db:push` applies it to `data/praat.db`

Notes from step 1: `createdAt` is an integer timestamp (Drizzle `mode: "timestamp"`), filled in by the app. Foreign keys cascade on delete, but SQLite only enforces them with `PRAGMA foreign_keys = ON`, which we don't set; nothing deletes rows in this phase.

### 2. Streaming chat — PR 2
- [x] `lib/prompts.ts`: the scenario list (D4) and `tutorSystemPrompt(level, scenario)`: speak Dutch at my level, short replies, always keep the conversation going with a question, no corrections in the reply (they come from step 3)
- [x] Home page: pick a scenario → server action creates a conversation and redirects to `/chat/[id]`
- [x] `/chat/[id]` page: loads the conversation and its messages from the DB, renders a client chat component
- [x] `POST /api/chat`: body `{ conversationId, text }` validated with Zod. Saves my message, loads the history, streams the tutor reply with `streamText`, as a plain-text stream (D2), saves the reply when the stream finishes. The saved message id goes back in an `X-Message-Id` header (used by step 3). The tutor's first message is the scenario's fixed opening line, saved by `startConversation`
- [x] Chat component: message list, input, streaming tutor reply; error message in the chat on failure
- [x] Console logging of prompt and response in development, as in `/api/test`

Notes from step 2: `app/page.tsx` posts the scenario to the `startConversation` server action (`app/actions.ts`). `/chat/[id]` reads the DB inside `<Suspense>` (required by `cacheComponents`); an unknown id shows the 404 page. `lib/ai.ts` gained `describeAiError`, which turns a 429 into a rate-limit message. AI SDK 7 names used: `instructions` (not the deprecated `system`) and `result.stream` (not `fullStream`). Checked against the real model with curl: the opening greeting streams and is saved, a user turn returns `X-Message-Id` and both messages are saved, an unknown conversation gives 404 and a bad body gives 400. Typecheck, lint and build pass. Not checked: clicking through the UI in a browser, and a real 429.

### 3. Inline corrections — PR 3
- [x] `lib/prompts.ts`: `correctionInstructions(level)` and `correctionPrompt(tutorMessage, text)`, explanations in English, short, only real mistakes (no style nitpicks at A2)
- [x] `POST /api/corrections`: body `{ messageId }`. Calls `generateText` with `Output.object` and the Zod schema (D3), saves rows to `mistakes`, returns them. The client calls it as soon as the `X-Message-Id` header arrives, while the tutor reply is still streaming
- [x] Under each of my messages: "✓ no mistakes" or each mistake as original → corrected with a one-line explanation. Reloading the page shows saved corrections
- [x] A failed correction call shows a small "correction failed" note, the chat continues

Notes from step 3: the correction prompt also gets the tutor's previous message, so answers are judged in context. Only user messages can be corrected (a tutor message id gives 404). Because D1 stores nothing for a clean message, a reloaded page shows corrections only for messages that had mistakes; "✓ no mistakes" and "Correction failed" appear only live. The react-hooks lint rule rejects `Date.now()` in the component, so local message keys come from a ref counter. Checked against the real model with curl: "Ik wil graag twee broodje kopen." gave `broodje` → `broodjes` (plural after a number) and saved one row; "Ik wil graag twee bruine broodjes, alstublieft." gave no mistakes; the reloaded `/chat/1` shows the saved correction. Typecheck and lint pass. Not checked: clicking through the UI in a browser.

### 4. Mistakes review — PR 4
- [x] `/conversations`: list of past conversations (date, scenario, level, number of mistakes), each opens `/chat/[id]` to read or continue
- [x] `/mistakes`: all mistakes, newest first, grouped by conversation: original → corrected, explanation
- [x] Links to both from the home page

Notes from step 4: no model calls. `/mistakes` also shows the full message each mistake came from, for context. Dates are formatted by `lib/format.ts`. Both pages read the DB inside `<Suspense>`. Checked in the dev server against the real DB: `/conversations` lists 4 conversations with their mistake counts, and `/mistakes` shows `broodje` → `broodjes` under its conversation. Typecheck, lint and build pass.

### 5. Placement check and level — PR 5
- [x] `lib/prompts.ts`: `placementQuestionsPrompt()` and `placementGradePrompt(questions, answers)` (D5)
- [x] `/level` page: current level, manual picker (A1 to B2), and a "take the placement check" flow
- [x] Placement: generate questions → I answer → graded → suggested level shown with reason → I confirm → saved to `settings`
- [x] Clear error message if either call fails; nothing saved on failure

Notes from step 5: placement and level saving are server actions in `app/level/actions.ts` (`createPlacement`, `gradePlacement`, `saveLevel`), not API routes. They return `{ ok, error }` instead of throwing, so model errors reach the UI as text. `saveLevel` calls `refresh()` from `next/cache` so the picker updates. `setLevel` in `lib/db.ts` upserts the single `settings` row. A level change applies to new conversations; old ones keep theirs (D1). Checked through a throwaway route, deleted before commit: question generation returned 8 sensible Dutch questions, 2 per level. Answers written to look like an A2 learner were graded A2 with a sensible reason. A wrong-length answer list was rejected. `setLevel` changed A2 to B1 and back. Typecheck, lint and build pass. Not checked: the flow in a browser.

### 6. Close the phase — PR 6
- [x] A real 10-minute conversation; check the corrections make sense and show on `/mistakes`
- [x] Decide whether `gemini-3.5-flash-lite` is good enough for conversation and corrections (Phase 0 note); switch the model constant if not
- [x] `npm run typecheck`, `npm run lint`, `npm run build` pass
- [x] `/conversations` lists only conversations where I wrote at least one message; empty ones and greeting-only ones are hidden
- [x] `docs/setup.md` describes the app's pages; `/api/test` kept as the quick key check that setup uses
- [x] Outcome filled in; `docs/plan.md` and `CLAUDE.md` current state mark Phase 1 done

## Outcome

| Measure | Value |
|---|---|
| "Done when" met | Yes, 2026-12-03: confirmed by me after a 10-minute conversation, with corrections showing on `/mistakes` |
| My verdict after using it | `gemini-3.5-flash-lite` is good enough for conversation and corrections; kept |
| Next | Phase 2 (reading) |
