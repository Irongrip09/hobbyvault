# HobbyVault — Warhammer painting recipes

An offline-first PWA for your hobby: a **paint catalogue** (395 Citadel paints with real swatch colours), your **paint inventory** (counts, notes), and your **armies** (units, points totals, paints needed with owned/not-owned status). Works on your phone in the garage — installable, fully offline.

Stack: Vite + TypeScript (strict, no `any` in shared modules) + Tailwind CSS v3 + Lucide icons + Dexie/IndexedDB + vite-plugin-pwa. Sync via Supabase (optional, step 8).

## Local dev

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve dist/ (PWA active here)
npx playwright test   # e2e smoke tests (builds + previews automatically)
node scripts/screenshot.mjs <label>   # phone 390x844 + desktop 1280x800 screenshots → screenshots/
node scripts/fetch-paints.mjs         # re-vendor the Citadel catalogue → src/data/paints.json
node scripts/gen-icons.mjs             # regenerate raster PNG icons (optional)
```

## Install on Android (phone in the garage)

Open the deployed URL in Chrome → menu → **“Add to Home Screen”** (or “Install app”). The service worker precaches everything, so it opens with no signal. iOS: Safari → Share → Add to Home Screen.

## Deploy to GitHub Pages

The repo ships `.github/workflows/pages.yml`, so pushing to `main` builds and deploys automatically (Settings → Pages → Source: **GitHub Actions** — that is the default for workflow deployments). The app is served under the repo name, hence `base: '/hobbyvault/'` in `vite.config.ts` — change both if you rename the repo. Live URL: `https://<your-username>.github.io/hobbyvault/`.

If you enable sync (below), add that URL to the Supabase auth redirect allow-list.

## Sync between phone and PC (Supabase, optional)

Local Dexie/IndexedDB is always the source of truth for the UI. Sync is opt-in:

1. Create a free project at [supabase.com](https://supabase.com) → Project Settings → API → copy **URL** and **anon public key**.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. Rebuild/redeploy (put them in GitHub Actions secrets `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` for Pages).
3. Enable **Email** auth (Authentication → Providers) and add your Pages URL to **Authentication → URL Configuration → Redirect URLs**.
4. Run this SQL in the Supabase SQL editor (schema for step 8):

```sql
create table if not exists public.paints (
  id text primary key,
  user_id uuid not null default auth.uid(),
  name text not null,
  hex text not null default '',
  type text not null default '',
  count integer not null default 1,
  notes text not null default '',
  date_added timestamptz not null,
  updated_at timestamptz not null
);
create table if not exists public.armies (
  id text primary key,
  user_id uuid not null default auth.uid(),
  name text not null,
  faction text not null default '',
  units jsonb not null default '[]',
  paint_names jsonb not null default '[]',
  updated_at timestamptz not null
);
create table if not exists public.settings (
  key text not null,
  user_id uuid not null default auth.uid(),
  value text not null default '',
  updated_at timestamptz not null,
  primary key (user_id, key)
);
alter table public.paints enable row level security;
alter table public.armies enable row level security;
alter table public.settings enable row level security;
create policy "own rows" on public.paints for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on public.armies for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on public.settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

5. Sync design (`src/sync/`): every write is enqueued into the local `syncQueue` table; **Sync now** pushes the queue to Supabase and pulls remote rows newer than the last pull, **last-write-wins per record via `updated_at`**. The header icon shows `Local only / Pending sync / Synced / Offline / Sync error`. Without `.env` the app runs local-only (current state — the wiring is stubbed with TODOs in `src/sync/sync.ts` and `supabase.ts`).

## Project layout

```
src/
  types.ts            shared types (strict)
  app.ts              shell + hash router
  components/         header (sync badge), nav (bottom bar / sidebar)
  views/              paintsView, armiesView, settingsView
  storage/            db.ts (Dexie schema) + store.ts (single access module)
  sync/               supabase client + sync queue module (step 8)
  data/paints.json    vendored Citadel catalogue (offline)
public/icon.svg       app icon (gold palette on dark)
tests/e2e.spec.ts     Playwright smoke tests
```
