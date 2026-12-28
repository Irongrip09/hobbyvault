import type { Army, InventoryPaint, SyncQueueItem } from '../types';

/**
 * Single storage module — all data access goes through here so the sync
 * layer (step 8) and the Dexie/IndexedDB swap (step 6) sit on top without
 * the feature views changing.
 *
 * NOTE(step 6): backed by localStorage for now; swap internals to Dexie.
 */

const LS_KEY = 'hobbyvault-v1';

interface LocalState {
  paints: InventoryPaint[];
  armies: Army[];
  settings: Record<string, string>;
  syncQueue: SyncQueueItem[];
}

function emptyState(): LocalState {
  return { paints: [], armies: [], settings: {}, syncQueue: [] };
}

function load(): LocalState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<LocalState>;
      return {
        paints: s.paints ?? [],
        armies: s.armies ?? [],
        settings: s.settings ?? {},
        syncQueue: s.syncQueue ?? [],
      };
    }
  } catch {
    /* corrupt storage → start fresh */
  }
  return emptyState();
}

function save(s: LocalState): void {
  localStorage.setItem(LS_KEY, JSON.stringify(s));
}

/* ---------- paints (inventory) ---------- */

export async function listPaints(): Promise<InventoryPaint[]> {
  return load().paints;
}
export async function putPaint(p: InventoryPaint): Promise<void> {
  const s = load();
  const i = s.paints.findIndex((x) => x.id === p.id);
  if (i >= 0) s.paints[i] = p;
  else s.paints.push(p);
  s.syncQueue.push({ id: crypto.randomUUID(), table: 'paints', recordId: p.id, op: 'upsert', at: new Date().toISOString() });
  save(s);
}
export async function deletePaint(id: string): Promise<void> {
  const s = load();
  s.paints = s.paints.filter((x) => x.id !== id);
  s.syncQueue.push({ id: crypto.randomUUID(), table: 'paints', recordId: id, op: 'delete', at: new Date().toISOString() });
  save(s);
}

/* ---------- armies ---------- */

export async function listArmies(): Promise<Army[]> {
  return load().armies;
}
export async function putArmy(a: Army): Promise<void> {
  const s = load();
  const i = s.armies.findIndex((x) => x.id === a.id);
  if (i >= 0) s.armies[i] = a;
  else s.armies.push(a);
  s.syncQueue.push({ id: crypto.randomUUID(), table: 'armies', recordId: a.id, op: 'upsert', at: new Date().toISOString() });
  save(s);
}
export async function deleteArmy(id: string): Promise<void> {
  const s = load();
  s.armies = s.armies.filter((x) => x.id !== id);
  s.syncQueue.push({ id: crypto.randomUUID(), table: 'armies', recordId: id, op: 'delete', at: new Date().toISOString() });
  save(s);
}

/* ---------- settings & sync queue ---------- */

export async function getSetting(key: string): Promise<string | undefined> {
  return load().settings[key];
}
export async function setSetting(key: string, value: string): Promise<void> {
  const s = load();
  s.settings[key] = value;
  save(s);
}
export async function pendingSync(): Promise<SyncQueueItem[]> {
  return load().syncQueue;
}
