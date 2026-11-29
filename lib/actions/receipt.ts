"use server";

import { sendEmail } from "@/lib/server/mailer";

export interface EmailReceiptState {
  error?: string;
  sent?: boolean;
}

export async function emailReceiptAction(
  _prev: EmailReceiptState,
  fd: FormData
): Promise<EmailReceiptState> {
  const email = String(fd.get("email") ?? "").trim();
  const html = String(fd.get("receipt_html") ?? "").trim();
  const title = String(fd.get("title") ?? "Your Denver Spotlight Awards Receipt").trim();

  if (!email || !email.includes("@")) {
    return { error: "Please provide a valid email address." };
  }

  try {
    await sendEmail({
      to: email,
      subject: title,
      text: "Thank you for participating in the 4th Annual Denver Spotlight Awards. Please view this email in an HTML-capable viewer to see your official awards ledger receipt.",
      html,
    });
    return { sent: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to send email";
    console.error("[emailReceiptAction] error:", msg);
    return { error: "Could not send receipt: " + msg };
  }
}
