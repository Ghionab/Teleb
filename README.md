# 🏆 Trivia Operation Manager

A full-stack web application for managing SIM numbers used in a trivia game operation. Track wins, manage cooldowns, calculate revenue splits, and monitor payments.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS + shadcn/ui
- **ORM**: Prisma
- **Database**: PostgreSQL (Supabase)
- **Deployment**: Vercel

---

## Prerequisites

1. **Node.js 18+** — Download from [nodejs.org](https://nodejs.org) (LTS version recommended)
2. **A Supabase account** — [supabase.com](https://supabase.com) (free tier works)

---

## Setup Guide

### Step 1 — Clone & Install

```bash
cd d:\Dev\MyProject\Tbeat
npm install
```

### Step 2 — Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for it to provision (~1 minute)
3. Go to **Project Settings → Database**
4. Copy the two connection strings

### Step 3 — Configure Environment

Create a `.env.local` file at the project root:

```env
# From Supabase: Project Settings → Database → Connection String → URI
# (Select "Transaction pooler" mode — port 6543)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection for Prisma migrations
# (Select "Session pooler" or "Direct Connection" — port 5432)
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"
```

> **Tip**: In the Supabase dashboard, go to Project Settings → Database → Connection string.
> Use the "Transaction" string (port 6543) for `DATABASE_URL` and "Session" (port 5432) for `DIRECT_URL`.

### Step 4 — Push Database Schema

```bash
npm run db:push
```

This creates all tables in your Supabase database. You'll see:
- `owners` table
- `sim_numbers` table  
- `wins` table

### Step 5 — Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) 🎉

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server at localhost:3000 |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:push` | Sync Prisma schema to database (no migration files) |
| `npm run db:migrate` | Create a proper migration |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |
| `npm run db:generate` | Regenerate Prisma Client |

---

## Deploy to Vercel

1. Push your code to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Add these environment variables in Vercel dashboard:
   - `DATABASE_URL` — your Supabase pooled connection string
   - `DIRECT_URL` — your Supabase direct connection string
4. Deploy! Prisma generate runs automatically via `postinstall`

---

## Business Rules

| Rule | Logic |
|------|-------|
| **Cooldown** | A SIM cannot win again until 7 days after its last win |
| **Owner Amount** | `prize × 0.75` |
| **My Cut** | `ownerAmount × sharePercentage / 100` |
| **Default share** | 20% (configurable per owner) |

### Example Calculation

- Prize: **1000 ETB**
- Owner amount: `1000 × 0.75 = 750 ETB`  
- My cut (20%): `750 × 0.20 = 150 ETB`

---

## Project Structure

```
app/
├── page.tsx              # Dashboard
├── layout.tsx            # Root layout + sidebar
├── numbers/
│   ├── page.tsx          # SIM list with search & filters
│   └── [id]/page.tsx     # SIM detail + win history
├── ready/page.tsx        # Ready to play list
├── unpaid/page.tsx       # Unpaid wins management
├── owners/page.tsx       # Owner CRUD
└── api/
    ├── dashboard/        # Stats aggregation
    ├── numbers/          # SIM CRUD + ready list
    ├── wins/             # Win registration & status updates
    └── owners/           # Owner CRUD

components/
├── layout/Sidebar.tsx
├── ui/                   # shadcn/ui components
└── wins/
    └── RegisterWinDialog.tsx

lib/
├── prisma.ts             # Prisma singleton client
└── utils.ts              # Business logic utilities

prisma/
└── schema.prisma         # Database schema
```

---

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/numbers` | GET | List numbers (search, filter, paginate) |
| `/api/numbers` | POST | Add a new SIM number |
| `/api/numbers/[id]` | GET | Get number details + win history |
| `/api/numbers/[id]` | PATCH | Update name / ban status |
| `/api/numbers/ready` | GET | Numbers ready to play (cooldown expired) |
| `/api/wins` | GET | List wins (filterable by sim, unpaid, unchecked) |
| `/api/wins` | POST | Register a win (checks cooldown, calculates split) |
| `/api/wins/[id]` | PATCH | Update received/paid status |
| `/api/dashboard` | GET | Aggregated stats for dashboard |
| `/api/owners` | GET | List all owners with stats |
| `/api/owners` | POST | Create owner |
| `/api/owners/[id]` | PATCH | Update owner |
| `/api/owners/[id]` | DELETE | Delete owner (blocks if has SIMs) |
