"use server";

import { env } from "@/lib/server/env";
import { sendEmail } from "@/lib/server/mailer";

export interface BucketsInquiryState {
  error?: string;
  message?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Secret buckets.media studio inquiry action.
 * Delivers EXCLUSIVELY to env.devInboxEmail (dmstest49@gmail.com) and intentionally
 * does NOT write to Denver Spotlight's client inquiries table or client inbox.
 */
export async function submitBucketsStudioInquiryAction(
  _prev: BucketsInquiryState,
  fd: FormData,
): Promise<BucketsInquiryState> {
  // Silent honeypot guard
  if (String(fd.get("fax_number") ?? "").trim().length > 0) {
    return { message: "Transmission received. We’ll be in touch shortly." };
  }

  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const project = String(fd.get("project") ?? "").trim().slice(0, 160);
  const features = fd
    .getAll("features")
    .map((f) => String(f).trim())
    .filter(Boolean)
    .slice(0, 10);
  const message = String(fd.get("message") ?? "").trim().slice(0, 3000);

  if (!name) return { error: "Tell us your name so we know who stepped through." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (!message) return { error: "Tell us a little about what you're looking to build." };

  const targetInbox = env.devInboxEmail;
  const featureLine = features.length > 0 ? features.join(", ") : "General custom site / platform";

  const textBody = [
    "BUCKETS.MEDIA — SECRET CORRIDOR INQUIRY",
    "=======================================",
    `From: ${name} <${email}>`,
    project ? `Project / Org: ${project}` : null,
    `Interested In: ${featureLine}`,
    `Source: /buckets (via Powered by buckets.media footer link on denverspotlight.org)`,
    "",
    "Message:",
    message,
  ]
    .filter(Boolean)
    .join("\n");

  const htmlBody = `<div style="background:#020b0e;color:#d6f5f2;padding:32px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;border:1px solid #134e4a;border-radius:12px">
    <p style="color:#2dd4bf;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin:0 0 12px">⚡ BUCKETS.MEDIA // CORRIDOR TRANSMISSION</p>
    <h2 style="color:#ffffff;font-family:sans-serif;margin:0 0 18px;font-size:20px">New Website &amp; Platform Inquiry</h2>
    <p style="margin:6px 0"><strong style="color:#5eead4">Name:</strong> ${escHtml(name)}</p>
    <p style="margin:6px 0"><strong style="color:#5eead4">Email:</strong> <a href="mailto:${escHtml(email)}" style="color:#99f6e4">${escHtml(email)}</a></p>
    ${project ? `<p style="margin:6px 0"><strong style="color:#5eead4">Project / Org:</strong> ${escHtml(project)}</p>` : ""}
    <p style="margin:6px 0"><strong style="color:#5eead4">Features of Interest:</strong> ${escHtml(featureLine)}</p>
    <p style="margin:6px 0;color:#64748b;font-size:12px">Discovered via Powered by buckets.media (/buckets)</p>
    <div style="margin-top:20px;padding:16px;background:#04171c;border-left:2px solid #14b8a6;white-space:pre-wrap;color:#e2f8f5;font-family:sans-serif;line-height:1.6">${escHtml(message)}</div>
  </div>`;

  try {
    await sendEmail({
      to: targetInbox,
      replyTo: email,
      subject: `⚡ buckets.media Inquiry from ${name}${project ? ` (${project})` : ""}`,
      text: textBody,
      html: htmlBody,
    });
  } catch (err) {
    console.error("[buckets-inquiry] send error:", err);
    return {
      error: "Signal interference — please try again in a moment.",
    };
  }

  return {
    message:
      "Signal received. Your note has been routed directly to the buckets.media studio team — we’ll reach out soon.",
  };
}
