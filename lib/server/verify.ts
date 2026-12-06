import "server-only";
import { isProd } from "@/lib/server/env";
import { hmac, mintNumericCode, normalizeEmail, normalizePhone, safeEqualHex, maskEmail, maskPhone } from "@/lib/server/crypto";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getSmsDriver } from "@/lib/server/sms";
import { sendEmail } from "@/lib/server/mailer";
import { verificationCodeEmail } from "@/lib/server/email-templates";
import { siteOrigin } from "@/lib/server/staff";
import { addProof, type VerifyChannel, type VerifyPurpose } from "@/lib/server/verified-session";

/**
 * One-time-code verification for email (via Resend) and SMS (via the SMS
 * driver). Codes are stored only as HMACs in `verification_codes` (0008):
 * 10-minute expiry, max 5 attempts, single use. On success the channel is
 * added to the encrypted verified-session cookie.
 */

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const PROVIDER_MANAGED = "provider-managed";

const PURPOSE_LABEL: Record<VerifyPurpose, string> = {
  nominate: "confirm your nomination",
  vote: "verify your ballot",
  lobby: "access your nomination status",
  staff_reset: "reset your Backstage password",
};

const PURPOSE_PATH: Record<VerifyPurpose, string> = {
  nominate: "/awards/nominate",
  vote: "/vote",
  lobby: "/awards/status",
  staff_reset: "/backstage/reset",
};

const PURPOSE_BTN_LABEL: Record<VerifyPurpose, string> = {
  nominate: "Complete Nomination",
  vote: "Cast Your Ballot",
  lobby: "View Nomination Status",
  staff_reset: "Reset Backstage Password",
};

export type StartError = "invalid-target" | "send-failed" | "sms-not-configured" | "unavailable";
export type CheckError = "invalid-target" | "invalid-code" | "expired" | "too-many-attempts" | "unavailable";

export interface Target {
  channel: VerifyChannel;
  value: string; // normalised
  hash: string; // identity hash (HMAC)
  masked: string;
}

/** Normalise + hash a raw email/phone. Returns null if it's not plausible. */
export function resolveTarget(channel: VerifyChannel, raw: string): Target | null {
  if (channel === "email") {
    const value = normalizeEmail(raw);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 254) return null;
    return { channel, value, hash: hmac("email", value), masked: maskEmail(raw.trim()) };
  }
  const value = normalizePhone(raw);
  if (!value) return null;
  return { channel, value, hash: hmac("phone", value), masked: maskPhone(value) };
}

function codeHash(target: Target, purpose: VerifyPurpose, code: string): string {
  return hmac("code", `${target.hash}:${purpose}:${code}`);
}

// ── Code store: Postgres in real envs, memory in local dev without Supabase ──

interface CodeRow {
  id: string;
  code_hash: string;
  attempts: number;
  max_attempts: number;
  expires_at: string;
}

const devStore = new Map<string, CodeRow & { consumed: boolean }>();
const devKey = (t: Target, p: VerifyPurpose) => `${t.channel}:${t.hash}:${p}`;

async function storeCode(t: Target, purpose: VerifyPurpose, hash: string, ipHash: string | null): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const expires = new Date(Date.now() + CODE_TTL_MS).toISOString();
  if (!supabase) {
    if (isProd) return false;
    devStore.set(devKey(t, purpose), { id: crypto.randomUUID(), code_hash: hash, attempts: 0, max_attempts: MAX_ATTEMPTS, expires_at: expires, consumed: false });
    return true;
  }
  const orgId = await getOrgId();
  if (!orgId) return false;
  const { error } = await supabase.from("verification_codes").insert({
    org_id: orgId,
    channel: t.channel,
    target_hash: t.hash,
    purpose,
    code_hash: hash,
    expires_at: expires,
    max_attempts: MAX_ATTEMPTS,
    ip_hash: ipHash,
  });
  if (error) console.error("[verify] store failed:", error.message);
  return !error;
}

async function latestCode(t: Target, purpose: VerifyPurpose): Promise<CodeRow | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const row = devStore.get(devKey(t, purpose));
    return row && !row.consumed ? row : null;
  }
  const { data } = await supabase
    .from("verification_codes")
    .select("id, code_hash, attempts, max_attempts, expires_at")
    .eq("target_hash", t.hash)
    .eq("purpose", purpose)
    .eq("channel", t.channel)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as CodeRow | null) ?? null;
}

/** Optimistic-concurrency attempt bump: fails if another request raced us. */
async function bumpAttempts(t: Target, purpose: VerifyPurpose, row: CodeRow): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const r = devStore.get(devKey(t, purpose));
    if (!r || r.attempts !== row.attempts) return false;
    r.attempts += 1;
    return true;
  }
  const { data } = await supabase
    .from("verification_codes")
    .update({ attempts: row.attempts + 1 })
    .eq("id", row.id)
    .eq("attempts", row.attempts)
    .select("id");
  return (data?.length ?? 0) === 1;
}

async function consume(t: Target, purpose: VerifyPurpose, row: CodeRow): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const r = devStore.get(devKey(t, purpose));
    if (r) r.consumed = true;
    return;
  }
  await supabase.from("verification_codes").update({ consumed_at: new Date().toISOString() }).eq("id", row.id);
}

// ── Public API ───────────────────────────────────────────────

export async function startVerification(
  target: Target,
  purpose: VerifyPurpose,
  ipHash: string | null,
): Promise<{ ok: true; masked: string; devCode?: string } | { ok: false; error: StartError }> {
  if (target.channel === "sms") {
    const driver = getSmsDriver();
    if (driver.managesCodes) {
      const sent = await driver.send(target.value);
      if (!sent.ok) return { ok: false, error: sent.error === "sms-not-configured" ? "sms-not-configured" : "send-failed" };
      // Record the attempt for audit/rate analysis; the provider holds the code.
      await storeCode(target, purpose, PROVIDER_MANAGED, ipHash);
      return { ok: true, masked: target.masked };
    }
    const code = mintNumericCode();
    if (!(await storeCode(target, purpose, codeHash(target, purpose, code), ipHash))) return { ok: false, error: "unavailable" };
    const sent = await driver.send(target.value, code);
    if (!sent.ok) return { ok: false, error: sent.error === "sms-not-configured" ? "sms-not-configured" : "send-failed" };
    return { ok: true, masked: target.masked, ...(isProd ? {} : { devCode: code }) };
  }

  const code = mintNumericCode();
  if (!(await storeCode(target, purpose, codeHash(target, purpose, code), ipHash))) return { ok: false, error: "unavailable" };
  try {
    const origin = await siteOrigin();
    let actionUrl = `${origin}${PURPOSE_PATH[purpose] || ""}`;
    if (purpose === "staff_reset") {
      actionUrl = `${origin}/backstage/reset?email=${encodeURIComponent(target.value)}&code=${encodeURIComponent(code)}&step=code`;
    }
    const btnLabel = PURPOSE_BTN_LABEL[purpose];
    const mail = verificationCodeEmail(code, PURPOSE_LABEL[purpose], actionUrl, btnLabel);
    const { sent } = await sendEmail({ to: target.value, ...mail });
    if (!sent && !isProd) console.info(`\n[verify:email:dev] code for ${target.masked} → ${code}\n`);
    if (!sent && isProd) return { ok: false, error: "send-failed" };
  } catch (e) {
    console.error("[verify] email send failed:", e);
    return { ok: false, error: "send-failed" };
  }
  return { ok: true, masked: target.masked, ...(isProd ? {} : { devCode: code }) };
}

export async function checkVerification(
  target: Target,
  purpose: VerifyPurpose,
  code: string,
): Promise<{ ok: true } | { ok: false; error: CheckError }> {
  if (!/^\d{4,10}$/.test(code)) return { ok: false, error: "invalid-code" };

  const row = await latestCode(target, purpose);
  if (!row) return { ok: false, error: "expired" };
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, error: "expired" };
  if (row.attempts >= row.max_attempts) return { ok: false, error: "too-many-attempts" };
  if (!(await bumpAttempts(target, purpose, row))) return { ok: false, error: "invalid-code" };

  let valid: boolean;
  if (row.code_hash === PROVIDER_MANAGED) {
    const driver = getSmsDriver();
    valid = Boolean(driver.check && (await driver.check(target.value, code)).ok);
  } else {
    valid = safeEqualHex(row.code_hash, codeHash(target, purpose, code));
  }
  if (!valid) return { ok: false, error: "invalid-code" };

  await consume(target, purpose, row);
  await addProof(target.channel, { value: target.value, hash: target.hash, purpose });
  return { ok: true };
}
