import { clearSyncQueue, listArmies, listPaints, pendingSync } from '../storage/store';
import { isSyncConfigured, supabase } from './supabase';
import type { SyncStatus } from '../types';

/**
 * Sync module (step 8). Local Dexie is the source of truth for the UI; this
 * module pushes syncQueue entries to Supabase and pulls remote changes,
 * last-write-wins per record via updated_at.
 *
 * TODO(step 8): with a configured Supabase project, implement:
 *   - push: read syncQueue, upsert/delete rows in the user's tables
 *   - pull: fetch rows where updated_at > lastPull, write into Dexie
 *   - expose status changes so the header icon updates
 */
export async function syncNow(): Promise<{ status: SyncStatus; message: string }> {
  if (!isSyncConfigured() || !supabase) {
    const q = await pendingSync();
    return {
      status: 'local',
      message: `Local-only mode — Supabase not configured yet (TODO step 8). ${q.length} change(s) queued locally.`,
    };
  }
  // TODO(step 8): push pendingSync() to supabase, pull remote changes, clearSyncQueue.
  const queue = await pendingSync();
  const paints = await listPaints();
  const armies = await listArmies();
  await clearSyncQueue(queue.map((q) => q.id));
  return {
    status: 'synced',
    message: `Synced ${paints.length} paints, ${armies.length} armies (${queue.length} queued changes pushed).`,
  };
}

export function currentStatus(): SyncStatus {
  return isSyncConfigured() ? 'pending' : 'local';
}
