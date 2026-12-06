import "server-only";
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { hashSecret } from "@/lib/server/env";

/**
 * Hashing + token primitives. Everything identifying (IPs, emails, phones,
 * one-time codes, status-link tokens) is stored ONLY as a keyed HMAC, never in
 * plain form, so a database leak can't be reversed with a rainbow table.
 *
 * Each value is domain-separated by a `purpose` prefix so the same input hashed
 * for two purposes (e.g. an email as identity vs. as a code target) never
 * produces the same digest.
 */

export type HashPurpose = "ip" | "ua" | "email" | "phone" | "code" | "status-token" | "device" | "user";

export function hmac(purpose: HashPurpose, value: string): string {
  return createHmac("sha256", hashSecret()).update(`${purpose}:${value}`).digest("hex");
}

/** Constant-time comparison of two hex digests. */
export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

/** High-entropy URL-safe token (default 32 bytes = 256 bits). */
export function mintToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Uniformly random numeric one-time code, zero-padded. */
export function mintNumericCode(digits = 6): string {
  return randomInt(0, 10 ** digits).toString().padStart(digits, "0");
}

// ── Normalisation ────────────────────────────────────────────

const DOT_INSENSITIVE_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * Canonical form of an email for duplicate detection: lower-cased, `+tag`
 * stripped, and dots removed for providers that ignore them. The ORIGINAL
 * address is still what we send mail to; this is only the identity key.
 */
export function normalizeEmail(raw: string): string {
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf("@");
  if (at < 1) return email;
  let local = email.slice(0, at);
  let domain = email.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  const plus = local.indexOf("+");
  if (plus >= 0) local = local.slice(0, plus);
  if (DOT_INSENSITIVE_DOMAINS.has(domain)) local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}

/**
 * Best-effort E.164 normalisation. Defaults to US (+1) for 10-digit input,
 * since the audience is Denver. Returns null for anything implausible.
 */
export function normalizePhone(raw: string, defaultCountry = "1"): string | null {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }
  if (digits.length === 10) return `+${defaultCountry}${digits}`;
  if (digits.length === 11 && digits.startsWith(defaultCountry)) return `+${digits}`;
  return null;
}

/** Mask for display in UIs/logs: j***@gmail.com, +1 ••• ••• 4821 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

export function maskPhone(e164: string): string {
  return `${e164.slice(0, 2)} ••• ••• ${e164.slice(-4)}`;
}
