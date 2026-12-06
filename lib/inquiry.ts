import { inquirySchema, type PerformerDetails } from "@/lib/schemas/inquiry";

export type { PerformerDetails };

export interface InquiryInput {
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  interest_type: string;
  message?: string;
  source_page?: string;
  consent_to_contact?: boolean;
  performer_details?: PerformerDetails;
}

type ValidationResult =
  | { ok: true; value: InquiryInput }
  | { ok: false; error: string };

/** Format structured performer fields into a clean readable summary for inquiries.message. */
export function formatPerformerMessage(details: PerformerDetails): string {
  const lines = [
    `Artist / Stage / Team Name: ${details.artist_name}`,
    `Type of Performer: ${details.performer_type}`,
    `Instagram Handle: ${details.instagram}`,
    `Clean Music (no profanity/explicit language): ${details.music_clean}`,
    `Performance Video: ${details.performance_video}`,
    `EPK Link / Artist Bio:\n${details.epk_bio}`,
  ];
  if (details.additional_info) {
    lines.push(`Additional Links / Information:\n${details.additional_info}`);
  }
  return lines.join("\n\n");
}

/** Validate + normalize a raw request body into an InquiryInput. */
export function validateInquiry(body: unknown): ValidationResult {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request body" };
  const b = body as Record<string, unknown>;

  const normalized: Record<string, unknown> = {
    name: typeof b.name === "string" ? b.name : String(b.name ?? ""),
    email: typeof b.email === "string" ? b.email : String(b.email ?? ""),
    phone: b.phone ?? undefined,
    organization: b.organization ?? undefined,
    interest_type: typeof b.interest_type === "string" ? b.interest_type : String(b.interest_type ?? ""),
    message: b.message ?? undefined,
    source_page: b.source_page ?? undefined,
    consent_to_contact: Boolean(b.consent_to_contact),
    turnstileToken: typeof b.turnstileToken === "string" ? b.turnstileToken : undefined,
    company_website: typeof b.company_website === "string" ? b.company_website : undefined,
    performer_details: b.performer_details ?? undefined,
  };

  const parsed = inquirySchema.safeParse(normalized);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message ?? "Please check all required fields and try again." };
  }

  const data = parsed.data;
  const performerDetails = data.performer_details;

  return {
    ok: true,
    value: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      organization: performerDetails ? performerDetails.artist_name : data.organization,
      interest_type: data.interest_type,
      message: performerDetails ? formatPerformerMessage(performerDetails) : data.message,
      source_page: data.source_page,
      consent_to_contact: data.consent_to_contact,
      performer_details: performerDetails,
    },
  };
}
