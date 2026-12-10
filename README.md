# CartCycle — Grocery Planner

A mobile-first PWA for planning **monthly groceries** and **weekly vegetables** with budgets, pantry stock, and waste tracking. Currency defaults to **৳ (BDT)**.

> **Current build: local-first.** All data is stored in the browser (IndexedDB via Dexie), so it runs with zero setup and no credentials. The Supabase schema for the shared-family cloud version lives in `supabase/` for the next phase.

## Features

- **Dashboard** — this month / this week spend, budget progress, pantry alerts, waste cost, recent completed cycles.
- **Lists** — current monthly and weekly cycles, check items off, record actual quantity/price/store, add items from templates or ad-hoc, complete/reopen cycles.
- **Templates** — recurring items with cadence (monthly/weekly), unit, default quantity and price, preferred store; auto-fills new cycles.
- **Cycles** — every monthly and weekly cycle with spend vs budget, complete/reopen/delete.
- **Pantry** — stock on hand, low-stock thresholds, expiry dates, quick waste logging.
- **History** — 6-month spend chart, category breakdown, completed cycles, CSV exports.
- **Settings** — currency, monthly/weekly budgets, dark/light theme, stores, categories, JSON backup/restore, CSV exports, demo data, clear data.
- **PWA** — installable with offline app shell (production build).
- **Cycles** run on calendar months (1st–end) and Friday-start weeks.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Dexie (IndexedDB) · date-fns · Recharts · lucide-react · react-router.

## Run

```powershell
cd C:\Users\AKK\Documents\grocery-planner
npm install
npm run dev
```

Open the printed URL. On first load, use **Load demo data** (Dashboard or Settings) to explore, or add templates.

```powershell
npm run build      # typecheck + production build
npm run preview    # serve the production build
npm run lint       # oxlint
```

## Data & backup

Everything is local to the browser. Clearing site data deletes it. Use **Settings → Backup JSON** to export and **Restore** to import. CSV exports are available for templates, pantry, cycles, and waste.

## Deploy

The output is a static site in `dist/`.

- Netlify / Cloudflare Pages: build `npm run build`, publish `dist`.
- Vercel: import the repo; Vite is detected. SPA routing is handled client-side.
- Any static host works; the app uses hash-free browser routing, so add an SPA fallback (`/* → /index.html`) on hosts that need it.

## Cloud phase (Supabase)

`supabase/migrations/` contains the full multi-household schema with RLS, and `supabase/functions/` is reserved for scheduled cycle generation, reminders, and budget checks. To enable shared family sync:

1. Create a Supabase project and apply the migration (`supabase db push` or the SQL editor).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Reconnect `src/lib` to Supabase; the UI and data model already match the schema.

`supabase/seed.sql` is a starting point — replace the placeholder household id with a real one before running.
