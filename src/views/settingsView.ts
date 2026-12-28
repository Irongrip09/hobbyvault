import { icon } from '../lib/icons';
import { listArmies, listPaints, pendingSync } from '../storage/store';
import { isSyncConfigured } from '../sync/supabase';
import { syncNow } from '../sync/sync';

export async function mountSettingsView(main: HTMLElement): Promise<void> {
  const [paints, armies, queue] = await Promise.all([listPaints(), listArmies(), pendingSync()]);
  const configured = isSyncConfigured();

  main.innerHTML = `
  <section class="space-y-4">
    <h2 class="font-display text-2xl text-gold">Settings</h2>

    <div class="card space-y-3">
      <h3 class="font-semibold flex items-center gap-2">${icon('user', 'w-4 h-4 text-gold')} Account &amp; sync</h3>
      ${
        configured
          ? `<p class="text-sm text-muted">Supabase configured. Email sign-in TODO(step 8).</p>`
          : `<p class="text-sm text-muted">Running in <strong>local-only mode</strong>. To sync between your phone and PC,
             create a free Supabase project and set <code>VITE_SUPABASE_URL</code> / <code>VITE_SUPABASE_ANON_KEY</code>
             in <code>.env</code> (see .env.example and README).</p>
             <p class="text-xs text-muted">TODO(step 8): email sign-in / sign-out UI once the project exists.</p>`
      }
      <div class="flex gap-2 flex-wrap">
        <button class="btn btn-primary" id="sync-now">${icon('refresh-cw', 'w-4 h-4')} Sync now</button>
        <button class="btn" disabled title="TODO(step 8): requires a Supabase project">${icon('log-in', 'w-4 h-4')} Sign in</button>
      </div>
      <p class="text-xs text-muted" id="sync-message"></p>
    </div>

    <div class="card space-y-2">
      <h3 class="font-semibold flex items-center gap-2">${icon('database', 'w-4 h-4 text-gold')} Local data</h3>
      <p class="text-sm text-muted">${paints.length} paints in My Paints · ${armies.length} armies · ${queue.length} change(s) in the sync queue.</p>
    </div>

    <div class="card space-y-2">
      <h3 class="font-semibold flex items-center gap-2">${icon('info', 'w-4 h-4 text-gold')} About</h3>
      <p class="text-sm text-muted">HobbyVault — offline-first PWA. Data lives in IndexedDB on this device${configured ? '' : ' (local-only until sync is configured)'}.</p>
    </div>
  </section>`;

  main.querySelector<HTMLButtonElement>('#sync-now')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const msg = main.querySelector('#sync-message');
    if (msg) msg.textContent = 'Syncing…';
    const r = await syncNow();
    if (msg) msg.textContent = r.message;
    btn.disabled = true;
    setTimeout(() => { btn.disabled = false; }, 1500);
  });

}
