// Shared types — strict, no any.

export type SyncStatus = 'local' | 'synced' | 'pending' | 'offline' | 'error';

export type Tab = 'paints' | 'armies' | 'settings';

/** One entry in the vendored Citadel catalogue (src/data/paints.json). */
export interface CataloguePaint {
  name: string;
  brand: string;
  type: string; // Base | Layer | Shade | Technical | Contrast | Spray …
  hex: string;
}

/** A paint the user owns (row in the `paints` table). */
export interface InventoryPaint {
  id: string;
  catalogueName: string;
  name: string;
  hex: string;
  type: string;
  count: number;
  notes: string;
  dateAdded: string; // ISO
  updatedAt: string; // ISO, for last-write-wins sync
}

export interface Unit {
  id: string;
  name: string;
  points: number;
}

export interface Army {
  id: string;
  name: string;
  faction: string;
  units: Unit[];
  paintNames: string[]; // catalogue paint names needed for this army
  updatedAt: string;
}

export type SyncOp = 'upsert' | 'delete';

export interface SyncQueueItem {
  id: string;
  table: 'paints' | 'armies' | 'settings';
  recordId: string;
  op: SyncOp;
  at: string; // ISO
}

/** A deletion marker, so deletes propagate between devices. */
export interface Tombstone {
  key: string; // `${table}:${id}`
  table: 'paints' | 'armies';
  id: string;
  at: string; // ISO
}

/** The whole sync payload stored as data.json in the private repo. */
export interface SyncPayload {
  version: number;
  savedAt: string;
  paints: InventoryPaint[];
  armies: Army[];
  tombstones: Tombstone[];
}
