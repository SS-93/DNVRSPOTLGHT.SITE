import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { env } from "@/lib/server/env";

/**
 * Server-side staff authorization for Backstage. This is the REAL gate.
 * proxy.ts is only optimistic.
 *
 * Roles (L10):
 *   owner     everything + team management
 *   committee nominations review + vote integrity
 *   editor    content, media, sponsors
 *   media     upload + tag media only
 */

export type StaffRole = "owner" | "committee" | "editor" | "media";

export interface StaffUser {
  userId: string;
  email: string | null;
  orgId: string;
  role: StaffRole;
  displayName: string | null;
}

/** Which roles may use each Backstage area. Shared by nav + guards. */
export const BACKSTAGE_ACCESS = {
  overview: ["owner", "committee", "editor", "media"],
  nominations: ["owner", "committee"],
  season: ["owner", "committee"],
  integrity: ["owner", "committee"],
  inbox: ["owner", "editor"],
  content: ["owner", "editor"],
  media: ["owner", "editor", "media"],
  sponsors: ["owner", "editor"],
  team: ["owner"],
  audit: ["owner", "committee"],
} as const satisfies Record<string, readonly StaffRole[]>;

export type BackstageArea = keyof typeof BACKSTAGE_ACCESS;

/** Current staff member, or null. Memoised per request. */
export const getStaff = cache(async (): Promise<StaffUser | null> => {
  const supabase = await getSupabaseUser();
  if (!supabase) return null;

  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;

  // RLS: a user can always read their own profile row.
  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id, role, display_name")
    .eq("id", claims.sub)
    .maybeSingle();

  if (!profile?.org_id || !profile.role) return null; // signed in, but never invited
  return {
    userId: claims.sub,
    email: (claims.email as string | undefined) ?? null,
    orgId: profile.org_id as string,
    role: profile.role as StaffRole,
    displayName: (profile.display_name as string | null) ?? null,
  };
});

/**
 * Require a signed-in staff member with access to `area`.
 * Use at the top of every Backstage page/layout AND every Backstage Server
 * Action. Redirects (pages) — Server Actions should use `assertStaff`.
 */
export async function requireStaff(area: BackstageArea = "overview"): Promise<StaffUser> {
  const staff = await getStaff();
  if (!staff) redirect("/backstage/login");
  if (!(BACKSTAGE_ACCESS[area] as readonly StaffRole[]).includes(staff.role)) redirect("/backstage?denied=1");
  return staff;
}

/** Non-redirecting variant for Server Actions: throws on failure. */
export async function assertStaff(area: BackstageArea): Promise<StaffUser> {
  const staff = await getStaff();
  if (!staff || !(BACKSTAGE_ACCESS[area] as readonly StaffRole[]).includes(staff.role)) {
    throw new Error("Not authorized");
  }
  return staff;
}

export interface DiaOperator {
  userId: string;
  email: string;
}

/**
 * Buckets DIA platform operator check — strictly sequestered by email allowlist
 * (`env.diaAdminEmails`, default `dmstest49@gmail.com`). Completely separate
 * from org Backstage roles so client org owners/staff cannot access DIA
 * longitudinal Chorus training archives.
 */
export const getDiaOperator = cache(async (): Promise<DiaOperator | null> => {
  const supabase = await getSupabaseUser();
  if (!supabase) return null;

  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const sub = claims?.sub;
  const email = typeof claims?.email === "string" ? claims.email.trim().toLowerCase() : null;
  if (!sub || !email) return null;

  if (!env.diaAdminEmails.includes(email)) return null;
  return { userId: sub, email };
});
