import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/server/env";

let cached: SupabaseClient | null | undefined;

/**
 * Service-role Supabase client — bypasses RLS. SERVER ONLY.
 *
 * Use it exclusively for:
 *  - public reads that are filtered to published rows in code, and
 *  - privileged RPCs (submit_nomination, cast_ballot, …) invoked AFTER the
 *    caller has been verified server-side.
 * Staff (Backstage) reads/writes must use `getSupabaseUser()` so RLS applies.
 *
 * Returns null when not configured so callers can degrade in local dev.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  cached =
    env.supabaseUrl && env.supabaseServiceRoleKey
      ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  return cached;
}
