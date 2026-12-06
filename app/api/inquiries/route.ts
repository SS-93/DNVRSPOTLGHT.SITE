import { NextResponse } from "next/server";
import { validateInquiry } from "@/lib/inquiry";
import { emitEvent } from "@/lib/emitEvent";
import { sendInquiryEmails } from "@/lib/email";
import { allow, clientIp, isHoneypotTripped, LIMITS } from "@/lib/formGuard";

/**
 * Public inquiry endpoint (Contact, Get Involved tracks, Performer Interest, Artist Fund).
 *
 * Delivery order matters: the team email is the record that must not be lost,
 * so it goes out FIRST. Saving to Supabase is best-effort — a database outage
 * is logged but never fails the submitter (this is what broke live forms while
 * the Supabase project was paused). The request only fails if neither the
 * email nor the database accepted it.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Bots that fill the hidden field get a convincing no-op.
  if (isHoneypotTripped(body)) return NextResponse.json({ ok: true });

  if (!allow(`ip:${clientIp(req)}`, LIMITS.perIp.max, LIMITS.perIp.windowMs)) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const result = validateInquiry(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  let emailed = { sent: false, receipt: false };
  let emailFailed = false;
  try {
    emailed = await sendInquiryEmails(result.value);
  } catch (e) {
    emailFailed = true;
    console.error("[inquiries] email send failed:", e);
  }

  let persisted = false;
  let devMode = false;
  try {
    const emit = await emitEvent("inquiry", result.value);
    persisted = emit.persisted;
    devMode = emit.devMode ?? false;
  } catch (e) {
    console.error("[inquiries] database save failed (email path unaffected):", e);
  }

  if (emailFailed && !persisted && !devMode) {
    return NextResponse.json({ error: "Submission failed. Please try again." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    persisted,
    devMode,
    emailed: emailed.sent,
    receipt: emailed.receipt,
  });
}
