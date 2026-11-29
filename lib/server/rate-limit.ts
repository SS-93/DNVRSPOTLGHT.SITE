import "server-only";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

/**
 * Fixed-window rate limiting.
 *
 * Primary store: Postgres `hit_rate_limit(p_key, p_window_seconds, p_max)` RPC
 * (migration 0007). It is atomic and shared across serverless instances.
 * Fallback: an in-memory map, used when Supabase isn't configured or the RPC
 * doesn't exist yet. It's per instance, so it's only a best effort.
 *
 * IMPORTANT (locked decision L9): IP-keyed limits must stay GENEROUS. Venues
 * and campuses share one IP behind NAT. The hard cutoff is verified identity
 * plus DB uniqueness; IP limits only blunt floods.
 */

export interface Limit {
  /** Logical bucket name, e.g. "verify-start:target". */
  name: string;
  windowSeconds: number;
  max: number;
}

export const LIMITS = {
  inquiryPerIp: { name: "inquiry:ip", windowSeconds: 600, max: 20 },
  subscribePerIp: { name: "subscribe:ip", windowSeconds: 600, max: 20 },
  verifyStartPerTarget: { name: "verify-start:target", windowSeconds: 900, max: 3 },
  verifyStartPerIp: { name: "verify-start:ip", windowSeconds: 900, max: 30 },
  verifyCheckPerTarget: { name: "verify-check:target", windowSeconds: 900, max: 10 },
  nominatePerIp: { name: "nominate:ip", windowSeconds: 3600, max: 30 },
  votePerIp: { name: "vote:ip", windowSeconds: 600, max: 120 },
  lobbyResendPerTarget: { name: "lobby-resend:target", windowSeconds: 3600, max: 3 },
  staffLoginPerIp: { name: "staff-login:ip", windowSeconds: 900, max: 30 },
  staffLoginPerEmail: { name: "staff-login:email", windowSeconds: 900, max: 10 },
  staffResetPerIp: { name: "staff-reset:ip", windowSeconds: 3600, max: 10 },
  staffResetPerEmail: { name: "staff-reset:email", windowSeconds: 3600, max: 3 },
  staffInvitePerUser: { name: "staff-invite:user", windowSeconds: 3600, max: 30 },
  ballotPerVoter: { name: "ballot:voter", windowSeconds: 600, max: 10 },
} as const satisfies Record<string, Limit>;

const memory = new Map<string, { windowStart: number; hits: number }>();
let rpcUnavailable = false;

function memoryHit(key: string, limit: Limit): boolean {
  const now = Date.now();
  const windowStart = Math.floor(now / (limit.windowSeconds * 1000)) * limit.windowSeconds * 1000;
  const entry = memory.get(key);
  if (!entry || entry.windowStart !== windowStart) {
    memory.set(key, { windowStart, hits: 1 });
    if (memory.size > 10_000) memory.clear(); // crude bound for long-lived instances
    return true;
  }
  entry.hits += 1;
  return entry.hits <= limit.max;
}

/**
 * Record one hit against `limit` for `subject` (already hashed: an ipHash,
 * a target hash, …). Returns true if the request is allowed.
 */
export async function hitRateLimit(limit: Limit, subject: string | null): Promise<boolean> {
  if (!subject) return true; // nothing to key on (e.g. no IP locally)
  const key = `${limit.name}:${subject}`;
  const supabase = getSupabaseAdmin();

  if (supabase && !rpcUnavailable) {
    const { data, error } = await supabase.rpc("hit_rate_limit", {
      p_key: key,
      p_window_seconds: limit.windowSeconds,
      p_max: limit.max,
    });
    if (!error) return data === true;
    // PGRST202 = function not found (migration not applied yet).
    if (error.code === "PGRST202" || /hit_rate_limit/.test(error.message)) {
      rpcUnavailable = true;
      console.warn("[rate-limit] hit_rate_limit RPC unavailable — using in-memory fallback.");
    } else {
      console.error("[rate-limit] RPC error, using in-memory fallback:", error.message);
    }
  }
  return memoryHit(key, limit);
}
