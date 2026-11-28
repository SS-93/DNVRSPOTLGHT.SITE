import { z } from "zod";
import type { FormType } from "@/config/organization";

/** Runtime allowlist mirroring the `FormType` union in config/organization.ts. */
export const FORM_TYPES = [
  "sponsor",
  "vendor",
  "volunteer",
  "paparazzi",
  "performer",
  "contact",
  "artist-fund",
] as const satisfies readonly FormType[];

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Shared anti-abuse fields every public form posts alongside its data. */
export const antiAbuseFields = {
  turnstileToken: z.string().max(2048).optional(),
  /** Honeypot — must be empty. See HONEYPOT_FIELD in lib/server/guard.ts. */
  company_website: z.string().max(200).optional(),
};

export const inquirySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.email("A valid email is required").trim().max(254),
  phone: optionalText(40),
  organization: optionalText(160),
  interest_type: z.enum(FORM_TYPES, { message: "Choose an interest type" }),
  message: optionalText(4000),
  source_page: optionalText(200),
  consent_to_contact: z.boolean().optional().default(false),
  ...antiAbuseFields,
});

export type InquiryRequest = z.infer<typeof inquirySchema>;

export const subscribeSchema = z.object({
  email: z.email("Enter a valid email address").trim().max(254),
  ...antiAbuseFields,
});
