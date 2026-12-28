import { icon } from '../lib/icons';
import { listArmies, listPaints, pendingSync } from '../storage/store';
import { getSyncConfig, saveSyncConfig } from '../sync/github';
import { lastSyncMessage, syncNow } from '../sync/sync';

export async function mountSettingsView(main: HTMLElement): Promise<void> {
  const [paints, armies, queue] = await Promise.all([listPaints(), listArmies(), pendingSync()]);
  const cfg = getSyncConfig();

  main.innerHTML = `
  <section class="space-y-4">
    <h2 class="font-display text-2xl text-gold">Settings</h2>

    <div class="card space-y-3">
      <h3 class="font-semibold flex items-center gap-2">${icon('refresh-cw', 'w-4 h-4 text-gold')} Sync between your devices</h3>
      <p class="text-sm text-muted">
        Syncs your paints &amp; armies to a <strong>data.json in a private GitHub repo</strong>, so your phone and PC stay in sync.
        Create a private repo (e.g. <code>hobbyvault-data</code>) and a fine-grained token with <em>Contents: read/write</em> on that repo only.
      </p>
      <form id="sync-cfg-form" class="grid gap-2 sm:grid-cols-2">
        <label class="text-xs text-muted">Repo owner<input name="owner" class="input" value="${cfg?.owner ?? ''}" placeholder="Irongrip09" autocomplete="off"></label>
        <label class="text-xs text-muted">Repository<input name="repo" class="input" value="${cfg?.repo ?? ''}" placeholder="hobbyvault-data" autocomplete="off"></label>
        <label class="text-xs text-muted">Branch<input name="branch" class="input" value="${cfg?.branch ?? 'main'}" placeholder="main" autocomplete="off"></label>
        <label class="text-xs text-muted">File path<input name="path" class="input" value="${cfg?.path ?? 'hobbyvault-data.json'}" placeholder="hobbyvault-data.json" autocomplete="off"></label>
        <label class="text-xs text-muted sm:col-span-2">Access token (stored only in this browser)
          <input name="token" type="password" class="input" value="${cfg?.token ?? ''}" placeholder="github_pat_…" autocomplete="off">
        </label>
        <div class="flex gap-2 sm:col-span-2">
          <button type="submit" class="btn btn-primary">${icon('save', 'w-4 h-4')} Save sync settings</button>
          <button type="button" class="btn" id="sync-now">${icon('refresh-cw', 'w-4 h-4')} Sync now</button>
        </div>
      </form>
      <p class="text-xs text-muted" id="sync-message">${lastSyncMessage() || (cfg ? 'Configured.' : 'Local-only mode — nothing is sent anywhere until you configure a private repo above.')}</p>
    </div>

    <div class="card space-y-2">
      <h3 class="font-semibold flex items-center gap-2">${icon('database', 'w-4 h-4 text-gold')} Local data</h3>
      <p class="text-sm text-muted">${paints.length} paints in My Paints · ${armies.length} armies · ${queue.length} change(s) queued.</p>
    </div>

    <div class="card space-y-2">
      <h3 class="font-semibold flex items-center gap-2">${icon('info', 'w-4 h-4 text-gold')} About</h3>
      <p class="text-sm text-muted">HobbyVault — offline-first PWA. Data lives in IndexedDB on this device and optionally syncs to your private GitHub repo. No accounts, no sharing.</p>
    </div>
  </section>`;

  main.querySelector<HTMLFormElement>('#sync-cfg-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    const val = (n: string) => f.querySelector<HTMLInputElement>(`[name="${n}"]`)?.value.trim() ?? '';
    const token = val('token');
    if (!token || !val('owner') || !val('repo')) {
      const m = main.querySelector('#sync-message');
      if (m) m.textContent = 'Fill in token, owner and repo to enable sync.';
      return;
    }
    saveSyncConfig({ token, owner: val('owner'), repo: val('repo'), branch: val('branch') || 'main', path: val('path') || 'hobbyvault-data.json' });
    const m = main.querySelector('#sync-message');
    if (m) m.textContent = 'Saved — token stays in this browser only. Syncing…';
    void syncNow().then((r) => {
      const m2 = main.querySelector('#sync-message');
      if (m2) m2.textContent = r.message;
    });
  });

  main.querySelector<HTMLButtonElement>('#sync-now')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const msg = main.querySelector('#sync-message');
    if (msg) msg.textContent = 'Syncing…';
    btn.disabled = true;
    const r = await syncNow();
    if (msg) msg.textContent = r.message;
    btn.disabled = false;
  });
}
