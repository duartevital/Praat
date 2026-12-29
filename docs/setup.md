# Setup

_Last updated: 2026-12-29._

How to run Praat from scratch. Living document — update when steps change.

## Prerequisites

- Node.js 20 or newer (built and checked on Node 26.13, npm 11.20)
- A Gemini API key
- Optional, for agent UI checks: `npm install -g @playwright/cli@latest` (uses the installed Chrome). Its skill is already in `.claude/skills/playwright-cli`.

## 1. Get a Gemini API key

1. Go to https://aistudio.google.com and sign in with a personal Google account.
2. Click **Get API key** → **Create API key**.
3. Keep it private. Never paste it into chat, code, or docs.

Free tier: rate-limited; Google may use inputs to improve its models. Don't send work or sensitive data.

## 2. Configure

```
cp .env.example .env.local
```

Fill in `GOOGLE_GENERATIVE_AI_API_KEY`.

## 3. Install and run

```
npm install
npm run db:push     # creates data/praat.db from lib/schema.ts
npm run dev
```

Open http://localhost:3000, then http://localhost:3000/api/test: it should return two Dutch sentences.

Pages: `/` (the tutor: your next step, a free-chat input, the other scenarios; asks for your level first when none is set), `/chat/[id]` (the conversation, with corrections behind a marker under each of your messages), `/chat/[id]/recap` (after "Finish": mistake count, first corrections, the next step), `/progress` (level and counts, links to the lists), `/conversations`, `/mistakes`, `/level` (set your level or take the placement check), `/reading` (pick a topic for a text at your level, past readings with scores), `/reading/[id]` (the text: tap a word to translate and save it, then answer the questions; once graded it shows a recap with the next step), `/listening` (pick a situation for a dialogue at your level, past listenings with scores), `/listening/[id]` (make the audio once, then play it with seek, back 5 seconds and three speeds; the transcript is behind "Show transcript"; then the questions, a dictation of up to 3 lines, and a recap with the next step), `/vocabulary` (saved words).

Other commands: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

Audio is kept as WAV files in `data/audio/` (`<id>.wav` for a dialogue, `<id>-<line>.wav` for a dictation line), about 3 MB per minute. Deleting a file is safe: the page offers "Make audio" again.

`.env.local` and `data/` (the database and the audio) are per checkout: each git worktree needs its own copy.

After pulling a change to `lib/schema.ts`: back up `data/praat.db`, then run `npm run db:push`.

## Troubleshooting

- `/api/test` returns "model is currently experiencing high demand": Google-side overload on that model. Wait, or try another model in `lib/ai.ts`.
- `/api/test` returns "GOOGLE_GENERATIVE_AI_API_KEY is not set": add the key to `.env.local` and restart `npm run dev`.
- `next dev` shows a Turbopack panic about `app/globals.css` ("node process exited … 0xc0000142"): cause unclear (seen after force-stopping and restarting dev). Stop dev, delete `.next`, start again.
- "Make audio" shows "Gemini call failed" or a rate-limit message: the speech model (`SPEECH_MODEL_ID` in `lib/ai.ts`) has its own free-tier limits. Wait and use "Try again", or "Use the browser voice" (needs a Dutch voice installed in the OS).
- npm 11 warns that esbuild's install script is blocked. Nothing needs it so far; ignore the warning.
