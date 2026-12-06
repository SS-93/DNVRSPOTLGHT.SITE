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

export async function sendEmail(msg: EmailMessage): Promise<{ sent: boolean; id?: string }> {
  if (!env.resendApiKey) {
    const to = Array.isArray(msg.to) ? msg.to.map(maskEmail).join(", ") : maskEmail(msg.to);
    console.warn(`[mailer] Resend not configured — would send "${msg.subject}" to ${to}`);
    return { sent: false };
  }
  client ??= new Resend(env.resendApiKey);
  const { data, error } = await client.emails.send({
    from: fromAddress(),
    to: msg.to,
    subject: msg.subject,
    text: msg.text,
    ...(msg.html ? { html: msg.html } : {}),
    ...(msg.replyTo ? { replyTo: msg.replyTo } : {}),
  });
  if (error) throw new Error(`[mailer] ${error.name}: ${error.message}`);
  return { sent: true, id: data?.id };
}
