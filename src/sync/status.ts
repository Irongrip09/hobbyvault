import { currentStatus } from './sync';
import type { SyncStatus } from '../types';

export function currentSyncStatus(): SyncStatus {
  // Header badge: local-only until Supabase is configured (TODO step 8).
  return currentStatus();
}
