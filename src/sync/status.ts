import { getCachedStatus } from './sync';
import type { SyncStatus } from '../types';

export function currentSyncStatus(): SyncStatus {
  return getCachedStatus();
}
