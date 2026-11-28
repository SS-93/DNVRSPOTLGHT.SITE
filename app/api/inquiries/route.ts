import { NextResponse } from "next/server";
import { validateInquiry } from "@/lib/inquiry";
import { emitEvent } from "@/lib/emitEvent";
import { sendInquiryEmails } from "@/lib/email";
import { guardSubmission } from "@/lib/server/guard";
import { LIMITS } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Guard first so floods of malformed payloads still count against limits.
  const guard = await guardSubmission({
    action: "inquiry",
    turnstileToken: typeof body.turnstileToken === "string" ? body.turnstileToken : null,
    honeypot: body.company_website,
    ipLimits: [LIMITS.inquiryPerIp],
    checkOriginForHost: req.headers.get("host"),
  });
  if (!guard.ok) {
    if (guard.silent) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const result = validateInquiry(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    const emit = await emitEvent("inquiry", result.value);

    // Email is best-effort: a delivery failure should not fail the submission.
    let emailed = { sent: false };
    try {
      emailed = await sendInquiryEmails(result.value);
    } catch (e) {
      console.error("[inquiries] email send failed:", e);
    }

    return NextResponse.json({
      ok: true,
      persisted: emit.persisted,
      devMode: emit.devMode ?? false,
      emailed: emailed.sent,
    });
  } catch (e) {
    console.error("[inquiries] submission failed:", e);
    return NextResponse.json(
      { error: "Submission failed. Please try again." },
      { status: 500 },
    );
  }
}
