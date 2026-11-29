import "server-only";
import { env, has, isProd } from "@/lib/server/env";
import { maskPhone } from "@/lib/server/crypto";

/**
 * SMS provider adapter.
 *
 * Resend is email-only, so SMS goes through a separate provider. Two drivers:
 *
 *  - "twilio-verify" (production). Twilio generates, sends AND checks the code
 *    (`managesCodes: true`). Its built-in Fraud Guard blocks SMS-pumping (toll
 *    fraud), which matters on a public form anyone can hit.
 *  - "log" (development). We generate the code and print it to the server
 *    console. Refuses to run in production, so codes never end up in logs.
 *
 * Swapping providers means adding a driver here; callers don't change.
 */

export interface SmsResult {
  ok: boolean;
  error?: "sms-not-configured" | "invalid-number" | "provider-error" | "rate-limited" | "invalid-code";
}

export interface SmsDriver {
  name: "log" | "twilio-verify";
  /** True when the provider owns code generation + checking (we store no code). */
  managesCodes: boolean;
  /** Send a code. `code` is supplied only when `managesCodes` is false. */
  send(phoneE164: string, code?: string): Promise<SmsResult>;
  /** Check a code. Only for drivers that manage codes. */
  check?(phoneE164: string, code: string): Promise<SmsResult>;
}

const logDriver: SmsDriver = {
  name: "log",
  managesCodes: false,
  async send(phone, code) {
    if (isProd) return { ok: false, error: "sms-not-configured" };
    console.info(`\n[sms:log] code for ${maskPhone(phone)} → ${code}\n`);
    return { ok: true };
  },
};

function twilioAuthHeader(): string {
  return "Basic " + Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString("base64");
}

const twilioVerifyDriver: SmsDriver = {
  name: "twilio-verify",
  managesCodes: true,
  async send(phone) {
    const res = await fetch(
      `https://verify.twilio.com/v2/Services/${env.twilioVerifyServiceSid}/Verifications`,
      {
        method: "POST",
        headers: { Authorization: twilioAuthHeader(), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ To: phone, Channel: "sms" }),
        cache: "no-store",
      },
    );
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => ({}))) as { code?: number; message?: string };
    console.error("[sms:twilio] send failed:", res.status, body.code, body.message);
    if (body.code === 60200 || body.code === 21211) return { ok: false, error: "invalid-number" };
    if (res.status === 429 || body.code === 60203) return { ok: false, error: "rate-limited" };
    return { ok: false, error: "provider-error" };
  },
  async check(phone, code) {
    const res = await fetch(
      `https://verify.twilio.com/v2/Services/${env.twilioVerifyServiceSid}/VerificationCheck`,
      {
        method: "POST",
        headers: { Authorization: twilioAuthHeader(), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ To: phone, Code: code }),
        cache: "no-store",
      },
    );
    // 404 = no pending verification (expired / already approved / max attempts).
    if (res.status === 404) return { ok: false, error: "invalid-code" };
    const body = (await res.json().catch(() => ({}))) as { status?: string };
    return body.status === "approved" ? { ok: true } : { ok: false, error: "invalid-code" };
  },
};

export function getSmsDriver(): SmsDriver {
  if (env.smsDriver === "twilio-verify") {
    if (!has.twilioVerify()) {
      console.error("[sms] SMS_DRIVER=twilio-verify but Twilio env vars are missing.");
      return { ...logDriver, send: async () => ({ ok: false, error: "sms-not-configured" }) };
    }
    return twilioVerifyDriver;
  }
  return logDriver;
}
