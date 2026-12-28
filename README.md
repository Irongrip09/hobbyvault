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

## Sync between phone and PC (private GitHub repo, no login)

Local Dexie/IndexedDB is always the source of truth for the UI. Sync is opt-in and needs **no account**:

1. Create a **private** repo (e.g. `hobbyvault-data`) — private repos work fine with the API; only GitHub *Pages* requires public.
2. Create a fine-grained personal access token scoped to **that one repo only**, permission **Contents: read/write** (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained).
3. On **each device** (phone + PC), open the app → **Settings** → fill in owner, repo, branch (`main`), file path (`hobbyvault-data.json`) and the token → **Save sync settings** → **Sync now**.

How it works (`src/sync/`): the whole state (paints, armies, deletion tombstones) is stored as one `data.json` in the private repo. Every local change schedules a debounced sync; **Sync now** merges local ↔ remote with **last-write-wins per record via `updatedAt`**, then pushes the merged state. The header badge shows `Local only / Pending sync / Synced / Offline / Sync error`.

**Privacy:** the token is entered at runtime and stored only in each browser's `localStorage` — it is never written into the repo, the `data.json` payload, or the deployed JS bundle (verify with DevTools → Sources if paranoid). The public app repo contains only code; your data lives solely in the private repo. A stranger opening the app URL gets their own empty local database and cannot see or change your data.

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
