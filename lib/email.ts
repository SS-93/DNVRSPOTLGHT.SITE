import { Resend } from "resend";
import { org } from "@/config/organization";
import type { InquiryInput } from "@/lib/inquiry";

/**
 * Send the team notification + submitter confirmation via Resend.
 * No-ops gracefully (returns { sent: false }) if Resend env is unset, so the
 * form flow works locally before email is configured.
 */
/**
 * Season-dates mailing list signup.
 *
 * Deliberately does NOT touch Supabase. The `inquiries` table wants a name and
 * an interest type that a one-field signup doesn't have, and the subscriber
 * schema belongs to the backend repo (see SESSION_NOTES §5b — coordinate schema
 * changes there rather than inventing a table from this side). Until that lands,
 * Resend is the system of record: the team notification IS the signup.
 */
export async function sendSubscribeEmails(email: string): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL || `${org.name} <${org.contactEmail}>`;
  const to = process.env.CONTACT_FORWARD_TO;

  if (!apiKey || !to) {
    console.warn("[email] Resend not configured — skipping subscribe send.");
    return { sent: false };
  }

  const resend = new Resend(apiKey);

  await resend.emails.send({
    from,
    to,
    replyTo: email,
    subject: `New ${org.name} season-dates signup`,
    text: `${email} asked to be emailed when the next run of dates is announced.`,
  });

  await resend.emails.send({
    from,
    to: email,
    subject: `You're on the list — ${org.name}`,
    text:
      `Thanks for your interest in ${org.name}.\n\n` +
      `We'll email you once when the next run of Spotlight Connects dates is ` +
      `announced. Nothing else.\n\n— ${org.name}`,
  });

  return { sent: true };
}

export async function sendInquiryEmails(inq: InquiryInput): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL || `${org.name} <${org.contactEmail}>`;
  const to = process.env.CONTACT_FORWARD_TO;

  if (!apiKey || !to) {
    console.warn("[email] Resend not configured — skipping email send.");
    return { sent: false };
  }

  const resend = new Resend(apiKey);

  // 1) Notification to the organization team
  await resend.emails.send({
    from,
    to,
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

  // 2) Confirmation to the submitter
  await resend.emails.send({
    from,
    to: inq.email,
    subject: `Thanks for reaching out to ${org.name}`,
    text:
      `Hi ${inq.name},\n\n` +
      `Thank you for your interest in ${org.name}. Our team has received your ` +
      `"${inq.interest_type}" inquiry and will follow up soon.\n\n— ${org.name}`,
  });

  return { sent: true };
}
