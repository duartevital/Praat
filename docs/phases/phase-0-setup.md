# Phase 0: Setup

_Last updated: 2026-12-03. Status: **done**. All steps done; first real Gemini call returned Dutch text._

Goal and "done when" are in `docs/plan.md`. This file holds the steps.

Rules:
- No chat UI, no prompts module, no features. Only what's needed to prove the stack works end to end.
- One tiny table, so the database path is exercised.
- No test framework yet.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | SQLite driver | `@libsql/client` with `drizzle-orm/libsql`. Pure JS on Windows (no native build like `better-sqlite3`), takes the same `file:` URL, and is the Turso client if we ever host | Step 2 | decided 2026-12-03: as proposed |
| D2 | Gemini model | `gemini-3.5-flash`, in one constant in `lib/ai.ts`. Fast and cheap; confirm it works on the free tier with the first real call | Step 3 | decided 2026-12-03: changed to `gemini-3.5-flash-lite` in step 5 (`gemini-3.5-flash` was overloaded on every try) |
| D3 | Structured output API | AI SDK 7 deprecates `generateObject`; use `generateText` with `output: Output.object({ schema })`. `CLAUDE.md` rule 5 updated | Step 3 | decided 2026-12-03 |
| D4 | Folder layout | No `src/`: `app/`, `lib/` at the root, as in `CLAUDE.md` | Step 1 | decided 2026-12-03 |

## Steps

### 1. Next.js app — PR 1
- [x] Scaffold with `create-next-app` (App Router, TypeScript, Tailwind, ESLint, no `src/`) in a scratch folder; copy in only the app files, keep our README and docs
- [x] `.gitignore`: `.env*` but not `.env.example`, `/data/`, `/.claude/worktrees/`
- [x] Plain home page (title, one line, link to the test route)

Notes from step 1: Next 16.5, React 19.3, Tailwind 4.3 (via `@tailwindcss/turbopack`, no PostCSS config). The scaffold enables `cacheComponents`, so dynamic route handlers must call `await connection()` or they get prerendered at build time. npm 11 blocks install scripts; esbuild's postinstall is blocked and nothing needs it so far. `next dev` writes its own `AGENTS.md`; `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.ts` turn that off (`CLAUDE.md` covers it). After force-stopping and restarting dev, `next dev` panicked on `globals.css` (cause unclear); deleting `.next` fixed it (in `docs/setup.md` troubleshooting).

### 2. Database — PR 1
- [x] `lib/schema.ts`: one `settings` table (single row: CEFR `level`, default `A2`)
- [x] `lib/db.ts`: Drizzle client over libsql; creates `data/` if missing. The DB path is one constant, `DB_URL` in `lib/schema.ts`, shared with `drizzle.config.ts` (no env var: drizzle-kit does not read `.env.local`)
- [x] `drizzle.config.ts` and `npm run db:push`

### 3. AI — PR 1
- [x] `lib/ai.ts`: the model constant, the only provider import
- [x] `GET /api/test`: reads the level from the DB, asks Gemini for two Dutch sentences at that level, returns JSON. Without a key it returns a clear 500, not a crash
- [x] `.env.example`

### 4. Checks and docs — PR 1
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:push` pass
- [x] Commands filled in `CLAUDE.md` and `docs/setup.md`; `docs/plan.md` marks Phase 0 active

### 5. First real call — PR 2
- [x] You put `GOOGLE_GENERATIVE_AI_API_KEY` in `.env.local`
- [x] `npm run dev`, open `/api/test`: Dutch text comes back. Confirms D2

Notes from step 5: `gemini-3.5-flash` accepted the key but answered "model is currently experiencing high demand" on 6 of 6 calls (two route calls, 3 SDK retries each). `gemini-2.5-flash` is "no longer available to new users". `gemini-3.5-flash-lite` answered at once; `/api/test` returned 200 in 4.5 s: "Wat leuk dat je Nederlands leert! Veel succes en tot snel!". If quality turns out too low for conversation in Phase 1, retry `gemini-3.5-flash` then.

## Outcome

| Measure | Value |
|---|---|
| "Done when" met | Yes, 2026-12-03: `npm run dev` works and `/api/test` returns Gemini Dutch text |
| Next | Phase 1 (text conversation) |
