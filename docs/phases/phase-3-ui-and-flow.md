# Phase 3: UI and flow

_Last updated: 2026-12-28. Status: **done**. Merged as one PR (#29, replacing the per-step PRs #20 to #27), plus a typing bubble in the chat (#30)._

Goal and "done when" are in `docs/plan.md`. Target look and flow: the [mockup](https://claude.ai/artifact/Bp7n1r72KG3ary4Hc4k69z). This file holds the steps.

Rules:
- No new model calls. The next step, recaps and counts are plain DB queries and code.
- No schema change and no new dependency (`next/font` and `node:test` are built in).
- One PR per step, in order. Each PR leaves the app usable; stopping after any PR is fine.
- A step is done only when its "Check" list passes, `npm run typecheck`, `npm run lint` (and `npm test` once it exists) pass, and the changed pages were looked at in a real browser with `playwright-cli`.
- Server Components by default; `"use client"` only for the nav (active link) and the parts that are already interactive.
- Fresh-DB checks use a scratch copy of the DB, never a deleted `data/praat.db`.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | No level picked yet | No level is ever assumed. "No row in `settings`" means no level. `getLevel()` stops creating an A2 row: with no row it redirects to `/level`, so starting a conversation or a reading without a level lands there. New `hasLevel()` only checks for the row. Home with no level shows only the level step: "No level selected yet", A1 to B2 buttons and "Take the quick test" (the placement check on `/level`). `/level` with no level says the same above its picker and test. Picking a level or finishing the test writes the row, as today. No schema change (the column's unused `A2` default stays) | Step 2 | decided 2026-12-15: always ask, never default to A2 |
| D2 | Next-step rules | Pure function `pickNextStep(facts)`, first match wins. (1) The latest reading has no graded answers → "Finish your reading: <title>". (2) The last thing I did was a conversation → "Read a text about <topic>", topic = the one after the latest reading's topic in `readingTopics` (first topic if none or custom). (3) Otherwise (last was a reading, or nothing yet) → a conversation: if the latest conversation had mistakes, "Practice <scenario> again (N mistakes last time)", else "Talk: <next scenario>", the one after the latest conversation's scenario. Rotation skips "Free chat"; empty DB gives the first scenario. "Last thing I did" compares the newest conversation that has at least one message of mine with the newest reading. The rules alternate conversation and reading, so a conversation with mistakes can't repeat forever. Only the latest reading counts in rule 1, so an old abandoned reading doesn't nag | Step 3 | decided 2026-12-15: as proposed |
| D3 | Progress numbers | Real counts from `count()` queries: conversations (with at least one message of mine), readings, words saved, mistakes. No mock data. No stats beyond counts until Phase 6 | Step 7 | decided 2026-12-15: real counts |
| D4 | Nav and routes | Side nav: Tutor `/`, Read `/reading`, Words `/vocabulary`, Progress `/progress`. `/progress` is new: level with a link to `/level` to change it, the counts, links to `/conversations` and `/mistakes`. No route renames; existing pages stay. Narrow screens: the nav becomes a top bar. `/api/test` leaves the nav, the route stays | Step 1 | decided 2026-12-15: as proposed |
| D5 | Theme | Light only: drop every `dark:` class and the `prefers-color-scheme` block. Colors as CSS variables in `globals.css`: off-white ground, one teal accent, orange only for corrections. Instrument Sans via `next/font/google` | Step 1 | decided 2026-12-15: as proposed |
| D6 | Free chat from home | Home's input posts to a server action that creates a "free" conversation and redirects to `/chat/[id]?first=<text>`. The chat client sends `first` once on mount (a ref stops the StrictMode double run), then removes it with `router.replace` so a reload doesn't send it again. `/api/chat` unchanged | Step 4 | decided 2026-12-15: as proposed |
| D7 | Recaps | Conversation: a "Finish" button goes to `/chat/[id]/recap` (no "ended" flag; going back and continuing still works). Shows the mistake count, the first 3 corrections in saved order, and one "Next" button from `pickNextStep`. No "words saved" (words only link to readings). Reading: no new route; a graded `/reading/[id]` shows a recap block under the answers: score, words saved from this reading, the same "Next" button | Step 6 | decided 2026-12-15: as proposed |
| D8 | Tests | Node's built-in runner: `npm test` = `node --test "lib/**/*.test.ts"`. Node 26 runs TypeScript directly, so no new dependency. Tested files import only types (`import type`) and use relative imports with the `.ts` extension, so `tsconfig.json` gets `allowImportingTsExtensions: true`. This phase tests `pickNextStep`, the only logic with branches; pages and queries are checked in the browser. Replaces Phase 2 D6 ("no test framework") | Step 3 | decided 2026-12-15: node:test, no dependency |

## Steps

### 1. Visual base and side nav — PR 1
Files: `app/layout.tsx`, `app/nav.tsx` (new, client), `app/globals.css`, every `page.tsx` and the client components with colors.
- [x] Instrument Sans via `next/font`; remove `body { font-family: Arial }` (it overrides `next/font`) and the dark block (D5)
- [x] Color variables in `globals.css`, used through Tailwind theme names
- [x] Layout: side nav (D4) plus one main column; pages drop their own `← Home` links and outer wrappers
- [x] Every page restyled: no `dark:` classes left; user chat bubble teal, not orange; correction and error styles use the one orange
- [x] Home keeps its scenario buttons; its link list goes

Check: `grep -r "dark:" app` finds nothing; screenshots of `/`, `/chat/[id]`, `/reading`, `/reading/[id]`, `/vocabulary`, `/conversations`, `/mistakes`, `/level` at desktop and phone width; active nav item highlighted on each.

### 2. Level step when no level is set — PR 2
Files: `lib/db.ts`, `app/page.tsx`, `app/level/page.tsx`.
- [x] `hasLevel()`; `getLevel()` redirects to `/level` when there is no row instead of inserting A2 (D1)
- [x] Home with no level: only the level step, written as the tutor asking: "No level selected yet", A1 to B2 buttons (reusing `saveLevel`) and "Take the quick test" → `/level`
- [x] `/level` with no level: the same "No level selected yet" line; no level button shown as current

Check: with a scratch DB, home shows the level step; `/level` says no level is selected; starting a conversation from a direct form post or creating a reading ends on `/level`; picking B1 shows the normal home with B1 saved; the real DB shows the normal home.

### 3. Home as the tutor — PR 3
Files: `lib/next-step.ts` (new: `pickNextStep`), `lib/next-step.test.ts` (new), `lib/db.ts` (one `getNextStepFacts()` query function), `app/page.tsx`, `package.json` (`test` script), `tsconfig.json`.
- [x] `pickNextStep(facts, scenarioIds, topics)`: pure, no DB, no imports except types (D2, D8)
- [x] Tests, one per case: empty DB; latest reading ungraded; last was conversation (topic rotation and wrap-around, custom topic → first); last was reading with and without mistakes in the latest conversation; scenario rotation skips "free" and wraps
- [x] Home: a fixed Dutch opening line from the tutor, the next-step card with one button, the other options as small links (each scenario, "Read a text"), "Continue: <latest conversation>" when one exists
- [x] Card buttons reuse `startConversation` and `createReading`; "Finish your reading" links to `/reading/[id]`
- [x] `CLAUDE.md` and `docs/setup.md` list `npm test`

Check: `npm test` passes; in the browser, home shows the expected card for two real DB states (e.g. after a conversation, after a graded reading).

### 4. Free chat from home — PR 4
Files: `app/page.tsx`, `app/actions.ts`, `app/chat/[id]/chat.tsx`.
- [x] Per D6; the input sits under the tutor's opening line

Check: typing on home opens a free chat where my message gets exactly one reply (one `[ai]` log); reloading the chat sends nothing; an empty input does nothing.

### 5. Corrections behind a marker — PR 5
Files: `app/chat/[id]/chat.tsx`.
- [x] Corrections under a message collapse to a small orange marker ("2 corrections") that opens on click, using `<details>`/`<summary>`; "Checking…", "No mistakes" and "Correction failed" stay as small text

Check: in a chat with saved mistakes, markers are closed on load and open on click; keyboard (Tab, Enter) opens them too.

### 6. Recaps — PR 6
Files: `app/chat/[id]/chat.tsx` (Finish button), `app/chat/[id]/recap/page.tsx` (new), `app/reading/[id]/page.tsx`.
- [x] Conversation recap per D7; Finish hidden until I've sent a message
- [x] Reading recap block per D7 on a graded reading
- [x] "Next" uses `getNextStepFacts()` and `pickNextStep`, same as home

Check: finish a conversation with mistakes → recap shows the count and first 3 corrections, "Next" matches home's card; a graded reading shows score, its saved words and "Next"; unknown id on the recap → 404.

### 7. Progress page — PR 7
Files: `app/progress/page.tsx` (new), `lib/db.ts` (counts query), `app/page.tsx`.
- [x] `/progress` per D3 and D4
- [x] Home shows the same counts in one small line linking to `/progress`

Check: counts match the DB (compare with the list pages); empty DB shows zeros, not errors.

### 8. Close the phase — PR 8
- [x] Use the app from a scratch DB: level step → home → conversation → recap → next → reading → recap
- [x] `web-design-guidelines` audit on the changed UI files; fix what's worth fixing, note the rest
- [x] `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` pass
- [x] `docs/setup.md` lists `/progress` and the recap route
- [x] Outcome filled in; `docs/plan.md` and `CLAUDE.md` mark Phase 3 done

## Outcome

| Measure | Value |
|---|---|
| "Done when" met | Yes: full walk from an empty DB on 2026-12-15 (level step → home → conversation → recap → reading → recap) |
| My verdict after using it | Closed by me on 2026-12-28, no notes recorded |
| Next | Phase 4 (listening) |
