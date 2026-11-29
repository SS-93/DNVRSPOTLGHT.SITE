import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { hashSecret, isProd } from "@/lib/server/env";

/**
 * "Verified session": proof that the current browser just confirmed an email
 * and/or phone via one-time code. It is what ties a later nomination or ballot
 * submission to a verified identity without public accounts or passwords (L5).
 *
 * Stored as an AES-256-GCM encrypted, httpOnly cookie. It contains the user's
 * own email/phone, so it's encrypted rather than just signed, and it expires
 * after 30 minutes. Each channel records which purpose it was verified for, so
 * a code entered for "lobby" can't be reused to vote.
 */

export type VerifyPurpose = "nominate" | "vote" | "lobby" | "staff_reset";
export type VerifyChannel = "email" | "sms";

interface ChannelProof {
  value: string; // normalised email or E.164 phone
  hash: string; // HMAC identity hash
  purpose: VerifyPurpose;
  at: number; // epoch ms
}

export interface VerifiedSession {
  email?: ChannelProof;
  sms?: ChannelProof;
  exp: number;
}

const COOKIE = "ds_verified";
const TTL_MS = 30 * 60 * 1000;

function key(): Buffer {
  return createHash("sha256").update(`verified-session:${hashSecret()}`).digest();
}

function seal(data: VerifiedSession): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url");
}

function unseal(token: string): VerifiedSession | null {
  try {
    const raw = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    const data = JSON.parse(json) as VerifiedSession;
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export async function getVerifiedSession(): Promise<VerifiedSession | null> {
  const c = (await cookies()).get(COOKIE)?.value;
  return c ? unseal(c) : null;
}

/** Proof for a channel, only if it was verified for `purpose`. */
export async function getProof(channel: VerifyChannel, purpose: VerifyPurpose): Promise<ChannelProof | null> {
  const s = await getVerifiedSession();
  const p = s?.[channel];
  return p && p.purpose === purpose ? p : null;
}

/** Add/replace a verified channel. Server Actions / Route Handlers only. */
export async function addProof(channel: VerifyChannel, proof: Omit<ChannelProof, "at">): Promise<void> {
  const store = await cookies();
  const current = (await getVerifiedSession()) ?? { exp: 0 };
  const next: VerifiedSession = { ...current, [channel]: { ...proof, at: Date.now() }, exp: Date.now() + TTL_MS };
  store.set(COOKIE, seal(next), {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: TTL_MS / 1000,
  });
}

export async function clearVerifiedSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
