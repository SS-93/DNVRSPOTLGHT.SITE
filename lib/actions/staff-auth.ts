"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getFingerprint } from "@/lib/server/request";
import { LIMITS, hitRateLimit } from "@/lib/server/rate-limit";
import { hmac, normalizeEmail } from "@/lib/server/crypto";
import { resolveTarget, startVerification, checkVerification } from "@/lib/server/verify";
import { clearVerifiedSession } from "@/lib/server/verified-session";
import { findAuthUserByEmail, isInviteUsable, passwordProblem, safeNext, staffRoleOf } from "@/lib/server/staff";
import { org } from "@/config/organization";
import { sendEmail, teamInboxAddress } from "@/lib/server/mailer";
import { newStaffSignupNotificationEmail } from "@/lib/server/email-templates";
import { siteOrigin } from "@/lib/server/staff";

function isTrustedOwnerEmail(rawEmail: string): boolean {
  const norm = rawEmail.trim().toLowerCase();
  if (norm === "dnvrspotlight@gmail.com" || norm === "dmstest49@gmail.com") return true;
  if (norm.endsWith("@denverspotlight.org")) return true;
  if (org.teamInbox && norm === org.teamInbox.toLowerCase()) return true;
  if (org.contactEmail && norm === org.contactEmail.toLowerCase()) return true;
  const envAdmins = process.env.ADMIN_EMAILS || process.env.OWNER_EMAILS;
  if (envAdmins) {
    const list = envAdmins.split(",").map((s) => s.trim().toLowerCase());
    if (list.includes(norm)) return true;
  }
  return false;
}

/**
 * Backstage (staff) authentication: email + password via Supabase Auth.
 *
 *  signInAction          email + password → session cookie → /backstage
 *  signOutAction         clears the session
 *  startStaffResetAction email → 6-digit code by email (only if it's a staff account;
 *                        the response is identical either way, so it can't be used
 *                        to discover who has an account)
 *  confirmStaffResetAction code + new password → password updated → back to login
 *  acceptInviteAction    invite link → set password (or sign in) → accept_staff_invite()
 *
 * All forms use React's useActionState, so each action takes (prevState, formData).
 */

export interface AuthFormState {
  error?: string;
  message?: string;
  step?: "email" | "code";
  email?: string;
}

const GENERIC_LOGIN_ERROR = "Email or password is incorrect.";
const UNCONFIGURED = "Backstage isn't connected to the database yet.";

function str(fd: FormData, key: string, max = 256): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

async function audit(action: string, userId: string | null, ipHash: string | null, after?: Record<string, unknown>) {
  const admin = getSupabaseAdmin();
  const orgId = await getOrgId();
  if (!admin || !orgId) return;
  const { error } = await admin.rpc("write_audit", {
    p_org: orgId,
    p_actor_type: "staff",
    p_actor_id: userId,
    p_action: action,
    p_entity: "profiles",
    p_entity_id: userId,
    p_before: null,
    p_after: after ?? null,
    p_ip_hash: ipHash,
  });
  if (error) console.error(`[staff-auth] audit ${action} failed:`, error.message);
}

// ── Sign in / out ────────────────────────────────────────────

export async function signInAction(_prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  const email = str(fd, "email").toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string).slice(0, 128) : "";
  if (!email || !password) return { error: "Enter your email and password.", email };

  const fp = await getFingerprint();
  const emailKey = hmac("email", normalizeEmail(email));
  if (!(await hitRateLimit(LIMITS.staffLoginPerIp, fp.ipHash)) || !(await hitRateLimit(LIMITS.staffLoginPerEmail, emailKey))) {
    return { error: "Too many sign-in attempts. Wait a few minutes and try again.", email };
  }

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: UNCONFIGURED, email };

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error && error.status !== 400) console.error("[staff-auth] sign-in error:", error.status, error.message);
    return { error: GENERIC_LOGIN_ERROR, email };
  }

  if (!(await staffRoleOf(data.user.id))) {
    await supabase.auth.signOut();
    return { error: "This account doesn't have Backstage access. Ask an owner for an invite.", email };
  }

  await audit("staff.login", data.user.id, fp.ipHash);
  redirect(safeNext(fd.get("next")));
}

export async function signOutAction(): Promise<void> {
  const supabase = await getSupabaseUser();
  if (supabase) await supabase.auth.signOut();
  redirect("/backstage/login");
}

// ── Password reset with an emailed code ──────────────────────

export async function startStaffResetAction(_prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  const email = str(fd, "email").toLowerCase();
  const target = resolveTarget("email", email);
  if (!target) return { step: "email", error: "Enter a valid email address.", email };

  const fp = await getFingerprint();
  if (!(await hitRateLimit(LIMITS.staffResetPerIp, fp.ipHash)) || !(await hitRateLimit(LIMITS.staffResetPerEmail, target.hash))) {
    return { step: "email", error: "Too many reset requests. Wait a while and try again.", email };
  }

  const user = await findAuthUserByEmail(email);
  if (user && (await staffRoleOf(user.id))) {
    const res = await startVerification(target, "staff_reset", fp.ipHash);
    if (!res.ok) console.error("[staff-auth] reset code send failed:", res.error);
  }
  // Same answer whether or not the account exists.
  return {
    step: "code",
    email,
    message: "If that email has a Backstage account, we sent it a 6-digit code. It expires in 10 minutes.",
  };
}

export async function confirmStaffResetAction(_prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  const email = str(fd, "email").toLowerCase();
  const code = str(fd, "code", 12);
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const confirm = typeof fd.get("confirm") === "string" ? (fd.get("confirm") as string) : "";
  const back = { step: "code" as const, email };

  const target = resolveTarget("email", email);
  if (!target) return { step: "email", error: "Enter a valid email address." };
  const problem = passwordProblem(password);
  if (problem) return { ...back, error: problem };
  if (password !== confirm) return { ...back, error: "The passwords don't match." };

  if (!(await hitRateLimit(LIMITS.verifyCheckPerTarget, target.hash))) {
    return { ...back, error: "Too many attempts. Request a new code." };
  }
  const res = await checkVerification(target, "staff_reset", code);
  if (!res.ok) {
    const msg =
      res.error === "expired" ? "That code has expired. Request a new one."
      : res.error === "too-many-attempts" ? "Too many attempts. Request a new code."
      : "That code isn't right. Check it and try again.";
    return { ...back, error: msg };
  }
  await clearVerifiedSession();

  const admin = getSupabaseAdmin();
  const user = await findAuthUserByEmail(email);
  if (!admin || !user || !(await staffRoleOf(user.id))) return { ...back, error: "That code isn't right. Check it and try again." };

  const { error } = await admin.auth.admin.updateUserById(user.id, { password });
  if (error) {
    console.error("[staff-auth] password update failed:", error.message);
    return { ...back, error: error.message.includes("weak") ? "Choose a stronger password." : "We couldn't update your password. Try again." };
  }
  const fp = await getFingerprint();
  await audit("staff.password_reset", user.id, fp.ipHash);
  redirect("/backstage/login?reset=1");
}

// ── Accept an invite ─────────────────────────────────────────

export interface InviteFormState {
  error?: string;
}

export async function acceptInviteAction(_prev: InviteFormState, fd: FormData): Promise<InviteFormState> {
  const token = str(fd, "token", 200);
  const name = str(fd, "name", 80);
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const confirm = typeof fd.get("confirm") === "string" ? (fd.get("confirm") as string) : "";

  const admin = getSupabaseAdmin();
  const supabase = await getSupabaseUser();
  if (!admin || !supabase) return { error: UNCONFIGURED };

  const fp = await getFingerprint();
  if (!(await hitRateLimit(LIMITS.staffLoginPerIp, fp.ipHash))) return { error: "Too many attempts. Wait a few minutes." };

  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const { data: invite } = await admin
    .from("staff_invites")
    .select("email, role, expires_at, accepted_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (!invite || !isInviteUsable(invite)) {
    return { error: "This invite link is invalid or has expired. Ask an owner for a new one." };
  }

  const existing = await findAuthUserByEmail(invite.email);
  if (existing) {
    // Already has an account: they confirm with their existing password.
    const { error } = await supabase.auth.signInWithPassword({ email: invite.email, password });
    if (error) return { error: "You already have an account. Enter your existing password, or reset it from the sign-in page." };
  } else {
    if (!name) return { error: "Enter your name." };
    const problem = passwordProblem(password);
    if (problem) return { error: problem };
    if (password !== confirm) return { error: "The passwords don't match." };
    const { error: createErr } = await admin.auth.admin.createUser({
      email: invite.email,
      password,
      email_confirm: true, // the invite link itself proves the email
      user_metadata: { display_name: name },
    });
    if (createErr) {
      console.error("[staff-auth] createUser failed:", createErr.message);
      return { error: "We couldn't create your account. Try again." };
    }
    const { error } = await supabase.auth.signInWithPassword({ email: invite.email, password });
    if (error) return { error: "Account created, but sign-in failed. Try signing in." };
  }

  const { data: accepted, error: acceptErr } = await supabase.rpc("accept_staff_invite", { token });
  if (acceptErr) {
    await supabase.auth.signOut();
    const msg =
      acceptErr.message === "already_in_other_org"
        ? "This account already belongs to another organization."
        : "This invite link is invalid or has expired. Ask an owner for a new one.";
    return { error: msg };
  }
  const { data: claims } = await supabase.auth.getClaims();
  const uid = (claims?.claims?.sub as string | undefined) ?? null;
  if (uid && name) await supabase.from("profiles").update({ display_name: name }).eq("id", uid);
  await audit("staff.invite_accepted", uid, fp.ipHash, { role: (accepted as { role?: string } | null)?.role ?? invite.role });
  redirect("/backstage");
}

// ── Self-service sign up ─────────────────────────────────────

export async function signUpAction(_prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  const name = str(fd, "name", 80);
  const email = str(fd, "email").toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const confirm = typeof fd.get("confirm") === "string" ? (fd.get("confirm") as string) : "";

  if (!name) return { error: "Enter your full name.", email };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", email };
  const problem = passwordProblem(password);
  if (problem) return { error: problem, email };
  if (password !== confirm) return { error: "The passwords do not match.", email };

  const fp = await getFingerprint();
  const emailKey = hmac("email", normalizeEmail(email));
  if (!(await hitRateLimit(LIMITS.staffLoginPerIp, fp.ipHash)) || !(await hitRateLimit(LIMITS.staffLoginPerEmail, emailKey))) {
    return { error: "Too many sign-up attempts. Please wait a few minutes.", email };
  }

  const admin = getSupabaseAdmin();
  const supabase = await getSupabaseUser();
  if (!admin || !supabase) return { error: UNCONFIGURED, email };

  const existing = await findAuthUserByEmail(email);
  if (existing) {
    return { error: "An account with this email already exists. Try signing in or resetting your password.", email };
  }

  const { data: newUser, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (createErr || !newUser.user) {
    console.error("[staff-auth] sign-up create user failed:", createErr?.message);
    return { error: "Failed to create account. Please try again.", email };
  }

  await admin.from("profiles").update({ display_name: name }).eq("id", newUser.user.id);

  const { data: invite } = await admin
    .from("staff_invites")
    .select("id, org_id, role, expires_at, accepted_at, revoked_at")
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (invite && isInviteUsable(invite)) {
    await admin.from("profiles").update({ org_id: invite.org_id, role: invite.role }).eq("id", newUser.user.id);
    await admin.from("staff_invites").update({ accepted_at: new Date().toISOString(), accepted_by: newUser.user.id }).eq("id", invite.id);
    await audit("staff.signup_with_invite", newUser.user.id, fp.ipHash, { role: invite.role });

    const { error: signErr } = await supabase.auth.signInWithPassword({ email, password });
    if (!signErr) {
      redirect("/backstage");
    }
  }

  const defaultOrgId = (await getOrgId()) || "a1b2c3d4-0001-0001-0001-000000000001";

  // Auto-grant owner for trusted team addresses (dnvrspotlight@gmail.com, dmstest49@gmail.com, @denverspotlight.org)
  if (isTrustedOwnerEmail(email)) {
    await admin.from("profiles").update({ org_id: defaultOrgId, role: "owner" }).eq("id", newUser.user.id);
    await audit("staff.signup_auto_owner", newUser.user.id, fp.ipHash, { role: "owner" });

    const { error: signErr } = await supabase.auth.signInWithPassword({ email, password });
    if (!signErr) {
      redirect("/backstage");
    }
  }

  // For uninvited sign-ups: notify the organization owners via Resend
  try {
    const origin = await siteOrigin();
    const reviewUrl = `${origin}/backstage/team`;
    const mail = newStaffSignupNotificationEmail(name, email, reviewUrl);
    await sendEmail({
      to: teamInboxAddress(),
      ...mail,
      replyTo: email,
    });
  } catch (notifyErr) {
    console.error("[staff-auth] new signup notification error:", notifyErr);
  }

  await audit("staff.signup_unassigned", newUser.user.id, fp.ipHash);

  return {
    step: "email",
    email,
    message: "Your account was created! A notification has been sent to the team. An organization owner will assign your role shortly — you will be able to sign in as soon as your access is approved.",
  };
}

// ── In-app change password ───────────────────────────────────

export interface ChangePasswordState {
  error?: string;
  message?: string;
}

export async function changePasswordAction(
  _prev: ChangePasswordState,
  fd: FormData
): Promise<ChangePasswordState> {
  const currentPassword = typeof fd.get("current_password") === "string" ? (fd.get("current_password") as string) : "";
  const newPassword = typeof fd.get("new_password") === "string" ? (fd.get("new_password") as string) : "";
  const confirmPassword = typeof fd.get("confirm_password") === "string" ? (fd.get("confirm_password") as string) : "";

  if (!currentPassword) return { error: "Enter your current password." };
  const problem = passwordProblem(newPassword);
  if (problem) return { error: problem };
  if (newPassword !== confirmPassword) return { error: "New passwords do not match." };
  if (currentPassword === newPassword) return { error: "New password must be different from your current password." };

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: UNCONFIGURED };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return { error: "You must be signed in to change your password." };

  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verifyErr) {
    return { error: "Your current password is incorrect." };
  }

  const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
  if (updateErr) {
    console.error("[staff-auth] change password failed:", updateErr.message);
    return { error: "Failed to update password. Please try again." };
  }

  const fp = await getFingerprint();
  await audit("staff.password_changed", user.id, fp.ipHash);

  return { message: "Your password has been successfully updated!" };
}

