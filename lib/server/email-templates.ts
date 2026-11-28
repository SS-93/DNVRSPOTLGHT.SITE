import "server-only";
import { org } from "@/config/organization";

/**
 * Transactional email templates (plain text + minimal inline-styled HTML that
 * renders in every client). Copy will move to CMS slots in Phase 3. These are
 * sensible defaults until then.
 */

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#000;color:#e5e5e5;font-family:Inter,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#fb923c;padding-bottom:16px">${escapeHtml(org.name)} Awards</td></tr>
<tr><td style="font-size:22px;color:#fff;padding-bottom:16px">${escapeHtml(title)}</td></tr>
<tr><td style="font-size:15px;line-height:1.6;color:#d4d4d8">${bodyHtml}</td></tr>
<tr><td style="padding-top:32px;font-size:12px;color:#71717a">${escapeHtml(org.name)} · ${escapeHtml(org.domain)}</td></tr>
</table></td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#fb923c;color:#000;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">${escapeHtml(label)}</a></p>`;
}

export function verificationCodeEmail(code: string, purposeLabel: string): RenderedEmail {
  const subject = `${code} is your ${org.name} code`;
  const text = `Your ${org.name} verification code is ${code}.\n\nUse it to ${purposeLabel}. It expires in 10 minutes.\nIf you didn't request this, you can ignore this email.`;
  const html = layout(
    "Your verification code",
    `<p>Use this code to ${escapeHtml(purposeLabel)}:</p>
<p style="font-family:'Courier New',monospace;font-size:32px;letter-spacing:.3em;color:#fff;margin:16px 0">${escapeHtml(code)}</p>
<p>It expires in 10 minutes. If you didn't request this, you can ignore this email.</p>`,
  );
  return { subject, text, html };
}

export function nominationReceivedEmail(name: string, statusUrl: string): RenderedEmail {
  const subject = `Your nomination has been received — ${org.name} Awards`;
  const text = `Hi ${name},\n\nThanks for submitting your nomination. Our committee will review it.\n\nCheck your status any time at your private link:\n${statusUrl}\n\nKeep this link private — anyone with it can see your nomination status.`;
  const html = layout(
    "Your nomination will be reviewed",
    `<p>Hi ${escapeHtml(name)},</p><p>Thanks for submitting your nomination. Our committee will review it and you'll get an email when your status changes.</p>
${button(statusUrl, "View my nomination status")}
<p style="font-size:13px;color:#a1a1aa">Keep this link private. Anyone with it can see your nomination status.</p>`,
  );
  return { subject, text, html };
}

export function statusLinkEmail(statusUrl: string): RenderedEmail {
  const subject = `Your ${org.name} Awards status link`;
  const text = `Here's your private nomination status link:\n${statusUrl}\n\nAny previous link no longer works.`;
  const html = layout(
    "Your private status link",
    `<p>Here's a fresh link to your nomination status. Any previous link no longer works.</p>${button(statusUrl, "View my nomination status")}`,
  );
  return { subject, text, html };
}

const STATUS_COPY: Record<string, { title: string; body: string }> = {
  under_review: { title: "Your nomination is under review", body: "The committee has started reviewing your nomination." },
  needs_info: { title: "We need a little more from you", body: "The committee has a question about your nomination. Open your status page to see the note and respond." },
  finalist: { title: "Congratulations — you're a finalist!", body: "Your nomination has been selected for the public vote. Open your status page for next steps." },
  rejected: { title: "An update on your nomination", body: "Thank you for submitting. Your nomination wasn't selected this season. Open your status page for details." },
};

export function nominationStatusEmail(name: string, status: string, statusUrl: string, publicNote?: string | null): RenderedEmail {
  const copy = STATUS_COPY[status] ?? { title: "Your nomination status changed", body: "Open your status page for details." };
  const subject = `${copy.title} — ${org.name} Awards`;
  const text = `Hi ${name},\n\n${copy.body}${publicNote ? `\n\nNote from the committee:\n${publicNote}` : ""}\n\n${statusUrl}`;
  const html = layout(
    copy.title,
    `<p>Hi ${escapeHtml(name)},</p><p>${escapeHtml(copy.body)}</p>${
      publicNote ? `<p style="border-left:2px solid #fb923c;padding-left:12px;color:#e5e5e5">${escapeHtml(publicNote)}</p>` : ""
    }${button(statusUrl, "Open my status page")}`,
  );
  return { subject, text, html };
}
