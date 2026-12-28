import { db } from '../storage/db';
import {
  getSetting,
  listArmies,
  listPaints,
  listTombstones,
  onStoreChange,
  pendingSync,
  setSetting,
} from '../storage/store';
import { fetchRemote, getSyncConfig, pushRemote } from './github';
import type { Army, InventoryPaint, SyncPayload, SyncStatus, Tombstone } from '../types';

/**
 * Sync engine (step 8, GitHub flavour). Local Dexie is the source of truth
 * for the UI. syncNow() merges local <-> remote data.json with
 * last-write-wins per record (updatedAt) and tombstones for deletes, then
 * pushes the merged state back. Auto-syncs (debounced) on every change
 * when a private repo + token are configured in Settings.
 */

export const SYNC_STATUS_EVENT = 'hobbyvault:syncstatus';
const STATUS_SETTING = 'syncStatus';

let cachedStatus: SyncStatus = 'local';
let lastMessage = '';
let syncTimer: number | null = null;

export function getCachedStatus(): SyncStatus {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline';
  return cachedStatus;
}

async function setStatus(status: SyncStatus, message: string): Promise<void> {
  cachedStatus = status;
  lastMessage = message;
  await setSetting(STATUS_SETTING, JSON.stringify({ status, message, at: new Date().toISOString() }));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SYNC_STATUS_EVENT));
}

export function lastSyncMessage(): string {
  return lastMessage;
}

/* ---------- pure merge: last-write-wins per record, tombstones for deletes ---------- */

type Recordish = InventoryPaint | Army;

function newerTombstone(tombstones: Tombstone[], table: string, id: string): Tombstone | null {
  return tombstones.find((t) => t.table === table && t.id === id) ?? null;
}

function mergeTable<T extends Recordish>(local: T[], remote: T[], tombs: Tombstone[], table: string): { records: T[]; changed: boolean } {
  const byId = new Map<string, T>();
  let changed = false;
  for (const r of local) byId.set((r as { id: string }).id, r);
  for (const r of remote) {
    const id = (r as { id: string }).id;
    const existing = byId.get(id);
    if (!existing) {
      byId.set(id, r);
      changed = true;
    } else if (r.updatedAt > existing.updatedAt) {
      byId.set(id, r);
      changed = true;
    }
  }
  // apply tombstones: a delete newer than the record wins
  const records: T[] = [];
  for (const [id, rec] of byId) {
    const tomb = newerTombstone(tombs, table, id);
    if (tomb && tomb.at > rec.updatedAt) {
      byId.delete(id);
      changed = true;
      continue;
    }
    records.push(rec);
  }
  return { records, changed };
}

export function mergeState(local: SyncPayload, remote: SyncPayload | null): { merged: SyncPayload; changed: boolean } {
  if (!remote) return { merged: local, changed: false };
  const allTombs = [...local.tombstones];
  for (const t of remote.tombstones) {
    if (!allTombs.some((x) => x.key === t.key)) allTombs.push(t);
    else {
      const ex = allTombs.find((x) => x.key === t.key)!;
      if (t.at > ex.at) { ex.at = t.at; }
    }
  }
  const paints = mergeTable(local.paints, remote.paints, allTombs, 'paints');
  const armies = mergeTable(local.armies, remote.armies, allTombs, 'armies');
  const changed = paints.changed || armies.changed || remote.tombstones.length > 0;
  return {
    merged: { version: 1, savedAt: new Date().toISOString(), paints: paints.records, armies: armies.records, tombstones: allTombs },
    changed,
  };
}

/* ---------- sync now ---------- */

export async function syncNow(): Promise<{ status: SyncStatus; message: string }> {
  const cfg = getSyncConfig();
  if (!cfg) {
    const q = await pendingSync();
    return {
      status: 'local',
      message: `Local-only mode — no sync repo configured in Settings. ${q.length} change(s) stored locally.`,
    };
  }
  try {
    const [paints, armies, tombstones] = await Promise.all([listPaints(), listArmies(), listTombstones()]);
    const local: SyncPayload = { version: 1, savedAt: new Date().toISOString(), paints, armies, tombstones };
    const remote = await fetchRemote(cfg);
    const { merged, changed } = mergeState(local, remote);

    if (changed || !remote) {
      // write merged state locally
      await db.transaction('rw', db.paints, db.armies, db.tombstones, async () => {
        const localIds = new Set(paints.map((p) => p.id));
        const mergedIds = new Set(merged.paints.map((p) => p.id));
        await db.paints.bulkDelete([...localIds].filter((id) => !mergedIds.has(id)));
        await db.paints.bulkPut(merged.paints);
        const localArmyIds = new Set(armies.map((a) => a.id));
        const mergedArmyIds = new Set(merged.armies.map((a) => a.id));
        await db.armies.bulkDelete([...localArmyIds].filter((id) => !mergedArmyIds.has(id)));
        await db.armies.bulkPut(merged.armies);
        await db.tombstones.bulkPut(merged.tombstones);
      });
    }
    await pushRemote(cfg, merged);
    const msg = `Synced ${merged.paints.length} paints, ${merged.armies.length} armies to ${cfg.owner}/${cfg.repo}/${cfg.path}`;
    await setStatus('synced', msg);
    return { status: 'synced', message: msg };
  } catch (e) {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    const status: SyncStatus = offline ? 'offline' : 'error';
    const msg = offline ? 'Offline — changes stay local, will sync when back online.' : `Sync error: ${(e as Error).message}`;
    await setStatus(status, msg);
    return { status, message: msg };
  }
}

/** Debounced auto-sync after local changes. */
export function scheduleSync(): void {
  if (!getSyncConfig()) return;
  if (syncTimer !== null) clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    void syncNow();
  }, 1500);
}

/** Called once at app start: restore cached status, register change hook, initial sync. */
export async function initSync(): Promise<void> {
  const stored = await getSetting(STATUS_SETTING);
  if (stored) {
    try {
      const s = JSON.parse(stored) as { status: SyncStatus; message: string };
      cachedStatus = s.status;
      lastMessage = s.message ?? '';
    } catch { /* ignore */ }
  }
  onStoreChange(() => {
    if (getSyncConfig() && cachedStatus !== 'pending') {
      void setStatus('pending', 'Changes pending sync…');
    }
    scheduleSync();
  });
  if (getSyncConfig() && navigator.onLine) {
    void syncNow();
  }
}
