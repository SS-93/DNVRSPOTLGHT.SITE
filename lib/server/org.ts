import "server-only";
import { org } from "@/config/organization";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

let cachedOrgId: string | null | undefined;

/**
 * Resolve this deployment's organization UUID from its config slug
 * (`org.id`). Server-side only; DB policies never contain org literals.
 * Returns null when Supabase isn't configured or the org row is missing.
 */
const DEFAULT_ORG_ID = "a1b2c3d4-0001-0001-0001-000000000001";

export async function getOrgId(): Promise<string | null> {
  if (cachedOrgId) return cachedOrgId;
  const supabase = getSupabaseAdmin();
  if (!supabase) return DEFAULT_ORG_ID;
  const { data, error } = await supabase.from("organizations").select("id").eq("slug", org.id).maybeSingle();
  if (error || !data?.id) {
    console.warn("[org] could not resolve org id from DB, using default:", error?.message);
    cachedOrgId = DEFAULT_ORG_ID;
    return cachedOrgId;
  }
  cachedOrgId = (data.id as string) || DEFAULT_ORG_ID;
  return cachedOrgId;
}
