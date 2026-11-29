"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { LIMITS, hitRateLimit } from "@/lib/server/rate-limit";
import { mintToken } from "@/lib/server/crypto";
import { sendEmail } from "@/lib/server/mailer";
import { staffInviteEmail } from "@/lib/server/email-templates";
import { siteOrigin } from "@/lib/server/staff";

/**
 * Owner-only team management. Every write goes through the owner's own
 * session so RLS (staff_invites_owner_*, profiles_owner_update) and the
 * profiles guard trigger (e.g. "never remove the last owner") apply.
 */

const ROLES = ["owner", "committee", "editor", "media"] as const;

export interface InviteState {
  error?: string;
  message?: string;
  /** The invite link, shown to the owner so they can share it if email fails. */
  link?: string;
}

export async function inviteStaffAction(_prev: InviteState, fd: FormData): Promise<InviteState> {
  const staff = await assertStaff("team");
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const role = String(fd.get("role") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: "Enter a valid email address." };
  if (!(ROLES as readonly string[]).includes(role)) return { error: "Choose a role." };
  if (!(await hitRateLimit(LIMITS.staffInvitePerUser, staff.userId))) return { error: "Too many invites. Try again later." };

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Not connected to the database." };

  const token = mintToken(32);
  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const { error } = await supabase.from("staff_invites").insert({
    org_id: staff.orgId,
    email,
    role,
    token_hash: tokenHash,
    invited_by: staff.userId,
  });
  if (error) {
    console.error("[team] invite insert failed:", error.message);
    return { error: "We couldn't create that invite." };
  }

  const link = `${await siteOrigin()}/backstage/invite/${token}`;
  let emailed = false;
  try {
    emailed = (await sendEmail({ to: email, ...staffInviteEmail(staff.displayName, role, link) })).sent;
  } catch (e) {
    console.error("[team] invite email failed:", e);
  }
  revalidatePath("/backstage/team");
  return {
    message: emailed ? `Invite emailed to ${email}.` : `Invite created for ${email}, but the email didn't send. Share this link with them:`,
    link,
  };
}

export async function revokeInviteAction(fd: FormData): Promise<void> {
  await assertStaff("team");
  const id = String(fd.get("id") ?? "");
  const supabase = await getSupabaseUser();
  if (!supabase || !/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await supabase.from("staff_invites").update({ revoked_at: new Date().toISOString() }).eq("id", id).is("accepted_at", null);
  if (error) console.error("[team] revoke failed:", error.message);
  revalidatePath("/backstage/team");
}

export async function removeMemberAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("team");
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || id === staff.userId) return; // can't remove yourself
  const supabase = await getSupabaseUser();
  if (!supabase) return;
  const { error } = await supabase.from("profiles").update({ role: null, org_id: null }).eq("id", id);
  if (error) console.error("[team] remove failed:", error.message);
  revalidatePath("/backstage/team");
}
