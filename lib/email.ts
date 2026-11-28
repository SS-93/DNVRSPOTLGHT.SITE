import "server-only";
import { org } from "@/config/organization";
import { env } from "@/lib/server/env";
import { sendEmail } from "@/lib/server/mailer";
import type { InquiryInput } from "@/lib/inquiry";

/**
 * Team notifications for public forms.
 *
 * SECURITY (S5): we deliberately do NOT send confirmation emails to the
 * address a visitor typed in. An unverified "thanks for reaching out" email
 * lets anyone use our domain to mail arbitrary inboxes, which spams strangers
 * and burns sender reputation. The on-page success state is the confirmation.
 * Verified flows (nominations, ballots) do send confirmations, because by then
 * the address has proven it belongs to the person.
 */

/**
 * Season-dates mailing list signup.
 *
 * Deliberately does NOT touch Supabase yet. Resend is the system of record:
 * the team notification IS the signup, until a subscribers table lands (backend).
 */
export async function sendSubscribeEmails(email: string): Promise<{ sent: boolean }> {
  if (!env.contactForwardTo) {
    console.warn("[email] CONTACT_FORWARD_TO not set — skipping subscribe notification.");
    return { sent: false };
  }
  return sendEmail({
    to: env.contactForwardTo,
    replyTo: email,
    subject: `New ${org.name} season-dates signup`,
    text: `${email} asked to be emailed when the next run of dates is announced.`,
  });
}

export async function sendInquiryEmails(inq: InquiryInput): Promise<{ sent: boolean }> {
  if (!env.contactForwardTo) {
    console.warn("[email] CONTACT_FORWARD_TO not set — skipping inquiry notification.");
    return { sent: false };
  }
  return sendEmail({
    to: env.contactForwardTo,
    replyTo: inq.email,
    subject: `New ${org.name} Inquiry: ${inq.interest_type}`,
    text: [
      `Name: ${inq.name}`,
      `Email: ${inq.email}`,
      `Phone: ${inq.phone ?? "-"}`,
      `Organization: ${inq.organization ?? "-"}`,
      `Interest Type: ${inq.interest_type}`,
      `Source Page: ${inq.source_page ?? "-"}`,
      `Consent to contact: ${inq.consent_to_contact ? "yes" : "no"}`,
      ``,
      `Message:`,
      inq.message ?? "-",
    ].join("\n"),
  });
}
