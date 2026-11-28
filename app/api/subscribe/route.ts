import { NextResponse } from "next/server";
import { sendSubscribeEmails } from "@/lib/email";
import { allow, clientIp, isHoneypotTripped, LIMITS } from "@/lib/formGuard";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Mailing-list signup for the next season's dates.
 *
 * Kept separate from /api/inquiries on purpose. That route persists first and
 * treats a database failure as fatal, which is correct for an inquiry — losing
 * one silently would be worse than erroring. A signup has the opposite balance:
 * the delivery IS the record, so nothing here can be blocked by storage.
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

  const email = String((body as Record<string, unknown>)?.email ?? "").trim().slice(0, 254);
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  try {
    const { sent } = await sendSubscribeEmails(email);
    // `sent: false` means Resend isn't configured locally — the same graceful
    // dev-mode degradation the inquiry flow uses. Still a success to the caller.
    return NextResponse.json({ ok: true, emailed: sent });
  } catch (e) {
    console.error("[subscribe] send failed:", e);
    return NextResponse.json(
      { error: "Could not add you right now. Please try again." },
      { status: 500 },
    );
  }
}
