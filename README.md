# NewsAI — News Intelligence Platform

An AI-powered platform that fetches, archives, and transforms news into platform-native social posts. Built with Next.js 16, Claude API, and Google Sheets as the database.

## Features

| Section | What it does |
|---|---|
| **Fetch News** | Claude generates curated news by category/freshness; save to Google Sheets |
| **Create Post** | Turn any saved article into Twitter/X, LinkedIn, Instagram, WhatsApp, or Newsletter posts |
| **News Archive** | Browse, search, filter, sort, and export all saved articles |
| **Settings** | Test Google Sheets connection, view env setup guide |

## Tech Stack

- **Next.js 16** (App Router, `src/` layout)
- **TypeScript** + **Tailwind CSS v4**
- **Claude API** via `@anthropic-ai/sdk` (`claude-sonnet-4-6`)
- **Google Sheets API** via `googleapis` (service account auth)
- **Framer Motion** — all animations, reduced-motion aware
- **shadcn/ui** components + Aceternity UI + Magic UI patterns

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables (see below)
# Edit .env.local with your API keys

# 3. Run development server
npm run dev

# Open http://localhost:3000
```

---

## Environment Variables

Create `.env.local` in the project root:

```env
# Anthropic Claude API
ANTHROPIC_API_KEY=sk-ant-...

# Google Sheets (see setup below)
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----"
GOOGLE_SHEET_ID=your_sheet_id_here

# App
NEXT_PUBLIC_APP_NAME=NewsAI
```

> **Note on `GOOGLE_PRIVATE_KEY`**: Wrap in double quotes. Replace real newlines with `\n` — the app handles both formats automatically.

---

## Google Sheets Setup

### Step 1 — Create a Google Cloud project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **New Project**, give it a name, click **Create**

### Step 2 — Enable the Sheets API

1. **APIs & Services → Library**
2. Search "Google Sheets API" → **Enable**

### Step 3 — Create a Service Account

1. **IAM & Admin → Service Accounts → Create Service Account**
2. Give it a name (e.g. `newsai-sheets`)
3. Click **Done** (no role needed for the account itself)
4. Click the service account → **Keys → Add Key → Create new key → JSON**
5. Download the `.json` key file

### Step 4 — Extract credentials

From the downloaded JSON:
- `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `private_key` → `GOOGLE_PRIVATE_KEY` (keep the `\n` escapes, wrap in double quotes)

### Step 5 — Create and share your Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) → create a new blank spreadsheet
2. **Share** → paste the service account email → set role to **Editor** → Send
3. Copy the Sheet ID from the URL:  
   `https://docs.google.com/spreadsheets/d/**YOUR_SHEET_ID**/edit`
4. Paste it into `GOOGLE_SHEET_ID`

### Sheet structure (auto-created on first save)

The app creates two tabs automatically:

**News** tab — columns A through J:

| ID | Title | Summary | Source | URL | Category | Tag | PublishedAt | FetchedAt | Status |

**Drafts** tab — columns A through G:

| ID | Platform | Content | SourceTitle | Tone | CreatedAt | Status |

---

## API Routes

| Route | Method | Description |
|---|---|---|
| `/api/fetch-news` | POST | Claude-generated news by category |
| `/api/generate-post` | POST | Multi-platform social post generation |
| `/api/sheets/save` | POST | Save news items to Google Sheets |
| `/api/sheets/fetch` | GET | Retrieve saved news (`?category=` filter) |
| `/api/sheets/delete` | DELETE | Soft-delete a row (sets status=deleted) |
| `/api/sheets/save-draft` | POST | Save a generated post to Drafts tab |
| `/api/sheets/test` | GET | Ping the Google Sheets connection |

---

## Build & Checks

```bash
npm run build       # Production build + TypeScript type check
npm run dev         # Dev server on http://localhost:3000
npx tsc --noEmit    # Type check only (no emit)
```

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── fetch-news/
│   │   ├── generate-post/
│   │   └── sheets/{save,fetch,delete,save-draft,test}/
│   ├── archive/page.tsx
│   ├── create-post/page.tsx
│   ├── fetch-news/page.tsx
│   ├── settings/page.tsx
│   ├── trending/page.tsx
│   └── layout.tsx
├── components/
│   ├── aceternity/        # background-beams, sparkles, text-generate-effect
│   ├── layout/            # Sidebar (desktop), MobileNav (bottom bar < 768px), Header
│   ├── magic-ui/          # blur-fade, number-ticker, animated-gradient-text, shimmer
│   ├── news/              # NewsCard, NewsCardSkeleton
│   └── ui/                # shadcn + toast, dialog, alert-dialog, LoadingScreen
├── hooks/
│   ├── useArchive.ts
│   ├── useFetchNews.ts
│   └── useGeneratePost.ts
└── lib/
    ├── googleSheets.ts    # initSheetsClient, append/get/update/delete/test
    └── utils.ts
```

---

## Animations & Accessibility

All Framer Motion animations check `useReducedMotion()` — when the OS "Reduce Motion" preference is on, all transitions become instant. The CSS `@media (prefers-reduced-motion: reduce)` rule also disables all CSS animations.

Key animation moments:
- **App load**: 1.8s LoadingScreen with TextGenerateEffect + progress bar
- **Sidebar**: spring-based active nav indicator, archive count badge with spring scale, fetch-news ready pulse dot
- **Fetch News**: BlurFade stagger on cards, shimmer sweep on generate button
- **Create Post**: step progress line, typewriter content reveal, particle burst on copy click
- **Archive**: NumberTicker count-up on load, filter AnimatePresence fade, floating empty-state loop

---

## Deployment (Vercel)

```bash
vercel deploy
```

Add all env vars in **Vercel → Project → Settings → Environment Variables**.

For `GOOGLE_PRIVATE_KEY` in Vercel: paste the raw value with real newlines (not `\n` escapes) — Vercel stores it correctly.
