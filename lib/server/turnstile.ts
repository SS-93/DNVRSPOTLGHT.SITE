import "server-only";
import { env, has, isProd } from "@/lib/server/env";

export type TurnstileAction = "inquiry" | "subscribe" | "verify-start" | "nominate" | "vote" | "lobby";

export interface TurnstileResult {
  ok: boolean;
  /** Why it failed (Cloudflare error codes or a local reason). */
  reason?: string;
}

/**
 * Verify a Cloudflare Turnstile token server-side (client checks are bypassable).
 *
 * - Tokens are single-use and expire after 300s.
 * - `action` must match the widget's `data-action`, so a token minted on a
 *   low-value form can't be replayed against the ballot.
 * - Not configured: allowed in dev (with a warning), FAILS CLOSED in production.
 */
export async function verifyTurnstile(
  token: string | null | undefined,
  action: TurnstileAction,
  remoteIp?: string | null,
): Promise<TurnstileResult> {
  if (!has.turnstile()) {
    if (isProd) return { ok: false, reason: "turnstile-not-configured" };
    console.warn(`[turnstile] not configured — allowing "${action}" in dev.`);
    return { ok: true, reason: "dev-bypass" };
  }
  if (!token || typeof token !== "string" || token.length > 2048) {
    return { ok: false, reason: "missing-token" };
  }

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: env.turnstileSecret,
        response: token,
        ...(remoteIp ? { remoteip: remoteIp } : {}),
      }),
      cache: "no-store",
    });
    const data = (await res.json()) as {
      success: boolean;
      action?: string;
      "error-codes"?: string[];
    };
    if (!data.success) return { ok: false, reason: (data["error-codes"] ?? []).join(",") || "failed" };
    if (data.action && data.action !== action) return { ok: false, reason: "action-mismatch" };
    return { ok: true };
  } catch (e) {
    console.error("[turnstile] verification request failed:", e);
    return { ok: false, reason: "network" };
  }
}
