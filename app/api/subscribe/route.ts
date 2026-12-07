import { NextResponse } from "next/server";
import { sendSubscribeEmails } from "@/lib/email";
import { allow, clientIp, isHoneypotTripped, LIMITS } from "@/lib/formGuard";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Mailing-list & launch notification signup (Homepage + Hall of Fame Notify).
 * Persists to Supabase `inquiries` (non-fatally so storage hiccups never block
 * email confirmation) so all signups are viewable and exportable in Backstage CRM.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (isHoneypotTripped(body)) return NextResponse.json({ ok: true });
  if (!allow(`ip:${clientIp(req)}`, LIMITS.perIp.max, LIMITS.perIp.windowMs)) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const record = (body as Record<string, unknown>) ?? {};
  const email = String(record.email ?? "").trim().toLowerCase().slice(0, 254);
  const name = String(record.name ?? "").trim().slice(0, 120);
  const sourcePage = String(record.source_page ?? "/").trim().slice(0, 120) || "/";
  const topicRaw = String(record.topic ?? "newsletter_signup").trim().slice(0, 60);
  const interestType =
    topicRaw === "hall_of_fame_notify" ? "hall_of_fame_notify" : "newsletter_signup";

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  // Persist non-fatally to Supabase so Backstage Users & Exports captures every signup
  try {
    const admin = getSupabaseAdmin();
    if (admin) {
      await admin.from("inquiries").insert({
        name: name || email.split("@")[0] || "Subscriber",
        email,
        interest_type: interestType,
        message:
          interestType === "hall_of_fame_notify"
            ? "Requested notification when the Denver Spotlight Hall of Fame launches."
            : "Signed up for Denver Spotlight season & announcement updates.",
        status: "new",
        source_page: sourcePage,
        consent_to_contact: true,
      });
    }
  } catch (dbErr) {
    console.warn("[subscribe] non-fatal DB persist warning:", dbErr);
  }

  try {
    const { sent } = await sendSubscribeEmails(email);
    return NextResponse.json({ ok: true, emailed: sent });
  } catch (e) {
    console.error("[subscribe] send failed:", e);
    return NextResponse.json(
      { error: "Could not add you right now. Please try again." },
      { status: 500 },
    );
  }
}
