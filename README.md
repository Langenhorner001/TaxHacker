<div align="center">

<img src="public/logo/512.png" width="128" alt="TaxHacker Logo" />

# 🤖 TaxHacker Telegram Bot

### Your Personal AI Accountant — Right Inside Telegram

**Upload a receipt. AI parses it. Transaction saved. That simple.**

[![Built with Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![Telegram Bot API](https://img.shields.io/badge/Telegram-Bot%20API-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/api)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://postgresql.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![AI Powered](https://img.shields.io/badge/AI-OpenAI%20%7C%20Gemini%20%7C%20Mistral-FF6B35?style=for-the-badge&logo=openai&logoColor=white)](https://openai.com)

---

> 🙏 **Based on [TaxHacker](https://github.com/vas3k/TaxHacker)** by [@vas3k](https://github.com/vas3k) — an open-source self-hosted AI accountant web app, converted into a fully functional **Telegram Bot**.

</div>

---

## 📖 Table of Contents

- [What is This?](#-what-is-this)
- [Features](#-features)
- [How It Works](#-how-it-works)
- [Tech Stack](#-tech-stack)
- [Setup Guide](#-setup-guide)
  - [Prerequisites](#prerequisites)
  - [Step 1: Create Bot with BotFather](#step-1-create-your-telegram-bot-with-botfather)
  - [Step 2: Clone & Install](#step-2-clone--install)
  - [Step 3: Environment Variables](#step-3-environment-variables)
  - [Step 4: Database Setup](#step-4-database-setup)
  - [Step 5: Run the Bot](#step-5-run-the-bot)
- [Bot Commands Reference](#-bot-commands-reference)
- [BotFather Commands Cheatsheet](#-botfather-commands-cheatsheet)
- [AI Provider Setup](#-ai-provider-setup)
- [Project Structure](#-project-structure)
- [Original Project Credits](#-original-project-credits)
- [License](#-license)

---

## 🌟 What is This?

**TaxHacker Telegram Bot** is a powerful, self-hosted AI accounting assistant that lives entirely inside Telegram. No web browser needed. No complicated dashboards. Just send a photo of your receipt and let AI do the rest.

Built on top of the excellent open-source [TaxHacker](https://github.com/vas3k/TaxHacker) web app — all the core power (AI parsing, Prisma database, multi-currency support, custom categories) is kept intact, with a brand-new Telegram-native interface layered on top.

**Perfect for:**
- 🧑‍💼 Freelancers tracking client project expenses
- 🏪 Small business owners managing receipts on the go
- ✈️ Travelers logging foreign currency purchases instantly
- 📊 Anyone who hates manual bookkeeping

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📷 **Receipt Upload** | Send any photo or PDF — bot downloads and stores it securely |
| 🤖 **AI Parsing** | LLM extracts name, amount, date, merchant, and category automatically |
| 💱 **Multi-Currency** | Supports 100+ world currencies including crypto (BTC, ETH, and more) |
| 📋 **Transaction History** | Browse all transactions with smooth inline button pagination |
| 📊 **Monthly Stats** | Expense/income summary with top spending categories breakdown |
| 🏷️ **Categories & Projects** | Organized expense tracking — 20+ default categories pre-loaded |
| ⚙️ **In-Bot AI Key Setup** | Configure OpenAI / Gemini / Mistral API keys directly in chat |
| 🔐 **Per-User Isolation** | Every Telegram user gets their own private data account |
| 🏦 **Persistent Database** | Full PostgreSQL storage — your data is always safe |
| 🔄 **No-Code Flow** | Multi-step flows guided by inline buttons, no commands to memorize |

---

## 🎬 How It Works

```
You                        TaxHacker Bot                  AI (OpenAI / Gemini / Mistral)
 │                               │                                    │
 │──── /start ──────────────────>│                                    │
 │<─── Welcome! Account created ─│                                    │
 │                               │                                    │
 │──── Send receipt photo ──────>│                                    │
 │                               │──── Download & store file ─────────│
 │<─── "Analyze with AI?" ──────│                                    │
 │                               │                                    │
 │──── Click "🤖 Analyze" ──────>│                                    │
 │                               │──── Image + prompt + schema ──────>│
 │                               │<─── Structured JSON result ────────│
 │                               │                                    │
 │<─── Parsed result shown: ─────│                                    │
 │     📝 Name: Amazon Purchase  │                                    │
 │     💵 Amount: 49.99 USD      │                                    │
 │     📅 Date: 2025-03-15       │                                    │
 │     🏪 Merchant: Amazon       │                                    │
 │     🏷 Category: online       │                                    │
 │                               │                                    │
 │──── Click "✅ Save" ──────────>│                                    │
 │                               │──── Saved to PostgreSQL ───────────│
 │<─── "Transaction saved!" ─────│                                    │
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Bot Framework** | [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api) v0.67 |
| **Runtime** | Node.js 20 + [tsx](https://github.com/privatenumber/tsx) (TypeScript, no build step) |
| **Web Framework** | Next.js 15 (App Router + Turbopack) |
| **Database** | PostgreSQL via [Prisma ORM](https://prisma.io) v6 |
| **AI / LLM** | LangChain with OpenAI / Google Gemini / Mistral |
| **Auth** | [better-auth](https://better-auth.com) with email OTP |
| **File Processing** | Sharp (image resize), pdf2pic + Ghostscript (PDF → image) |
| **Language** | TypeScript (strict mode throughout) |

---

## 🚀 Setup Guide

### Prerequisites

Make sure you have these installed before starting:

- **Node.js 20+** — [Download here](https://nodejs.org)
- **PostgreSQL** — Running locally or a cloud instance
- **Telegram account** — To create and use the bot
- **Ghostscript** — Required for PDF parsing (`sudo apt install ghostscript` on Linux)
- **At least one AI API key** — OpenAI, Google, or Mistral

---

### Step 1: Create Your Telegram Bot with BotFather

Open Telegram, search for **[@BotFather](https://t.me/BotFather)**, and follow these steps:

#### 🤖 Create the Bot

```
/newbot
```
BotFather will ask for:
1. **Name** — Display name, e.g. `My TaxHacker Bot`
2. **Username** — Must end in `bot`, e.g. `mytaxhacker_bot`

You'll receive a token like:
```
1234567890:ABCDefGhIJKlmNoPQRsTUVwxyZ
```
> ⚠️ **Keep this token secret!** Anyone with it can control your bot.

#### 📝 Set Bot Description

```
/setdescription
```
Paste this:
```
AI-powered accounting bot. Upload receipts, track expenses, view stats — all inside Telegram. Built on TaxHacker.
```

#### ℹ️ Set About Text

```
/setabouttext
```
Paste this:
```
Your personal AI accountant. Send a receipt photo → AI parses it → Transaction saved. No app needed.
```

#### 📋 Set Command Menu

```
/setcommands
```
Paste this entire block *(BotFather accepts it as-is)*:
```
start - Start the bot and create your account
help - Show all available commands
transactions - View your recent transactions
stats - Monthly expense and income summary
categories - View all categories and projects
settings - Configure AI provider API keys
cancel - Cancel any ongoing action
```

#### 🖼️ Set Profile Picture *(optional)*

```
/setuserpic
```
Upload any image to set as the bot's avatar.

#### 🔒 Disable Group Joining *(recommended for privacy)*

```
/setjoingroups
```
Select **Disable** — this bot is designed for private 1-on-1 conversations only.

---

### Step 2: Clone & Install

```bash
# Clone the repository
git clone https://github.com/your-username/taxhacker-telegram-bot
cd taxhacker-telegram-bot

# Install all dependencies
npm install

# Generate Prisma client
npx prisma generate
```

---

### Step 3: Environment Variables

Create a `.env` file in the root directory:

```env
# ──────────────────────────────────────────────────
# REQUIRED — Bot won't start without these
# ──────────────────────────────────────────────────

# Your PostgreSQL connection string
DATABASE_URL="postgresql://user:password@localhost:5432/taxhacker"

# Telegram Bot Token (from BotFather Step 1)
TELEGRAM_BOT_TOKEN="1234567890:ABCDefGhIJKlmNoPQRsTUVwxyZ"

# Auth secret — any long random string (32+ characters)
# Generate one at: https://generate-secret.vercel.app/32
BETTER_AUTH_SECRET="your-super-long-random-secret-string-here"

# ──────────────────────────────────────────────────
# SELF-HOSTED MODE (recommended for single-user use)
# ──────────────────────────────────────────────────

SELF_HOSTED_MODE=true
UPLOAD_PATH="./data/uploads"

# ──────────────────────────────────────────────────
# AI PROVIDERS — At least one required for parsing
# You can also set these inside the bot via /settings
# ──────────────────────────────────────────────────

# OpenAI (best accuracy)
OPENAI_API_KEY="sk-proj-..."
OPENAI_MODEL_NAME="gpt-4o-mini"

# Google Gemini (free tier available — recommended for beginners)
GOOGLE_API_KEY="AIzaSy..."
GOOGLE_MODEL_NAME="gemini-2.5-flash"

# Mistral AI (fast and affordable)
MISTRAL_API_KEY="..."
MISTRAL_MODEL_NAME="mistral-medium-latest"

# ──────────────────────────────────────────────────
# OPTIONAL — Email and payment features
# ──────────────────────────────────────────────────

RESEND_API_KEY=""          # For email OTP (cloud mode only)
STRIPE_SECRET_KEY=""       # For subscription billing
STRIPE_WEBHOOK_SECRET=""   # For Stripe webhooks
```

---

### Step 4: Database Setup

```bash
# Apply all database migrations (creates all tables)
npx prisma migrate deploy
```

This will create all required tables:
`users`, `sessions`, `transactions`, `files`, `categories`, `projects`, `fields`, `settings`, `currencies`, `progress`, `app_data`

---

### Step 5: Run the Bot

**Telegram Bot only:**
```bash
npm run bot
```

**Both Web App + Bot together:**
```bash
# Terminal 1 — Next.js web dashboard (optional)
npm run dev

# Terminal 2 — Telegram Bot
npm run bot
```

**Production with PM2:**
```bash
npm install -g pm2

# Start bot as a managed background process
pm2 start "npm run bot" --name "taxhacker-bot"

# Save process list so it restarts on server reboot
pm2 save
pm2 startup
```

**Expected output on successful start:**
```
> taxhacker@0.5.5 bot
> tsx --tsconfig tsconfig.json telegram/index.ts

🤖 TaxHacker Telegram Bot started!
```

Now go to Telegram, find your bot, and send `/start` !

---

## 📚 Bot Commands Reference

### Core Commands

| Command | Description |
|---------|-------------|
| `/start` | Initialize your account — runs automatically on first use. Creates a private account with all default categories, currencies, and fields. |
| `/help` | Show all commands with brief descriptions. |
| `/cancel` | Cancel any ongoing multi-step action (like API key entry). |

### Transactions & Finance

| Command | Description |
|---------|-------------|
| `/transactions` | View your transactions in a paginated list. Tap any transaction to see full details — amount, merchant, date, category, notes. |
| `/stats` | Monthly financial summary: total expenses, total income, transaction count, and top 5 spending categories. |

### Organization

| Command | Description |
|---------|-------------|
| `/categories` | List all your expense categories (with their codes) and project tags. |
| `/settings` | Configure your AI provider API keys directly in the bot. Shows which providers are active. |

### File Upload Flow

| Step | Action |
|------|--------|
| 1 | Send any **photo** or **PDF document** to the bot |
| 2 | Bot downloads and securely stores the file |
| 3 | Bot asks: *"AI se Analyze Karein?"* |
| 4 | Tap **🤖 AI se Analyze Karein** |
| 5 | AI extracts all transaction details |
| 6 | Review the parsed results |
| 7 | Tap **✅ Save Karein** to save as a transaction |

---

## 🤖 BotFather Commands Cheatsheet

Full reference of BotFather commands for managing your bot:

| Command | What It Does |
|---------|-------------|
| `/newbot` | Create a brand new Telegram bot |
| `/mybots` | List and manage all your existing bots |
| `/setname` | Change your bot's display name |
| `/setdescription` | Set the long description on the bot's profile page |
| `/setabouttext` | Set the short "About" text shown in bot info |
| `/setuserpic` | Upload a profile photo for your bot |
| `/setcommands` | Define the `/` command menu users see when they type |
| `/deletecommands` | Clear all commands from the menu |
| `/token` | Retrieve the current API token for your bot |
| `/revoke` | Revoke & regenerate your bot token (if compromised) |
| `/setjoingroups` | Enable or disable adding the bot to group chats |
| `/setprivacy` | Set privacy mode for groups (disable to read all messages) |
| `/setinline` | Enable inline mode (type `@yourbot query` in any chat) |
| `/setdomain` | Link your bot to a website domain for login widgets |
| `/deletebot` | Permanently delete the bot *(irreversible!)* |

---

## 🧠 AI Provider Setup

The bot supports three AI providers. You need **at least one** to use receipt/invoice parsing.

### Method A — Set Inside the Bot *(easiest)*

1. Send `/settings` to your bot
2. Click a provider button (**OpenAI**, **Google Gemini**, or **Mistral AI**)
3. Paste your API key when prompted
4. Done! The key is saved to the database and AI is ready.

### Method B — Set in `.env` File

Add the key to your `.env` before starting the bot (see [Step 3](#step-3-environment-variables)).

### Getting Your API Keys

| Provider | Get Key From | Free Tier |
|----------|-------------|-----------|
| **OpenAI** | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | Pay-per-use (very affordable) |
| **Google Gemini** | [aistudio.google.com](https://aistudio.google.com/app/apikey) | ✅ Free tier with generous limits |
| **Mistral AI** | [console.mistral.ai](https://console.mistral.ai/api-keys/) | ✅ Free tier available |

> 💡 **Recommended for beginners:** Start with **Google Gemini** — free tier, excellent accuracy for receipts, no credit card needed.

---

## 📁 Project Structure

```
taxhacker-telegram-bot/
│
├── 🤖 telegram/                    ← Telegram Bot (new addition)
│   ├── index.ts                    ← Entry point
│   ├── bot.ts                      ← Event listeners & routing
│   ├── auth.ts                     ← Telegram user ↔ DB account mapping
│   ├── state.ts                    ← In-memory state for multi-step flows
│   └── handlers/
│       ├── start.ts                ← /start and /help
│       ├── transactions.ts         ← /transactions + detail view
│       ├── stats.ts                ← /stats monthly summary
│       ├── categories.ts           ← /categories list
│       ├── settings.ts             ← /settings + API key input flow
│       └── files.ts                ← Upload → Analyze → Save pipeline
│
├── 🧠 ai/                          ← AI / LLM layer (from TaxHacker)
│   ├── analyze.ts                  ← Analysis orchestrator
│   ├── attachments.ts              ← File → base64 conversion for LLM
│   ├── prompt.ts                   ← Prompt template with dynamic injection
│   ├── schema.ts                   ← JSON schema generator for structured output
│   └── providers/
│       └── llmProvider.ts          ← OpenAI / Gemini / Mistral abstraction
│
├── 💾 models/                      ← Database models (Prisma)
│   ├── users.ts                    ← User CRUD + self-hosted mode
│   ├── transactions.ts             ← Transaction CRUD + filters + pagination
│   ├── files.ts                    ← File record management
│   ├── categories.ts               ← Category CRUD
│   ├── projects.ts                 ← Project CRUD
│   ├── fields.ts                   ← Custom field definitions
│   ├── settings.ts                 ← User settings + LLM config extraction
│   └── defaults.ts                 ← Default categories, fields, currencies, prompts
│
├── 🔧 lib/                         ← Utilities & helpers
│   ├── db.ts                       ← Prisma client singleton
│   ├── files.ts                    ← File paths + security (path traversal protection)
│   ├── config.ts                   ← Typed config from environment variables
│   └── previews/                   ← Image resize + PDF-to-image conversion
│
├── 🗄️ prisma/
│   ├── schema.prisma               ← Full database schema (12 models)
│   └── migrations/                 ← All database migration history
│
├── 🌐 app/                         ← Next.js web app (original TaxHacker UI)
├── components/                     ← React UI components
│
├── package.json                    ← Scripts: dev, bot, build, start
├── tsconfig.json                   ← TypeScript config with @/ path aliases
├── .env.example                    ← Environment variable template
└── replit.md                       ← Replit deployment notes
```

---

## 🙏 Original Project Credits

This Telegram bot is built entirely on top of **[TaxHacker](https://github.com/vas3k/TaxHacker)** — a brilliantly designed open-source self-hosted AI accounting web app created by **[@vas3k](https://github.com/vas3k)**.

> TaxHacker is a self-hosted, AI-powered accounting application for freelancers and small businesses. It uses LLMs to automatically parse receipts, invoices, and financial documents into structured transaction data.

### What Was Kept from the Original

- ✅ Full Prisma database schema and all 10 migrations
- ✅ Complete AI parsing engine (LangChain + all three providers)
- ✅ File handling, PDF/image processing pipeline
- ✅ 20+ default categories, 100+ currencies, default fields and prompts
- ✅ Multi-currency and crypto support
- ✅ Next.js web dashboard (still accessible at port 5000)

### What Was Added in This Fork

- 🆕 Complete Telegram Bot interface (`telegram/` directory)
- 🆕 Per-Telegram-user account creation and isolation
- 🆕 Inline keyboard navigation for all interactions
- 🆕 Secure file download pipeline from Telegram servers
- 🆕 In-bot AI provider key management via `/settings`
- 🆕 Adapted all HTML-formatted messages (no Markdown parsing issues)

**Please ⭐ star the [original TaxHacker repo](https://github.com/vas3k/TaxHacker) if you find this useful!**

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Bot doesn't respond | Check `TELEGRAM_BOT_TOKEN` is correct and bot workflow is running |
| "AI API key not set" | Send `/settings` and configure at least one provider |
| PDF not parsing | Make sure Ghostscript is installed: `sudo apt install ghostscript` |
| Database error | Run `npx prisma migrate deploy` to ensure all tables exist |
| File upload fails | Check `UPLOAD_PATH` directory is writable |
| Old messages not working | Bot state is in-memory — restart sends fresh `/start` |

---

## 📄 License

This project inherits the license from [TaxHacker](https://github.com/vas3k/TaxHacker). See [LICENSE](LICENSE) for details.

---

<div align="center">

Made with ❤️ on top of **[vas3k/TaxHacker](https://github.com/vas3k/TaxHacker)**

If this helped you, please **⭐ star** the original repo!

**[⬆ Back to Top](#-taxhacker-telegram-bot)**

</div>
