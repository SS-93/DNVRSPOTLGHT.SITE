import { inquirySchema } from "@/lib/schemas/inquiry";

/**
 * Persisted shape of an inquiry. Matches the live `inquiries` insert contract,
 * which must not change (see AGENT_BRIEF.CMS.md §3.1).
 */
export interface InquiryInput {
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  interest_type: string;
  message?: string;
  source_page?: string;
  consent_to_contact?: boolean;
}

type ValidationResult =
  | { ok: true; value: InquiryInput }
  | { ok: false; error: string };

/** Validate + normalise a raw request body into an InquiryInput (zod-backed). */
export function validateInquiry(body: unknown): ValidationResult {
  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request body" };
  }
  // Strip the anti-abuse fields; they're never persisted.
  const { turnstileToken: _t, company_website: _h, ...value } = parsed.data;
  void _t;
  void _h;
  return { ok: true, value };
}
