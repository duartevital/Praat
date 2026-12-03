# Phase 2: Reading

_Last updated: 2026-12-03. Status: **active**. Steps 1 to 3 done._

Goal and "done when" are in `docs/plan.md`. This file holds the steps.

Rules:
- Each PR leaves the app usable. Stopping after any PR is fine.
- All prompts in `lib/prompts.ts`, all model calls through `lib/ai.ts`. The level always comes from `getLevel()` and is copied onto the reading.
- Texts and questions in Dutch; translations, grading feedback and explanations in English.
- Every route or page that reads the DB or calls the model starts with `await connection()`.
- A model error (rate limit, overload, missing key) shows as a clear message on the page, never a crash.
- Model calls only on a click: generate, look up a word, submit answers. Never on render or keystroke.
- No new dependencies unless a decision below names one.

Call budget for one reading: 1 generate + 1 per looked-up word + 1 grade. About 10 calls for a typical session.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Schema | Three tables. `readings` (id, topic, level, title, body, questions, createdAt): `questions` is a JSON text column holding a string array, since questions never change and are always read with their text. `reading_answers` (id, readingId, questionIndex, answer, verdict `correct`/`partly`/`wrong`, feedback, createdAt): one row per answered question. `vocabulary` (id, lemma unique, translation, example, readingId nullable, createdAt): `example` is the sentence the word was found in. No spaced-repetition columns; Phase 5 adds them | Step 1 | decided 2026-12-03: as proposed |
| D2 | Generating a reading | One structured call (`generateText` + `Output.object`) returns `{ title, body, questions }`: a Dutch text on the topic and 3 to 5 Dutch comprehension questions about it. Length by level: A1 ~80 words, A2 ~150, B1 ~250, B2 ~350. Saved straight away, then redirect to `/reading/[id]` | Step 2 | decided 2026-12-03: as proposed |
| D3 | Topics | A fixed list in `lib/prompts.ts` like the Phase 1 scenarios (e.g. daily life, food, travel, work, weather, Dutch culture, news-style, a short story), each an id plus English label, plus a free-text field for my own topic. No DB table | Step 2 | decided 2026-12-03: as proposed |
| D4 | Tap a word | The body is split into word buttons on the client (plain regex, punctuation kept outside the button). Tapping calls `POST /api/lookup` with the word and its sentence; one structured call returns `{ lemma, translation, note }`. `note` covers context cases in one line (separable verb, part of an expression, irregular form). Result shows in a panel stuck to the bottom of the screen, with a "Save" button; saving writes to `vocabulary` with no extra call. Repeat taps on the same word reuse the result from React state. Alternative: a glossary of every word at generation time (no per-tap calls, but a much bigger output and most of it unused) | Step 3 | decided 2026-12-03: as proposed, with a bottom panel instead of a popover (simpler, works on a phone) |
| D5 | Grading answers | I answer all questions on the page (in Dutch, English allowed at A1), then one structured call grades them together: per question `{ verdict, feedback }`, feedback in English. It grades comprehension, not grammar; obvious grammar mistakes get at most a short mention. Saved to `reading_answers`; reloading shows the graded answers. One attempt per reading; to practice again I generate a new one | Step 4 | proposed |
| D6 | Test framework | None this phase, same as Phase 1. Model output is checked by Zod; the word splitter is a few lines of regex checked by hand. Revisit in Phase 5 | — | proposed |

## Steps

### 1. Schema — PR 1
- [x] `lib/schema.ts`: `readings`, `reading_answers`, `vocabulary` as agreed in D1
- [x] `npm run db:push` applies it to `data/praat.db`

Notes from step 1: `questions` uses Drizzle's `mode: "json"` typed as `string[]`. `verdict` is an enum (`verdicts` in `lib/schema.ts`). Deleting a reading would keep its saved words (`readingId` set to null), but nothing deletes rows in this phase.

### 2. Generate and read a text — PR 2
- [x] `lib/prompts.ts`: the topic list (D3), `readingInstructions(level)` and `readingPrompt(topic)` (D2)
- [x] `/reading` page: topic picker plus free-text topic, and the list of past readings (date, title, topic, level)
- [x] Server action `createReading(topic)`: generates, validates with Zod, saves, redirects to `/reading/[id]`; returns `{ ok, error }` on failure like the Phase 1 placement actions
- [x] `/reading/[id]` page: title and body as plain text; unknown id shows 404
- [x] Link to `/reading` from the home page

Notes from step 2: `createReading` lives in `app/reading/actions.ts` and is used with `useActionState`, so an error comes back as text and success redirects. The topic stored is the English label or my own text. The body is split into paragraphs on blank lines. Checked through a throwaway route, deleted before commit: "Travel" at A1 gave an ~80-word text with 4 questions, saved and listed on `/reading`; an empty custom topic was rejected; `/reading/999` shows the 404 page. Typecheck and lint pass. Not checked: the form in a browser.

### 3. Words and vocabulary — PR 3
- [x] Word splitter and tappable body in a client component (D4)
- [x] `lib/prompts.ts`: `lookupInstructions()` and `lookupPrompt(word, sentence)`
- [x] `POST /api/lookup`: body `{ word, sentence }` validated with Zod, returns `{ lemma, translation, note }`. Nothing saved here
- [x] Panel with translation, note and "Save"; saving goes through a server action that inserts into `vocabulary` (a lemma already saved is left as is) and shows "saved"
- [x] Words already in `vocabulary` are subtly marked in the text
- [x] `/vocabulary` page: saved words, newest first: lemma, translation, example sentence, link to the reading. Link from the home page

Notes from step 3: the splitter is `lib/words.ts` (paragraphs on blank lines, sentences on `.!?…`, words as letter/digit runs with inner `'` or `-`). Nouns are saved with their article (`het vliegveld`). A word is marked when it equals a saved lemma without its article, or was saved on this page, so inflected forms of an older saved word (`pakt` for `inpakken`) are not marked. Checked against the real model with curl: `pakt` in "Zij pakt haar tas in." gave `inpakken` with a separable-verb note, `vliegveld` gave `het vliegveld` (airport), `schijnt` gave `schijnen`, an empty word gave 400. Through a throwaway route, deleted before commit: saving a word works, saving the same lemma again leaves the first row, an empty lemma is rejected; `/vocabulary` lists it and `/reading/1` marks it. Typecheck and lint pass. Not checked: tapping words in a browser.

### 4. Comprehension questions — PR 4
- [ ] Questions shown under the text with an answer field each, one "Check answers" button
- [ ] `lib/prompts.ts`: `gradeReadingInstructions(level)` and `gradeReadingPrompt(body, questions, answers)` (D5)
- [ ] Server action `gradeReading(readingId, answers)`: validates answer count, grades, saves `reading_answers`, returns results
- [ ] Each answer shows its verdict and feedback; a graded reading shows them on reload with the fields locked
- [ ] `/reading` list shows the score (e.g. 3/4) for graded readings

### 5. Close the phase — PR 5
- [ ] A few real readings at my level; check texts are the right difficulty, lookups are right in context, grading is fair
- [ ] Decide whether `gemini-3.5-flash-lite` is good enough for texts and grading; switch the model constant if not
- [ ] `npm run typecheck`, `npm run lint`, `npm run build` pass
- [ ] `docs/setup.md` lists the new pages
- [ ] Outcome filled in; `docs/plan.md` and `CLAUDE.md` current state mark Phase 2 done

## Outcome

| Measure | Value |
|---|---|
| "Done when" met | |
| My verdict after using it | |
| Next | Phase 3 (listening) |
