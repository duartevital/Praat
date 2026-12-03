# Setup

_Last updated: 2026-12-03._

How to run Praat from scratch. Living document — update when steps change.

## Prerequisites

- Node.js (LTS)
- A Gemini API key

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

*Filled in during Phase 0.*

```
npm install
npm run db:push
npm run dev
```

Open http://localhost:3000.

## Troubleshooting

*Add issues and fixes here as they come up.*
