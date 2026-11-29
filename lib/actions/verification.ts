"use server";

import { guardSubmission } from "@/lib/server/guard";
import { LIMITS, hitRateLimit } from "@/lib/server/rate-limit";
import { resolveTarget, startVerification, checkVerification } from "@/lib/server/verify";
import { getVerifiedSession, clearVerifiedSession } from "@/lib/server/verified-session";
import {
  startVerificationSchema,
  confirmVerificationSchema,
  type StartVerificationInput,
  type ConfirmVerificationInput,
} from "@/lib/schemas/verification";

/**
 * Verification Server Actions. Shared by the Nominate flow, the Ballot and
 * the Lobby (L5: one verification process for every user type).
 *
 * Contract for the Frontend:
 *   startVerificationAction({ channel, purpose, target, turnstileToken, company_website })
 *     → { ok: true, masked } | { ok: false, error }
 *   confirmVerificationAction({ channel, purpose, target, code })
 *     → { ok: true, verified: { email: boolean, sms: boolean } } | { ok: false, error }
 *   getVerificationStatusAction(purpose)
 *     → { email: string | null, sms: string | null }  (masked values or null)
 */

export type ActionError = { ok: false; error: string };

const START_MESSAGES: Record<string, string> = {
  "invalid-target": "Enter a valid email address or mobile number.",
  "send-failed": "We couldn't send your code. Check the address/number and try again.",
  "sms-not-configured": "Text-message verification isn't available right now. Please try again later.",
  unavailable: "Verification is temporarily unavailable. Please try again shortly.",
};

const CHECK_MESSAGES: Record<string, string> = {
  "invalid-target": "Enter a valid email address or mobile number.",
  "invalid-code": "That code isn't right. Check it and try again.",
  expired: "That code has expired. Request a new one.",
  "too-many-attempts": "Too many attempts. Request a new code.",
  unavailable: "Verification is temporarily unavailable. Please try again shortly.",
};

export async function startVerificationAction(
  input: StartVerificationInput,
): Promise<{ ok: true; masked: string; devCode?: string } | ActionError> {
  const parsed = startVerificationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." };
  const { channel, purpose, target: raw, turnstileToken, company_website } = parsed.data;

  const target = resolveTarget(channel, raw);
  if (!target) return { ok: false, error: START_MESSAGES["invalid-target"]! };

  const guard = await guardSubmission({
    action: "verify-start",
    turnstileToken,
    honeypot: company_website,
    ipLimits: [LIMITS.verifyStartPerIp],
    subjectLimits: [{ limit: LIMITS.verifyStartPerTarget, subject: target.hash }],
  });
  if (!guard.ok) {
    // Honeypot: pretend success so bots learn nothing.
    return guard.silent ? { ok: true, masked: target.masked } : { ok: false, error: guard.message };
  }

  const res = await startVerification(target, purpose, guard.fp.ipHash);
  return res.ok ? res : { ok: false, error: START_MESSAGES[res.error] ?? START_MESSAGES.unavailable! };
}

export async function confirmVerificationAction(
  input: ConfirmVerificationInput,
): Promise<{ ok: true; verified: { email: boolean; sms: boolean } } | ActionError> {
  const parsed = confirmVerificationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." };
  const { channel, purpose, target: raw, code } = parsed.data;

  const target = resolveTarget(channel, raw);
  if (!target) return { ok: false, error: CHECK_MESSAGES["invalid-target"]! };

  if (!(await hitRateLimit(LIMITS.verifyCheckPerTarget, target.hash))) {
    return { ok: false, error: CHECK_MESSAGES["too-many-attempts"]! };
  }

  const res = await checkVerification(target, purpose, code);
  if (!res.ok) return { ok: false, error: CHECK_MESSAGES[res.error] ?? CHECK_MESSAGES.unavailable! };

  const session = await getVerifiedSession();
  return {
    ok: true,
    verified: {
      email: session?.email?.purpose === purpose,
      sms: session?.sms?.purpose === purpose,
    },
  };
}

/** Lets a page show "✓ email verified / ✓ phone verified" after reloads. */
export async function getVerificationStatusAction(
  purpose: "nominate" | "vote" | "lobby",
): Promise<{ email: string | null; sms: string | null }> {
  const s = await getVerifiedSession();
  const mask = (v?: string) => (v ? `${v.slice(0, 2)}•••${v.slice(-4)}` : null);
  return {
    email: s?.email?.purpose === purpose ? mask(s.email.value) : null,
    sms: s?.sms?.purpose === purpose ? mask(s.sms.value) : null,
  };
}

export async function resetVerificationAction(): Promise<void> {
  await clearVerifiedSession();
}
