# TaxHacker — Replit Setup

## About
TaxHacker is a self-hosted AI-powered accounting application for freelancers and small businesses. It automatically parses receipts and invoices using LLMs (OpenAI, Google Gemini, Mistral) and tracks expenses/income.

## Architecture
- **Framework:** Next.js 15 (App Router, Turbopack)
- **Database:** PostgreSQL (Replit built-in) via Prisma ORM
- **Auth:** better-auth with email OTP (self-hosted mode bypasses auth)
- **AI:** LangChain with OpenAI / Google Gemini / Mistral support
- **File storage:** Local filesystem (`./data/uploads`)
- **Telegram Bot:** node-telegram-bot-api (polling mode), runs via tsx

## Workflows
1. **Start application** — `npm run dev` → Next.js on port 5000
2. **Telegram Bot** — `npm run bot` → standalone bot process (console output)

## Key Environment Variables
- `DATABASE_URL` — Replit PostgreSQL (auto-set)
- `BETTER_AUTH_SECRET` — Auth secret (set via Replit Secrets)
- `TELEGRAM_BOT_TOKEN` — Telegram bot token (set via Replit Secrets)
- `SELF_HOSTED_MODE=true` — Bypasses auth, uses single user
- `UPLOAD_PATH=./data/uploads` — File upload directory
- `OPENAI_API_KEY` / `GOOGLE_API_KEY` / `MISTRAL_API_KEY` — AI providers (optional, set via bot /settings)

## Telegram Bot Features
- `/start` — Welcome message, creates user account automatically
- `/help` — Command list
- `/transactions` — Paginated transaction list with inline buttons
- `/stats` — Monthly expense/income summary
- `/categories` — List all categories and projects
- `/settings` — Set AI API keys (OpenAI, Google, Mistral) via inline buttons
- Photo/Document upload — Downloads file, prompts for AI analysis
- AI analysis — Parses receipt with LLM, shows results, saves as transaction
- `/cancel` — Cancel any ongoing action

## Bot File Structure
```
telegram/
  index.ts          — Entry point
  bot.ts            — Main bot setup, event handlers
  auth.ts           — Telegram user → DB user mapping
  state.ts          — In-memory user state (for multi-step flows)
  handlers/
    start.ts        — /start and /help
    transactions.ts — /transactions and transaction detail
    stats.ts        — /stats
    categories.ts   — /categories
    settings.ts     — /settings and API key input
    files.ts        — File upload, AI analysis, save transaction
```

## Bot User Model
Each Telegram user gets a unique account: `telegram_{telegramId}@taxhacker.bot`
On first use, default categories, projects, currencies, and fields are created automatically.

## Notes
- `"use server"` directives removed from `models/files.ts`, `ai/analyze.ts`, `lib/previews/images.ts`, `lib/previews/pdf.ts` — these are Next.js only, not needed in Node.js
- Bot uses `tsx` runtime with `@/` path aliases from root `tsconfig.json`
- All amounts stored in cents (integer), displayed as decimals
