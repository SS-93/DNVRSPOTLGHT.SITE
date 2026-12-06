import { Resend } from "resend";
import { org } from "@/config/organization";
import type { InquiryInput } from "@/lib/inquiry";
import { allow, LIMITS } from "@/lib/formGuard";

/**
 * Transactional email via Resend.
 *
 *  - Team notification → CONTACT_FORWARD_TO (falls back to org.teamInbox).
 *  - Receipt → the submitter, echoing back what they sent, with replies
 *    routed to the team inbox.
 *
 * No-ops gracefully (returns { sent: false }) when Resend isn't configured,
 * so forms still work locally.
 */

const FORM_LABELS: Record<string, string> = {
  sponsor: "Sponsorship",
  vendor: "Vendor",
  volunteer: "Volunteer",
  paparazzi: "Media Team",
  performer: "Performer",
  contact: "General",
  "artist-fund": "Artist Fund",
};

const RECEIPT_MESSAGE_CAP = 2000;

function config() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL || `${org.name} <${org.contactEmail}>`;
  const teamInbox = process.env.CONTACT_FORWARD_TO || org.teamInbox;
  return { apiKey, from, teamInbox, resend: apiKey ? new Resend(apiKey) : null };
}

export function formLabel(interest: string): string {
  return FORM_LABELS[interest] ?? interest.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

type SendPayload = Parameters<Resend["emails"]["send"]>[0];

/** The Resend SDK reports API failures in `error` instead of throwing. */
async function send(resend: Resend, payload: SendPayload): Promise<void> {
  const { error } = await resend.emails.send(payload);
  if (error) throw new Error(`Resend: ${error.name ?? "error"} — ${error.message}`);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function denverTime(d = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Denver",
    dateStyle: "long",
    timeStyle: "short",
  }).format(d);
}

function cap(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n)}… (truncated)` : s;
}

/** Brand-styled, email-client-safe HTML shell (tables + inline styles). */
function shell(heading: string, intro: string, rows: [string, string][], outro: string): string {
  const rowHtml = rows
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:10px 12px 10px 0;border-top:1px solid #eee;color:#777;font-size:13px;width:170px;vertical-align:top">${escapeHtml(k)}</td>
          <td style="padding:10px 0;border-top:1px solid #eee;color:#111;font-size:14px;white-space:pre-wrap;word-break:break-word">${escapeHtml(v)}</td>
        </tr>`,
    )
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
        <tr><td style="background:#0a0a0a;padding:20px 28px;border-bottom:3px solid #a855f7">
          <span style="color:#ffffff;font-size:16px;font-weight:700;letter-spacing:2px;text-transform:uppercase">${escapeHtml(org.name)}</span>
        </td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 12px;font-size:20px;color:#111">${escapeHtml(heading)}</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#333">${intro}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowHtml}</table>
          <p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#333">${outro}</p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#fafafa;color:#999;font-size:12px">
          ${escapeHtml(org.name)} · ${escapeHtml(org.domain)}
        </td></tr>
      </table>
    </td></tr>
  </table></body></html>`;
}

function detailRows(inq: InquiryInput, messageCap?: number): [string, string][] {
  if (inq.performer_details) {
    const p = inq.performer_details;
    const capVal = (s: string) => (messageCap ? cap(s, messageCap) : s);
    const rows: [string, string][] = [
      ["Submission", "Performer Interest"],
      ["Artist / Stage / Team Name", p.artist_name],
      ["Full Contact Name", inq.name],
      ["Email Address", inq.email],
    ];
    if (inq.phone) rows.push(["Phone Number", inq.phone]);
    rows.push(["Instagram Handle", p.instagram]);
    rows.push(["Type of Performer", p.performer_type]);
    rows.push(["Clean Music", p.music_clean]);
    rows.push(["Performance Video", p.performance_video]);
    rows.push(["EPK Link / Artist Bio", capVal(p.epk_bio)]);
    if (p.additional_info) {
      rows.push(["Additional Links / Info", capVal(p.additional_info)]);
    }
    rows.push(["Consent to contact", inq.consent_to_contact ? "Yes" : "No"]);
    rows.push(["Submitted", denverTime()]);
    return rows;
  }

  const rows: [string, string][] = [
    ["Submission", formLabel(inq.interest_type)],
    ["Name", inq.name],
    ["Email", inq.email],
  ];
  if (inq.phone) rows.push(["Phone", inq.phone]);
  if (inq.organization) rows.push(["Organization", inq.organization]);
  if (inq.message) rows.push(["Message", messageCap ? cap(inq.message, messageCap) : inq.message]);
  rows.push(["Consent to contact", inq.consent_to_contact ? "Yes" : "No"]);
  rows.push(["Submitted", denverTime()]);
  return rows;
}

function asText(rows: [string, string][]): string {
  return rows.map(([k, v]) => `${k}: ${v}`).join("\n");
}

/**
 * Season/news signup. Resend is the system of record for now: the team
 * notification IS the signup.
 */
export async function sendSubscribeEmails(email: string): Promise<{ sent: boolean }> {
  const { resend, from, teamInbox } = config();
  if (!resend) {
    console.warn("[email] Resend not configured — skipping subscribe send.");
    return { sent: false };
  }

  await send(resend, {
    from,
    to: teamInbox,
    replyTo: email,
    subject: `New ${org.name} email signup`,
    text: `${email} signed up for Denver Spotlight updates (Awards nominations, dates and news).\nSubmitted: ${denverTime()}`,
  });

  if (allow(`receipt:${email.toLowerCase()}`, LIMITS.receiptsPerRecipient.max, LIMITS.receiptsPerRecipient.windowMs)) {
    await send(resend, {
      from,
      to: email,
      replyTo: teamInbox,
      subject: `You're on the list — ${org.name}`,
      text:
        `Thanks for signing up for ${org.name} updates.\n\n` +
        `We'll email you when Awards nominations open and when dates, venue and tickets are announced.\n\n` +
        `Questions? Just reply to this email.\n\n— ${org.name}`,
      html: shell(
        "You're on the list",
        `Thanks for signing up for ${escapeHtml(org.name)} updates. We'll email you when Awards nominations open and when dates, venue and tickets are announced.`,
        [
          ["Email", email],
          ["Signed up", denverTime()],
        ],
        "Questions? Just reply to this email.",
      ),
    });
  }

  return { sent: true };
}

export async function sendInquiryEmails(inq: InquiryInput): Promise<{ sent: boolean; receipt: boolean }> {
  const { resend, from, teamInbox } = config();
  if (!resend) {
    console.warn("[email] Resend not configured — skipping email send.");
    return { sent: false, receipt: false };
  }

  const label = formLabel(inq.interest_type);
  const teamRows = detailRows(inq);
  if (inq.source_page) teamRows.splice(teamRows.length - 1, 0, ["Source page", inq.source_page]);

  const subjectName = inq.performer_details
    ? `${inq.performer_details.artist_name} (${inq.name})`
    : inq.name;

  // 1) Team notification — always, regardless of receipt limits.
  await send(resend, {
    from,
    to: teamInbox,
    replyTo: inq.email,
    subject: `New ${label} submission — ${subjectName}`,
    text: asText(teamRows),
    html: shell(
      `New ${label} submission`,
      `Reply to this email to respond to ${escapeHtml(inq.name)} directly.`,
      teamRows,
      "",
    ),
  });

  // 2) Receipt to the submitter, echoing what they sent (rate-limited per address).
  const okToSend = allow(
    `receipt:${inq.email.toLowerCase()}`,
    LIMITS.receiptsPerRecipient.max,
    LIMITS.receiptsPerRecipient.windowMs,
  );
  if (!okToSend) {
    console.warn("[email] receipt suppressed — per-recipient limit reached");
    return { sent: true, receipt: false };
  }

  const rows = detailRows(inq, RECEIPT_MESSAGE_CAP);
  const first = inq.name.split(/\s+/)[0] || inq.name;
  await send(resend, {
    from,
    to: inq.email,
    replyTo: teamInbox,
    subject: `We received your ${label} submission — ${org.name}`,
    text:
      `Hi ${first},\n\n` +
      `Thanks for reaching out to ${org.name}. We received your ${label} submission and our team will be in touch.\n\n` +
      `Here's a copy of what you sent:\n\n${asText(rows)}\n\n` +
      `Need to add something? Just reply to this email.\n\n— ${org.name}`,
    html: shell(
      `We received your ${label} submission`,
      `Hi ${escapeHtml(first)}, thanks for reaching out to ${escapeHtml(org.name)}. Our team will be in touch. Here's a copy of what you sent:`,
      rows,
      "Need to add something? Just reply to this email.",
    ),
  });

  return { sent: true, receipt: true };
}
