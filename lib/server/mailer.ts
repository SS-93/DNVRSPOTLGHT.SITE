import "server-only";
import { Resend } from "resend";
import { org } from "@/config/organization";
import { env } from "@/lib/server/env";
import { maskEmail } from "@/lib/server/crypto";

/**
 * Thin Resend wrapper. All transactional email goes through `sendEmail`.
 * Without RESEND_API_KEY it logs (masked) and returns `{ sent: false }` so
 * flows work locally.
 */

export interface EmailMessage {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

let client: Resend | null = null;

export function fromAddress(): string {
  return env.contactFrom || `${org.name} <${org.contactEmail}>`;
}

export function teamInboxAddress(): string {
  return env.contactForwardTo || org.teamInbox;
}

/**
 * Org-bound inbox addresses are halted to preserve Resend's 100/day quota.
 * All submissions, inquiries, playlists, and signups are persisted directly
 * in Backstage CRM & exportable via Excel Reports.
 */
function isHaltedOrgInbox(address: string): boolean {
  const norm = address.trim().toLowerCase();
  if (!norm) return true;
  const halted = new Set(
    [
      teamInboxAddress(),
      org.teamInbox,
      org.publicEmail,
      "dnvrspotlight@gmail.com",
    ]
      .filter(Boolean)
      .map((a) => a.trim().toLowerCase()),
  );
  if (halted.has(norm)) return true;
  if (norm.endsWith("@denverspotlight.org")) return true;
  return false;
}

export async function sendEmail(msg: EmailMessage): Promise<{ sent: boolean; id?: string }> {
  const rawList = Array.isArray(msg.to) ? msg.to : [msg.to];
  const allowedRecipients = rawList.filter((addr) => !isHaltedOrgInbox(addr));

  if (allowedRecipients.length === 0) {
    console.info(`[mailer] Halted org-bound email "${msg.subject}" (daily quota preservation).`);
    return { sent: false };
  }

  if (!env.resendApiKey) {
    const to = allowedRecipients.map(maskEmail).join(", ");
    console.warn(`[mailer] Resend not configured — would send "${msg.subject}" to ${to}`);
    return { sent: false };
  }
  client ??= new Resend(env.resendApiKey);
  const { data, error } = await client.emails.send({
    from: fromAddress(),
    to: allowedRecipients.length === 1 ? allowedRecipients[0] : allowedRecipients,
    subject: msg.subject,
    text: msg.text,
    ...(msg.html ? { html: msg.html } : {}),
    ...(msg.replyTo ? { replyTo: msg.replyTo } : {}),
  });
  if (error) throw new Error(`[mailer] ${error.name}: ${error.message}`);
  return { sent: true, id: data?.id };
}
