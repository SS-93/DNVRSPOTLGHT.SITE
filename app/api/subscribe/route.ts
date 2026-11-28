import { NextResponse } from "next/server";
import { sendSubscribeEmails } from "@/lib/email";
import { guardSubmission } from "@/lib/server/guard";
import { LIMITS } from "@/lib/server/rate-limit";
import { subscribeSchema } from "@/lib/schemas/inquiry";

/**
 * Mailing-list signup for the next season's dates.
 *
 * Kept separate from /api/inquiries on purpose. That route persists first and
 * treats a database failure as fatal, which is correct for an inquiry — losing
 * one silently would be worse than erroring. A signup has the opposite balance:
 * the delivery IS the record, so nothing here can be blocked by storage.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const guard = await guardSubmission({
    action: "subscribe",
    turnstileToken: typeof body.turnstileToken === "string" ? body.turnstileToken : null,
    honeypot: body.company_website,
    ipLimits: [LIMITS.subscribePerIp],
    checkOriginForHost: req.headers.get("host"),
  });
  if (!guard.ok) {
    if (guard.silent) return NextResponse.json({ ok: true, emailed: false });
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid email address" }, { status: 400 });
  }

  try {
    const { sent } = await sendSubscribeEmails(parsed.data.email);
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
