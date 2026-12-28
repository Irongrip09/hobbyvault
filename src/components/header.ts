import { icon } from '../lib/icons';
import type { SyncStatus } from '../types';

const STATUS_META: Record<SyncStatus, { icon: string; label: string; cls: string }> = {
  local: { icon: 'cloud-off', label: 'Local only', cls: 'text-muted' },
  synced: { icon: 'cloud-check', label: 'Synced', cls: 'text-ok' },
  pending: { icon: 'refresh-cw', label: 'Pending sync', cls: 'text-gold' },
  offline: { icon: 'wifi-off', label: 'Offline', cls: 'text-muted' },
  error: { icon: 'cloud-alert', label: 'Sync error', cls: 'text-danger' },
};

export function headerHtml(status: SyncStatus): string {
  const m = STATUS_META[status];
  return `
  <header class="sticky top-0 z-20 flex items-center gap-3 px-4 py-3 bg-ink/95 backdrop-blur border-b border-line">
    <h1 class="font-display font-black text-xl text-gold tracking-wide">HobbyVault</h1>
    <span id="sync-status" class="ml-auto inline-flex items-center gap-1.5 text-xs ${m.cls}" title="Sync status">
      ${icon(m.icon, 'w-4 h-4')}<span class="hidden sm:inline">${m.label}</span>
    </span>
  </header>`;
}
