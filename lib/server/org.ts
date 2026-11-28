import "server-only";
import { org } from "@/config/organization";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

let cachedOrgId: string | null | undefined;

/**
 * Resolve this deployment's organization UUID from its config slug
 * (`org.id`). Server-side only; DB policies never contain org literals.
 * Returns null when Supabase isn't configured or the org row is missing.
 */
export async function getOrgId(): Promise<string | null> {
  if (cachedOrgId) return cachedOrgId;
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data, error } = await supabase.from("organizations").select("id").eq("slug", org.id).maybeSingle();
  if (error) {
    console.error("[org] could not resolve org id:", error.message);
    return null;
  }
  cachedOrgId = (data?.id as string | undefined) ?? null;
  return cachedOrgId;
}
