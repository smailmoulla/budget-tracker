# BudgetTracker — Deployment Guide

## Overview
Stack: React + Vite · Supabase (auth + Postgres) · Vercel (hosting)
Estimated time: ~15 minutes.

---

## Step 1 — Create a Supabase project (free)

1. Go to https://supabase.com and sign up / log in.
2. Click **"New project"**.
3. Fill in a name (e.g. `budget-tracker`), a database password (save it), and choose a region close to you (e.g. Frankfurt for France).
4. Click **"Create new project"** and wait ~1 minute for it to provision.

---

## Step 2 — Run the database schema

1. In your Supabase project, click **"SQL Editor"** in the left sidebar.
2. Click **"New query"**.
3. Open the file `schema.sql` from this project and paste its entire contents into the editor.
4. Click **"Run"** (or press Ctrl+Enter).
5. You should see "Success. No rows returned." — your 4 tables are created with security rules.

---

## Step 3 — Get your Supabase API keys

1. In Supabase, go to **Project Settings** (gear icon) → **API**.
2. Copy two values:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **anon / public key** (long string starting with `eyJ...`)

---

## Step 4 — Configure your local environment

1. In the project folder, duplicate `.env.example` and rename it `.env`:
   ```
   cp .env.example .env
   ```
2. Open `.env` and replace the placeholder values:
   ```
   VITE_SUPABASE_URL=https://your-actual-id.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...your-actual-key...
   ```

---

## Step 5 — Run locally to verify everything works

```bash
npm install
npm run dev
```

Open http://localhost:5173 — you should see the login page.
Try registering an account, adding expenses, and bank transactions.
Check Supabase → Table Editor to see your data saved in real time.

---

## Step 6 — Push to GitHub

1. Create a new **private** repository on https://github.com (click "+" → "New repository").
2. In the project folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/budget-tracker.git
   git push -u origin main
   ```
   > ⚠️  The `.gitignore` already excludes `.env` so your keys are safe.

---

## Step 7 — Deploy to Vercel (free)

1. Go to https://vercel.com and sign up / log in with your GitHub account.
2. Click **"Add New Project"** → **"Import Git Repository"**.
3. Select your `budget-tracker` repository and click **"Import"**.
4. Vercel auto-detects Vite. Before clicking Deploy, click **"Environment Variables"** and add:
   - `VITE_SUPABASE_URL` → your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` → your Supabase anon key
5. Click **"Deploy"**.
6. In ~30 seconds, Vercel gives you a live URL like `https://budget-tracker-xyz.vercel.app`.

---

## Step 8 — Enable email confirmation (optional but recommended)

By default Supabase requires email verification before login.
- To **disable** it during development: Supabase → Authentication → Providers → Email → turn off "Confirm email".
- To **keep** it on (recommended for production): users get a confirmation email after registering; they must click the link before logging in.

---

## Project structure

```
budget-tracker/
├── src/
│   ├── main.jsx          # React entry point
│   ├── App.jsx           # Auth routing (shows AuthPage or DashboardPage)
│   ├── AuthPage.jsx      # Login + Register forms (wired to Supabase auth)
│   ├── DashboardPage.jsx # Main app (wired to Supabase DB)
│   ├── api.js            # All database operations in one place
│   ├── supabaseClient.js # Supabase client singleton
│   └── index.css         # Tailwind base styles
├── schema.sql            # Run this once in Supabase SQL Editor
├── .env.example          # Copy to .env and fill in your keys
├── .gitignore            # Excludes .env and node_modules
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

## After deployment — future updates

Any time you push to GitHub, Vercel automatically redeploys. That's it.
