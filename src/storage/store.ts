import { uid } from '../lib/uid';
import { db, migrateFromLocalStorage } from './db';
import type { Army, InventoryPaint, SyncQueueItem } from '../types';

/**
 * Single storage module — every data access in the app goes through here.
 * Backed by Dexie/IndexedDB (step 6); the sync layer (step 8) enqueues into
 * syncQueue here and pushes/patches records without the views changing.
 */

let migrated = false;
async function ready(): Promise<void> {
  if (!migrated) {
    await migrateFromLocalStorage();
    migrated = true;
  }
}

async function enqueue(table: SyncQueueItem['table'], recordId: string, op: SyncQueueItem['op']): Promise<void> {
  await db.syncQueue.put({ id: uid(), table, recordId, op, at: new Date().toISOString() });
}

/* ---------- paints (inventory) ---------- */

export async function listPaints(): Promise<InventoryPaint[]> {
  await ready();
  return db.paints.toArray();
}
export async function putPaint(p: InventoryPaint): Promise<void> {
  await ready();
  await db.paints.put(p);
  await enqueue('paints', p.id, 'upsert');
}
export async function deletePaint(id: string): Promise<void> {
  await ready();
  await db.paints.delete(id);
  await enqueue('paints', id, 'delete');
}

/* ---------- armies ---------- */

export async function listArmies(): Promise<Army[]> {
  await ready();
  return db.armies.toArray();
}
export async function putArmy(a: Army): Promise<void> {
  await ready();
  await db.armies.put(a);
  await enqueue('armies', a.id, 'upsert');
}
export async function deleteArmy(id: string): Promise<void> {
  await ready();
  await db.armies.delete(id);
  await enqueue('armies', id, 'delete');
}

/* ---------- settings & sync queue ---------- */

export async function getSetting(key: string): Promise<string | undefined> {
  await ready();
  return (await db.settings.get(key))?.value;
}
export async function setSetting(key: string, value: string): Promise<void> {
  await ready();
  await db.settings.put({ key, value });
}
export async function pendingSync(): Promise<SyncQueueItem[]> {
  await ready();
  return db.syncQueue.toArray();
}
export async function clearSyncQueue(ids: string[]): Promise<void> {
  await db.syncQueue.bulkDelete(ids);
}
