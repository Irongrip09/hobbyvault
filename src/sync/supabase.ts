import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase client. Null when env vars are missing → the app runs in
 * local-only mode.
 *
 * TODO(step 8): create the free-tier Supabase project, enable email auth,
 * add the Pages URL to the auth redirect allow-list, run the SQL schema
 * (README.md), and set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;

export function isSyncConfigured(): boolean {
  return supabase !== null;
}
