import "server-only";

/**
 * Typed, server-only access to environment configuration.
 *
 * Every integration degrades gracefully when its keys are absent so the app
 * still runs locally before services are provisioned. The one exception is
 * `hashSecret()` in production: hashing PII with a guessable fallback key would
 * silently weaken every IP/email/phone/token hash, so it fails closed there.
 */

export const isProd = process.env.NODE_ENV === "production";

export const env = {
  siteUrl: process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",

  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  /** Browser-safe key used by the per-user (cookie/JWT) client. Older projects
   *  call this the "anon" key; newer ones the "publishable" key. */
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,

  resendApiKey: process.env.RESEND_API_KEY,
  contactFrom: process.env.CONTACT_FROM_EMAIL,
  contactForwardTo: process.env.CONTACT_FORWARD_TO,

  turnstileSecret: process.env.TURNSTILE_SECRET_KEY,
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,

  smsDriver: (process.env.SMS_DRIVER || "log") as "log" | "twilio-verify",
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
  twilioVerifyServiceSid: process.env.TWILIO_VERIFY_SERVICE_SID,
} as const;

const DEV_HASH_SECRET = "dev-only-insecure-hash-secret-do-not-use-in-production";

/** Server-side secret for HMAC hashing of IPs, emails, phones, codes and tokens. */
export function hashSecret(): string {
  const s = process.env.SPOTLIGHT_HASH_SECRET;
  if (s && s.length >= 32) return s;
  if (isProd) {
    throw new Error("SPOTLIGHT_HASH_SECRET must be set (>= 32 chars) in production.");
  }
  return DEV_HASH_SECRET;
}

export const has = {
  supabaseAdmin: () => Boolean(env.supabaseUrl && env.supabaseServiceRoleKey),
  supabaseUser: () => Boolean(env.supabaseUrl && env.supabasePublishableKey),
  resend: () => Boolean(env.resendApiKey),
  turnstile: () => Boolean(env.turnstileSecret),
  twilioVerify: () =>
    Boolean(env.twilioAccountSid && env.twilioAuthToken && env.twilioVerifyServiceSid),
};
