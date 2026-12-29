# Phase 4: Listening

_Last updated: 2026-12-29. Status: **done**. Merged as six PRs (#32 to #37), plus a check for words in another script (#38) and dictation audio cut from the dialogue (#39)._

Goal and "done when" are in `docs/plan.md`. This file holds the steps.

Rules:
- One PR per step, in order. Each PR leaves the app usable; stopping after any PR is fine.
- Model calls only on a click: write a dialogue, make audio, check answers. Never on render, and never from a GET route.
- Audio is made once and kept on disk. Replaying or changing speed costs no call.
- Dictation is checked by plain code, not the model (`docs/decisions.md`, "AI only where it needs language understanding").
- No new dependency: `generateSpeech` (`ai`) and `google.speech()` (`@ai-sdk/google`) are already installed.
- A step is done when its "Check" list passes, `npm run typecheck`, `npm run lint` and `npm test` pass, and changed pages were looked at with `playwright-cli`.

Call budget for one listening: 1 to write it, 1 for the dialogue audio, 1 to grade. Dictation audio is cut from the dialogue audio; only when that is not possible does a line cost its own call, up to 3. Usually 3 calls, at most 6.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Schema | Reuse `readings`: a listening is a reading with audio. New column `kind` (`reading` / `listening`, default `reading`); `body` holds the dialogue, one `Name: text` line per paragraph. Questions, `reading_answers`, grading and saved words then work unchanged. One new table, `dictation_answers` (id, readingId, lineIndex, answer, createdAt); its score is computed, not stored. Cost: queries that list or count readings must filter on `kind`. Alternative: separate `listenings` and `listening_answers` tables, cleaner names but a copy of the reading code | Step 1 | decided 2026-12-29: as proposed |
| D2 | Speech model | `gemini-3.8-flash-tts`: supports Dutch and two speakers, free on the free tier (Google docs, 2026-12-28). If its limits are too tight or it is too slow, `gemini-3.8-flash-lite-tts`. Google does not publish free-tier limits for either; they show in the AI Studio dashboard | Step 1 | decided 2026-12-29: as proposed |
| D3 | What gets generated | Always a dialogue between two people, a woman and a man, so each keeps one fixed voice. Length by level: A1 ~60 words, A2 ~100, B1 ~160, B2 ~220. Topics are everyday situations in a new `listeningTopics` list, plus my own topic. No monologues or news items for now | Step 2 | decided 2026-12-29: as proposed |
| D4 | Where audio lives | WAV files in `data/audio/` (already git-ignored), named by reading id and line. The file existing means the audio is made; no DB column. About 3 MB per minute | Step 2 | decided 2026-12-29: as proposed |
| D5 | When speech fails | The text is saved before any audio is made, so a failed speech call loses nothing: show the error, "Try again", and "Use the browser voice" (`speechSynthesis`, nl-NL; hidden if the browser has no Dutch voice). No automatic retries, to spare the free tier | Step 2 | decided 2026-12-29: as proposed |
| D6 | Dictation | Up to 3 lines from the same dialogue, picked by code (4 to 12 words, spread over the text). Each gets its own audio file, cut from the dialogue audio on first play. I type all of them, then one "Check". Words are compared ignoring case, punctuation and accents; each shows as right, wrong, missing or extra. One attempt. Alternative: use the browser voice for these lines, which sounds worse | Step 4 | decided 2026-12-29. Changed the same day: lines are cut from the dialogue audio instead of a speech call each |
| D7 | Next step | The cycle becomes conversation → reading → listening → conversation. An unfinished reading or listening comes first (the newest if both). A listening is finished once its questions are graded; dictation is optional | Step 5 | decided 2026-12-29: as proposed |

## Steps

### 1. Speech call and schema — PR 1
Files: `lib/ai.ts`, `lib/schema.ts`, `lib/db.ts`, `app/reading/page.tsx`, `app/reading/[id]/page.tsx`.
- [x] Free-tier limits for the speech models: not looked up, I stay on the free tier as it is. Hit once, while testing on 2026-12-29; the page shows the rate-limit message
- [x] `lib/ai.ts`: `speakDialogue(lines)` (two voices) and `speakLine(lines, index)` (the same voice that speaker has in the dialogue), both returning WAV bytes, `maxRetries: 0`. Gemini voice options stay in this file
- [x] Try one A2 dialogue (2 speech calls) and listen: is the Dutch natural, are the voices distinct, how long does it take? D2 confirmed after listening in the app
- [x] Schema per D1
- [ ] After merging: back up `data/praat.db`, then `npm run db:push` in the main checkout
- [x] The reading list, `getNextStepFacts()` and `getCounts()` only see `kind = 'reading'`; `/reading/[id]` redirects to `/listening/[id]` for a listening

Check: existing readings, answers and saved words are still there after the push; home and `/progress` show the same card and counts as before.

Notes:
- Voices: the first speaker in a dialogue gets `Kore` (a woman's voice), the second `Puck` (a man's). Step 2's prompt makes the woman speak first.
- Trial on 2026-12-29 with `gemini-3.8-flash-tts`, an 8-line A2 dialogue (2 calls, by script instead of a route): 23.6 s of two-voice audio came back in 8.1 s as a 1.1 MB WAV (24 kHz, mono, 16-bit); one line took about 3 s.
- The schema push was run on a copy of the database in each worktree; nothing was lost (3 conversations, 10 messages, 3 mistakes before and after).

### 2. Generate and listen — PR 2
Files: `lib/prompts.ts`, `lib/dialogue.ts` (new) and its test, `lib/audio.ts` (new: where the files live), `app/listening/` (`page.tsx`, `actions.ts`, `new-listening.tsx`, `[id]/page.tsx`, `[id]/player.tsx`), `app/api/audio/[id]/route.ts` (new), `app/nav.tsx`.
- [x] `listeningTopics`, `listeningInstructions(level)`, `listeningPrompt(topic)` (D3). Numbers written as words, so dictation has one right spelling
- [x] `createListening`: one structured call returning `{ title, lines: [{ speaker, text }], questions }`, saved, then redirect. Same shape as `createReading`
- [x] `lib/dialogue.ts`: lines to `body` and back, with tests
- [x] `/listening`: topic picker and past listenings (scores come with step 3). "Listen" in the nav, between Read and Words
- [x] `/listening/[id]`: "Make audio" calls a server action that writes the file; `GET /api/audio/[id]` only serves existing files
- [x] Player: play/pause, seek, back 5 seconds, speed 0.6× / 0.8× / 1× through `playbackRate`
- [x] Failure path per D5
- [x] Transcript closed behind "Show transcript"; open, it uses `ReadingText`, so tapping and saving words works

Check: a new listening plays with two voices; seeking works; changing speed or reloading makes no speech call; with a wrong speech model ID the error shows and the browser voice plays; five nav items fit at 390px.

Notes:
- The route answers `Range` requests, which browsers rely on for seeking.
- The browser voice is offered only after a failed speech call, and it is not remembered: after a reload the page offers "Make audio" again.
- The model once put a Hindi word in a dialogue ("Dat is acht सात twee"). `createListening` now refuses a result with letters or digits from another script and asks to try again, before anything is saved; the prompt asks for Dutch words only. It does not retry by itself, to spare the free tier.
- The nav got tighter spacing below `md` so five items fit at 390px (they do not fit at 360px).

### 3. Questions — PR 3
Files: `app/reading/[id]/questions.tsx`, `app/reading/[id]/page.tsx`, `app/listening/[id]/page.tsx`.
- [x] The question form and the graded view shared by both pages, `gradeReading` unchanged
- [x] The listening list shows the score

Check: answers are graded and still there on reload; grading a normal reading still works.

### 4. Dictation — PR 4
Files: `lib/dictation.ts` (new) and its test, `app/listening/[id]/dictation.tsx` (new), `app/listening/actions.ts`, `app/api/audio/[id]/route.ts`.
- [x] `pickDictationLines(lines)` and `compareDictation(expected, typed)`: pure functions (D6)
- [x] Tests: exact match; case, punctuation and accents ignored; a wrong, missing and extra word; a missing first word doesn't mark the rest wrong; empty input; a dialogue with fewer than 3 suitable lines
- [x] Dictation section under the questions: play button, speed and text field per line, one "Check"
- [x] Results show the correct sentence with each word marked, and a score in words; saved in `dictation_answers`

- [x] `lib/cut-audio.ts` and its test (separate PR, after step 6): cut a line out of the dialogue WAV on first play, speech call only as fallback

Check: a dictation with one deliberate typo marks only that word; reload shows the result; playing a line makes no speech call when the dialogue audio exists.

Notes:
- With more than 3 suitable lines, the first, the middle and the last are taken, so the same lines come back on every visit without storing them.
- "Check" works as soon as one line is typed; a line left empty counts as all words missing.
- Cutting: the speech model gives no timestamps, so `cutLine` finds the pauses and picks the split where the longest pauses fall between lines and each line lasts about as long as its text suggests. If any line's length is still implausible, or there is no dialogue audio, the line gets its own speech call (`speakLine`).
- Tried on the 4 recordings made so far (44 lines): 3 cut completely, and one falls back because of a line with a Hindi word and slowly read digits. Gemini transcripts of every second clip, all 4 recordings included, showed only that clip's own line.
- A line whose speech call fails shows the error and offers the browser voice, like the dialogue (D5).
- The checked view keeps the play buttons, to hear each line again next to its correction.

### 5. Into the flow — PR 5
Files: `lib/next-step.ts` and its test, `lib/db.ts`, `app/next-step-card.tsx`, `app/page.tsx`, `app/progress/page.tsx`, `app/listening/[id]/page.tsx`, plus the two other callers of `pickNextStep` (`app/reading/[id]/page.tsx`, `app/chat/[id]/recap/page.tsx`).
- [x] `pickNextStep` per D7. The existing "last was a reading" tests change, since a listening now follows a reading
- [x] Next-step card: "Listen to a dialogue: <topic>" and "Finish your listening: <title>"
- [x] Recap on a graded listening: question score, dictation score if done, words saved, "Next"
- [x] Home gets a "Listen to a dialogue" link; home and `/progress` count listenings

Check: `npm test` passes; in the browser, conversation → reading → listening → conversation, each through the "Next" button.

### 6. Close the phase — PR 6
- [x] Real use: I walked through the whole flow on 2026-12-29 and approved it
- [x] `web-design-guidelines` audit on the changed UI files
- [x] `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` pass
- [x] `docs/setup.md` lists the new pages and `data/audio/`; `docs/decisions.md` has an entry for the speech model
- [x] Outcome filled in; `docs/plan.md` and `CLAUDE.md` mark Phase 4 done

Notes:
- Audit fixes: the position slider says its time to screen readers, error text in the dictation is an alert on its own (the button sits beside it), dictation inputs have names and a hint while "Check" is disabled, and the nav scrolls sideways instead of the page below 390px. Left as they are, to match the rest of the app: sentence-case buttons, no unsaved-changes warning.

## Outcome

| Measure | Value |
|---|---|
| "Done when" met | Yes, on 2026-12-29: listened, answered the questions and got a dictation checked |
| My verdict after using it | Approved on 2026-12-29: "all works really well", and the cut dictation audio is "perfect" |
| Speech model | `gemini-3.8-flash-tts` kept |
| Next | Phase 5 (speaking + voice conversation) |
