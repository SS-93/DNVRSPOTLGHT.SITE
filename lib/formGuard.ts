/**
 * Minimal abuse guards for the public form endpoints.
 *
 * In-memory, so limits are per server instance (Vercel may run several) —
 * a speed bump against floods and receipt-bombing, not a hard wall. The full
 * guard chain (Turnstile + DB-backed limits) ships with the awards-season
 * release; this keeps the live forms safe until then.
 */

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/** Returns true if this hit is allowed, false once `max` is exceeded in the window. */
export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) prune(now);
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

function prune(now: number) {
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}

/** Best-effort client IP from Vercel/proxy headers. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}

/** Hidden field real people never fill in. Bots that do get a fake success. */
export const HONEYPOT_FIELD = "company_website";

export function isHoneypotTripped(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const v = (body as Record<string, unknown>)[HONEYPOT_FIELD];
  return typeof v === "string" && v.trim().length > 0;
}

export const LIMITS = {
  /** Form posts per IP. Generous — venues and offices share IPs. */
  perIp: { max: 10, windowMs: 10 * 60_000 },
  /** Receipts to any one address. The team copy still sends past this. */
  receiptsPerRecipient: { max: 3, windowMs: 60 * 60_000 },
} as const;
