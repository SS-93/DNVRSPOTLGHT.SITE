import "server-only";
import { headers } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { env, isProd } from "@/lib/server/env";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

/** Helpers shared by the Backstage auth + team actions. Server only. */

export const MIN_PASSWORD = 10;

/** Password rule shown in the UI and enforced server-side. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (pw.length > 128) return "That password is too long.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "Use letters and at least one number.";
  return null;
}

/**
 * Find an auth user by email (case-insensitive). Staff lists are small, so
 * paging the admin API is fine. Returns null when not found / not configured.
 */
export async function findAuthUserByEmail(email: string): Promise<User | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const target = email.trim().toLowerCase();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      console.error("[staff] listUsers failed:", error.message);
      return null;
    }
    const hit = data.users.find((u) => u.email?.toLowerCase() === target);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

/** Staff role for a user id (service role), or null if they have none. */
export async function staffRoleOf(userId: string): Promise<string | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin.from("profiles").select("role, org_id").eq("id", userId).maybeSingle();
  return data?.role && data.org_id ? (data.role as string) : null;
}

/**
 * Absolute origin for links in emails. SITE_URL wins in production; in dev we
 * use the request host so links work on any local port.
 */
export async function siteOrigin(): Promise<string> {
  if (isProd || process.env.SITE_URL) return env.siteUrl.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : env.siteUrl.replace(/\/$/, "");
}

/** Only allow redirects back into Backstage (no open redirects). */
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/backstage(\/[\w\-/]*)?$/.test(next) ? next : "/backstage";
}

/** An invite can be used if it's not accepted, not revoked and not expired. */
export function isInviteUsable(i: { accepted_at: string | null; revoked_at: string | null; expires_at: string } | null | undefined): boolean {
  return Boolean(i && !i.accepted_at && !i.revoked_at && new Date(i.expires_at).getTime() > Date.now());
}
