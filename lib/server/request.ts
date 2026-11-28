import "server-only";
import { headers } from "next/headers";
import { hmac } from "@/lib/server/crypto";
import { env } from "@/lib/server/env";

export interface RequestFingerprint {
  /** Raw IP is never returned to callers that persist — use ipHash. */
  ip: string | null;
  ipHash: string | null;
  /** /24 (IPv4) or /48 (IPv6) network hash — spots many votes from one subnet. */
  subnetHash: string | null;
  uaHash: string | null;
  origin: string | null;
}

function clientIp(h: Headers): string | null {
  // On Vercel, x-forwarded-for is set by the platform; first entry = client.
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim() || null;
  return h.get("x-real-ip");
}

function subnetOf(ip: string): string {
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::/48";
  const parts = ip.split(".");
  return parts.length === 4 ? `${parts.slice(0, 3).join(".")}.0/24` : ip;
}

/** Read the current request's network signals (for server actions & routes). */
export async function getFingerprint(): Promise<RequestFingerprint> {
  const h = await headers();
  const ip = clientIp(h);
  const ua = h.get("user-agent");
  return {
    ip,
    ipHash: ip ? hmac("ip", ip) : null,
    subnetHash: ip ? hmac("ip", subnetOf(ip)) : null,
    uaHash: ua ? hmac("ua", ua) : null,
    origin: h.get("origin"),
  };
}

/**
 * Same-origin check for state-changing requests. Server Actions already get
 * Next's built-in origin check; this covers Route Handlers (`app/api/**`).
 */
export function isAllowedOrigin(origin: string | null, host: string | null): boolean {
  if (!origin) return false;
  try {
    const o = new URL(origin);
    if (host && o.host === host) return true;
    return o.origin === new URL(env.siteUrl).origin;
  } catch {
    return false;
  }
}
