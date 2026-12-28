import Dexie, { type Table } from 'dexie';
import type { Army, InventoryPaint, SyncQueueItem, Tombstone } from '../types';

/**
 * Dexie/IndexedDB schema (step 6). All data access goes through store.ts,
 * so the sync layer (step 8) can sit on top without the views changing.
 */
export class HobbyVaultDB extends Dexie {
  paints!: Table<InventoryPaint, string>;
  armies!: Table<Army, string>;
  settings!: Table<{ key: string; value: string }, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  tombstones!: Table<Tombstone, string>;

  constructor() {
    super('hobbyvault');
    this.version(1).stores({
      paints: 'id',
      armies: 'id',
      settings: 'key',
      syncQueue: 'id',
    });
    this.version(2).stores({
      tombstones: 'key',
    });
  }
}

export const db = new HobbyVaultDB();

/** One-time migration from the localStorage state used in steps 4–5. */
export async function migrateFromLocalStorage(): Promise<void> {
  const LEGACY_KEY = 'hobbyvault-v1';
  const raw = localStorage.getItem(LEGACY_KEY);
  if (!raw) return;
  const legacy = JSON.parse(raw) as {
    paints?: InventoryPaint[];
    armies?: Army[];
    settings?: Record<string, string>;
    syncQueue?: SyncQueueItem[];
  };
  const counts = await Promise.all([db.paints.count(), db.armies.count()]);
  if (counts[0] === 0 && legacy.paints?.length) await db.paints.bulkPut(legacy.paints);
  if (counts[1] === 0 && legacy.armies?.length) await db.armies.bulkPut(legacy.armies);
  if (legacy.settings) {
    await db.settings.bulkPut(Object.entries(legacy.settings).map(([key, value]) => ({ key, value })));
  }
  if (legacy.syncQueue?.length) await db.syncQueue.bulkPut(legacy.syncQueue);
  localStorage.removeItem(LEGACY_KEY);
}
