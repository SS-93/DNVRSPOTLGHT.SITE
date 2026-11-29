import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/server/env";

/**
 * Per-request Supabase client bound to the signed-in staff member's session
 * cookie, so Row Level Security applies to every query. Use in Server
 * Components, Server Actions and Route Handlers under /backstage.
 *
 * Returns null when Supabase isn't configured (local dev).
 */
export async function getSupabaseUser(): Promise<SupabaseClient | null> {
  if (!env.supabaseUrl || !env.supabasePublishableKey) return null;
  const cookieStore = await cookies();

  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Safe to ignore: proxy.ts refreshes the session on /backstage requests.
        }
      },
    },
  });
}
