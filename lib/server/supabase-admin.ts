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
  const key = env.supabaseServiceRoleKey || env.supabasePublishableKey;
  // TEMP DIAGNOSTIC — remove after the "Submission service unavailable" bug is found.
  console.error(
    "[supabase-admin] init: url=" + (env.supabaseUrl ? env.supabaseUrl : "MISSING") +
    " serviceKeyLen=" + (env.supabaseServiceRoleKey?.length ?? 0) +
    " publishableKeyLen=" + (env.supabasePublishableKey?.length ?? 0),
  );
  cached =
    env.supabaseUrl && key
      ? createClient(env.supabaseUrl, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  return cached;
}
