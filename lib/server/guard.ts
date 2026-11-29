import "server-only";
import { getFingerprint, isAllowedOrigin, type RequestFingerprint } from "@/lib/server/request";
import { hitRateLimit, type Limit } from "@/lib/server/rate-limit";
import { verifyTurnstile, type TurnstileAction } from "@/lib/server/turnstile";

/**
 * The single front door for every public, state-changing submission.
 *
 * Order matters — cheapest checks first, network calls last:
 *   1. honeypot  2. origin (route handlers only)  3. rate limits  4. Turnstile
 *
 * Bots that trip the honeypot get a fake success (`silent: true`) so they
 * learn nothing. Real users never see the hidden field.
 */

/** Name of the hidden input every public form must render (and leave empty). */
export const HONEYPOT_FIELD = "company_website";

export type GuardFailure = "bot" | "origin" | "rate-limited" | "challenge";

export type GuardResult =
  | { ok: true; fp: RequestFingerprint }
  | { ok: false; reason: GuardFailure; status: number; message: string; silent?: boolean };

export interface GuardOptions {
  action: TurnstileAction;
  turnstileToken?: string | null;
  honeypot?: unknown;
  /** Rate limits keyed on the IP hash. */
  ipLimits?: Limit[];
  /** Extra limits keyed on an arbitrary hashed subject (e.g. target email hash). */
  subjectLimits?: { limit: Limit; subject: string | null }[];
  /** Route Handlers must pass the Host header to enforce same-origin. */
  checkOriginForHost?: string | null;
}

export async function guardSubmission(opts: GuardOptions): Promise<GuardResult> {
  const fp = await getFingerprint();

  if (typeof opts.honeypot === "string" && opts.honeypot.trim() !== "") {
    return { ok: false, reason: "bot", status: 200, message: "ok", silent: true };
  }

  if (opts.checkOriginForHost !== undefined && !isAllowedOrigin(fp.origin, opts.checkOriginForHost)) {
    return { ok: false, reason: "origin", status: 403, message: "Request origin not allowed." };
  }

  for (const limit of opts.ipLimits ?? []) {
    if (!(await hitRateLimit(limit, fp.ipHash))) {
      return { ok: false, reason: "rate-limited", status: 429, message: "Too many requests. Please wait a few minutes and try again." };
    }
  }
  for (const { limit, subject } of opts.subjectLimits ?? []) {
    if (!(await hitRateLimit(limit, subject))) {
      return { ok: false, reason: "rate-limited", status: 429, message: "Too many attempts. Please wait a few minutes and try again." };
    }
  }

  const ts = await verifyTurnstile(opts.turnstileToken, opts.action, fp.ip);
  if (!ts.ok) {
    return { ok: false, reason: "challenge", status: 400, message: "Security check failed. Please refresh and try again." };
  }

  return { ok: true, fp };
}
