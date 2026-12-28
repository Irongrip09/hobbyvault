import type { SyncStatus } from '../types';

// Step 8 will replace this with real Supabase sync; until then the app is
// local-only and the header shows a stable "local" status.
// TODO(step 8): wire this to the Supabase sync module.
export function currentSyncStatus(): SyncStatus {
  return 'local';
}
