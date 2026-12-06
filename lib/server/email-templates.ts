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
<tr><td style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#a855f7;padding-bottom:16px">${escapeHtml(org.name)} Awards</td></tr>
<tr><td style="font-size:22px;color:#fff;padding-bottom:16px">${escapeHtml(title)}</td></tr>
<tr><td style="font-size:15px;line-height:1.6;color:#d4d4d8">${bodyHtml}</td></tr>
<tr><td style="padding-top:32px;font-size:12px;color:#71717a">${escapeHtml(org.name)} · ${escapeHtml(org.domain)}</td></tr>
</table></td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#a855f7;color:#000;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">${escapeHtml(label)}</a></p>`;
}

export function verificationCodeEmail(code: string, purposeLabel: string, actionUrl?: string, actionBtnLabel?: string): RenderedEmail {
  const subject = `${code} is your ${org.name} code`;
  const btnText = actionBtnLabel || "Open " + org.name;
  const text =
    `Your ${org.name} verification code is ${code}.\n\n` +
    `Use it to ${purposeLabel}. It expires in 10 minutes.\n\n` +
    (actionUrl ? `Complete your request here:\n${actionUrl}\n\n` : "") +
    `If you didn't request this, you can ignore this email.`;
  const html = layout(
    "Your verification code",
    `<p>Use this code to ${escapeHtml(purposeLabel)}:</p>
<p style="font-family:'Courier New',monospace;font-size:32px;letter-spacing:.3em;color:#fff;margin:16px 0">${escapeHtml(code)}</p>
${actionUrl ? button(actionUrl, btnText) : ""}
<p style="font-size:13px;color:#a1a1aa">It expires in 10 minutes. If you didn't request this, you can ignore this email.</p>`,
  );
  return { subject, text, html };
}

export interface NominationReceiptData {
  candidateName: string;
  discipline: string;
  city?: string | null;
  bio?: string | null;
  links?: { label: string; url: string }[];
  publicNote?: string | null;
  nominatorName?: string | null;
  categoryNames?: string[];
  statusUrl: string;
}

export function nominationReceivedEmail(data: NominationReceiptData): RenderedEmail {
  const subject = `Your Nomination Receipt: ${data.candidateName} — ${org.name} Awards`;
  const greeting = data.nominatorName ? `Hi ${data.nominatorName},` : `Hi,`;

  const rows: [string, string][] = [
    ["Nominee", data.candidateName],
    ["Discipline", data.discipline],
  ];
  if (data.city) rows.push(["City", data.city]);
  if (data.categoryNames && data.categoryNames.length > 0) {
    rows.push(["Categories", data.categoryNames.join(", ")]);
  }
  if (data.bio) rows.push(["Bio", data.bio]);
  if (data.links && data.links.length > 0) {
    rows.push(["Links", data.links.map((l) => `${l.label}: ${l.url}`).join("\n")]);
  }
  if (data.publicNote) rows.push(["Your Statement / Note", data.publicNote]);

  const rowHtml = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px;width:130px;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:8px 0;color:#fff;font-size:14px;white-space:pre-wrap;word-break:break-word">${escapeHtml(v)}</td>
      </tr>`,
    )
    .join("");

  const text =
    `${greeting}\n\n` +
    `Thank you for submitting your nomination for the ${org.name} Awards. Here is your official submission record:\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n\n") +
    `\n\nTrack your nomination status at your private link:\n${data.statusUrl}\n\n` +
    `Keep this link private — anyone with it can track the nomination status.\n\n— The ${org.name} Committee`;

  const html = layout(
    "Nomination Received",
    `<p style="margin-top:0">${escapeHtml(greeting)}</p>
<p>Thank you for submitting your nomination for the ${escapeHtml(org.name)} Awards. Our committee will review your submission. Here is a copy of what you submitted:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #27272a;border-bottom:1px solid #27272a;padding:8px 0">${rowHtml}</table>
${button(data.statusUrl, "View Nomination Status")}
<p style="font-size:13px;color:#a1a1aa">Keep this link private — anyone with it can view the nomination status.</p>`,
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
      publicNote ? `<p style="border-left:2px solid #a855f7;padding-left:12px;color:#e5e5e5">${escapeHtml(publicNote)}</p>` : ""
    }${button(statusUrl, "Open my status page")}`,
  );
  return { subject, text, html };
}

export interface ReceiptPick {
  category: string;
  finalist: string;
}

/** Sent after a ballot is saved. Lists the voter's picks; no tallies. */
export function ballotReceiptEmail(name: string | null, seasonName: string, picks: ReceiptPick[], receiptId: string): RenderedEmail {
  const subject = `Your vote is in — ${org.name} Awards`;
  const lines = picks.map((p) => `• ${p.category}: ${p.finalist}`).join("\n");
  const greeting = name ? `Hi ${name},` : "Hi,";
  const text = `${greeting}\n\nThanks for voting in the ${seasonName}. Here's what you picked:\n\n${lines}\n\nReceipt: ${receiptId}\n\nVotes are final and can't be changed. If you didn't vote, reply to this email.`;
  const rows = picks
    .map(
      (p) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#a1a1aa;vertical-align:top">${escapeHtml(p.category)}</td><td style="padding:6px 0;color:#fff">${escapeHtml(p.finalist)}</td></tr>`,
    )
    .join("");
  const html = layout(
    "Your vote is in",
    `<p>${escapeHtml(greeting)}</p><p>Thanks for voting in the ${escapeHtml(seasonName)}. Here's what you picked:</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">${rows}</table>
<p style="font-family:'Courier New',monospace;font-size:12px;color:#a1a1aa">Receipt ${escapeHtml(receiptId)}</p>
<p style="font-size:13px;color:#a1a1aa">Votes are final and can't be changed. If you didn't vote, reply to this email.</p>`,
  );
  return { subject, text, html };
}

/** Owner invites a staff member to Backstage. */
export function staffInviteEmail(inviterName: string | null, role: string, inviteUrl: string): RenderedEmail {
  const who = inviterName ? `${inviterName} invited you` : "You've been invited";
  const subject = `${who} to ${org.name} Backstage`;
  const text = `${who} to join ${org.name} Backstage as ${role}.\n\nSet your password here (link expires in 7 days):\n${inviteUrl}\n\nIf you weren't expecting this, you can ignore this email.`;
  const html = layout(
    "You're invited to Backstage",
    `<p>${escapeHtml(who)} to join ${escapeHtml(org.name)} Backstage as <strong style="color:#fff">${escapeHtml(role)}</strong>.</p>
${button(inviteUrl, "Set my password")}
<p style="font-size:13px;color:#a1a1aa">The link expires in 7 days. If you weren't expecting this, you can ignore this email.</p>`,
  );
  return { subject, text, html };
}

export interface NominationTeamNotificationData {
  candidateName: string;
  discipline: string;
  city?: string | null;
  bio?: string | null;
  links?: { label: string; url: string }[];
  publicNote?: string | null;
  nominatorName?: string | null;
  nominatorEmail: string;
  categoryNames?: string[];
  reviewUrl: string;
}

export function nominationTeamNotificationEmail(data: NominationTeamNotificationData): RenderedEmail {
  const subject = `New Awards Nomination: ${data.candidateName} (${data.discipline})`;
  const rows: [string, string][] = [
    ["Nominee", data.candidateName],
    ["Discipline", data.discipline],
  ];
  if (data.city) rows.push(["City", data.city]);
  if (data.categoryNames && data.categoryNames.length > 0) {
    rows.push(["Categories", data.categoryNames.join(", ")]);
  }
  if (data.bio) rows.push(["Bio", data.bio]);
  if (data.links && data.links.length > 0) {
    rows.push(["Links", data.links.map((l) => `${l.label}: ${l.url}`).join("\n")]);
  }
  if (data.publicNote) rows.push(["Statement / Note", data.publicNote]);
  rows.push(["Nominated By", `${data.nominatorName || "Anonymous"} (${data.nominatorEmail})`]);

  const text =
    `New Nomination Submitted for ${org.name} Awards:\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n\n") +
    `\n\nReview in Backstage:\n${data.reviewUrl}`;

  const rowHtml = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px;width:130px;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:8px 0;color:#fff;font-size:14px;white-space:pre-wrap;word-break:break-word">${escapeHtml(v)}</td>
      </tr>`,
    )
    .join("");

  const html = layout(
    "New Nomination Submitted",
    `<p style="margin-top:0">A new artist nomination has been submitted and is ready for committee review:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #27272a;border-bottom:1px solid #27272a;padding:8px 0">${rowHtml}</table>
${button(data.reviewUrl, "Review in Backstage")}`,
  );
  return { subject, text, html };
}

export interface CategorySuggestionTeamData {
  title: string;
  discipline?: string | null;
  why: string;
  example?: string | null;
  suggestorName?: string | null;
  suggestorEmail: string;
  reviewUrl: string;
}

export function categorySuggestionTeamEmail(data: CategorySuggestionTeamData): RenderedEmail {
  const subject = `New Category Suggestion: "${data.title}"`;
  const rows: [string, string][] = [
    ["Category Title", data.title],
    ["Discipline", data.discipline || "General"],
    ["Why / Rationale", data.why],
  ];
  if (data.example) rows.push(["Example Nominee", data.example]);
  rows.push(["Suggested By", `${data.suggestorName || "Anonymous"} (${data.suggestorEmail})`]);

  const text =
    `New Category Suggestion for ${org.name} Awards:\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n\n") +
    `\n\nReview Categories in Backstage:\n${data.reviewUrl}`;

  const rowHtml = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px;width:130px;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:8px 0;color:#fff;font-size:14px;white-space:pre-wrap;word-break:break-word">${escapeHtml(v)}</td>
      </tr>`,
    )
    .join("");

  const html = layout(
    "New Category Suggestion",
    `<p style="margin-top:0">A community member suggested a new award category:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #27272a;border-bottom:1px solid #27272a;padding:8px 0">${rowHtml}</table>
${button(data.reviewUrl, "Review Categories in Backstage")}`,
  );
  return { subject, text, html };
}

export interface CategorySuggestionReceiptData {
  title: string;
  discipline?: string | null;
  why: string;
  example?: string | null;
  suggestorName?: string | null;
  siteUrl?: string;
}

export function categorySuggestionReceiptEmail(data: CategorySuggestionReceiptData): RenderedEmail {
  const who = data.suggestorName ? `Hi ${data.suggestorName},` : "Hi,";
  const link = data.siteUrl || "https://" + org.domain;
  const subject = `Your Category Suggestion: "${data.title}" — ${org.name} Awards`;

  const rows: [string, string][] = [
    ["Suggested Category", data.title],
    ["Discipline", data.discipline || "General"],
    ["Your Rationale", data.why],
  ];
  if (data.example) rows.push(["Example Nominee", data.example]);

  const rowHtml = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px;width:130px;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:8px 0;color:#fff;font-size:14px;white-space:pre-wrap;word-break:break-word">${escapeHtml(v)}</td>
      </tr>`,
    )
    .join("");

  const text =
    `${who}\n\n` +
    `Thanks for suggesting "${data.title}" for the ${org.name} Awards. Our committee reviews community submissions as we shape the season's official categories.\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n\n") +
    `\n\nVisit ${org.name}:\n${link}\n\n— The ${org.name} Team`;

  const html = layout(
    "Category Suggestion Received",
    `<p style="margin-top:0">${escapeHtml(who)}</p>
<p>Thanks for suggesting <strong style="color:#fff">&ldquo;${escapeHtml(data.title)}&rdquo;</strong> for the ${escapeHtml(org.name)} Awards. Our committee reviews community submissions as we shape the season's official categories and programming.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #27272a;border-bottom:1px solid #27272a;padding:8px 0">${rowHtml}</table>
${button(link, "Visit Denver Spotlight")}
<p style="margin-top:24px;font-size:13px;color:#a1a1aa">Denver Spotlight · Celebrating Denver's Artists &amp; Creators</p>`,
  );

  return { subject, text, html };
}

export function newStaffSignupNotificationEmail(name: string, email: string, reviewUrl: string): RenderedEmail {
  const subject = `New Backstage Access Request: ${name} (${email})`;
  const text =
    `A new user has registered for ${org.name} Backstage and is awaiting role assignment:\n\n` +
    `Name: ${name}\n` +
    `Email: ${email}\n\n` +
    `Review and assign their role in Backstage:\n${reviewUrl}`;

  const html = layout(
    "New Backstage Access Request",
    `<p style="margin-top:0">A new user has registered for ${escapeHtml(org.name)} Backstage and is awaiting approval:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #27272a;border-bottom:1px solid #27272a;padding:8px 0">
  <tr>
    <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px;width:100px">Name</td>
    <td style="padding:8px 0;color:#fff;font-size:14px">${escapeHtml(name)}</td>
  </tr>
  <tr>
    <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px">Email</td>
    <td style="padding:8px 0;color:#fff;font-size:14px">${escapeHtml(email)}</td>
  </tr>
</table>
${button(reviewUrl, "Review in Backstage")}`,
  );
  return { subject, text, html };
}

export function staffApprovedEmail(role: string, loginUrl: string): RenderedEmail {
  const subject = `Your ${org.name} Backstage access is active`;
  const text = `Your ${org.name} Backstage account has been approved with the role of ${role}.\n\nSign in to Backstage:\n${loginUrl}`;
  const html = layout(
    "Backstage Access Approved",
    `<p>Your account has been approved to join ${escapeHtml(org.name)} Backstage as <strong style="color:#fff">${escapeHtml(role)}</strong>.</p>
${button(loginUrl, "Sign in to Backstage")}`,
  );
  return { subject, text, html };
}

export interface DevRequestPlanEmailData {
  title: string;
  priority: string;
  category: string;
  requesterName: string;
  requesterEmail: string | null;
  requesterRole: string;
  screenName: string;
  pathname: string;
  rawRequest: string;
  markdownPlan: string;
}

const DEV_REQUEST_CATEGORY_LABELS: Record<string, string> = {
  bug: "Bug Fix",
  content: "Copy / Content",
  feature: "Feature / Update",
};

export function devRequestPlanEmail(data: DevRequestPlanEmailData): RenderedEmail {
  const categoryLabel = DEV_REQUEST_CATEGORY_LABELS[data.category] || data.category || "Feature / Update";
  const subject = `[Dev Request · ${categoryLabel}] ${data.title} — ${org.name}`;
  const requesterLine = `${data.requesterName} (${data.requesterRole}${data.requesterEmail ? ` · ${data.requesterEmail}` : ""})`;

  const rows: [string, string][] = [
    ["Title", data.title],
    ["Priority", data.priority],
    ["Category", categoryLabel],
    ["Requested By", requesterLine],
    ["Screen / Route", `${data.screenName} (${data.pathname})`],
    ["Original Request", data.rawRequest],
  ];

  const rowHtml = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 12px 8px 0;color:#a1a1aa;font-size:13px;width:130px;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:8px 0;color:#fff;font-size:14px;white-space:pre-wrap;word-break:break-word">${escapeHtml(v)}</td>
      </tr>`,
    )
    .join("");

  const text =
    `${org.name} — Chorus Dev Update Request\n` +
    `========================================\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    `\n\n--- AGENT-READY UPDATE PLAN (COPY / PASTE) ---\n\n` +
    `${data.markdownPlan}\n`;

  const html = layout(
    `Dev Update Request: ${data.title}`,
    `<p style="margin-top:0">A team member submitted a site update request through <strong style="color:#d8b4fe">Chorus</strong> in Backstage. Reply directly to this email to follow up with ${escapeHtml(data.requesterName)}.</p>
<p style="margin:12px 0">
  <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(168,85,247,0.18);border:1px solid rgba(168,85,247,0.5);color:#d8b4fe;font-family:'Courier New',monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;margin-right:6px">${escapeHtml(categoryLabel)}</span>
  <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(213,10,231,0.16);border:1px solid rgba(213,10,231,0.45);color:#f0abfc;font-family:'Courier New',monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase">${escapeHtml(data.priority)}</span>
</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #27272a;border-bottom:1px solid #27272a;padding:8px 0">${rowHtml}</table>
<p style="margin:20px 0 8px;font-family:'Courier New',monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#a855f7">Agent-Ready Update Plan (Copy &amp; Paste)</p>
<pre style="margin:0;padding:16px;border-radius:10px;background:#0a0612;border:1px solid rgba(168,85,247,0.35);color:#f4f4f5;font-family:'Courier New',monospace;font-size:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word;overflow-x:auto">${escapeHtml(data.markdownPlan)}</pre>
<p style="margin-top:16px;font-size:12px;color:#a1a1aa">Logged in Supabase (<code>inquiries</code> · <code>interest_type: dev_request</code>) and audited under <code>chorus.dev_request_sent</code>.</p>`,
  );

  return { subject, text, html };
}
