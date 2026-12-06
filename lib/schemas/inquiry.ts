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

export const PERFORMER_TYPES = [
  "Singer",
  "Rapper",
  "DJ",
  "Band",
  "Poet",
  "Comedian",
  "Dancer",
  "Other",
] as const;

export type PerformerType = (typeof PERFORMER_TYPES)[number];

export const MUSIC_CLEAN_OPTIONS = ["Yes", "No"] as const;
export type MusicCleanOption = (typeof MUSIC_CLEAN_OPTIONS)[number];

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : undefined));

export const performerDetailsSchema = z.object({
  artist_name: z.string().trim().min(1, "Artist / stage name or team name is required").max(160),
  instagram: z.string().trim().min(1, "Instagram handle is required").max(120),
  epk_bio: z.string().trim().min(1, "EPK link or artist bio is required").max(4000),
  music_clean: z.enum(MUSIC_CLEAN_OPTIONS, {
    message: "Please indicate whether your music is clean",
  }),
  performer_type: z.enum(PERFORMER_TYPES, {
    message: "Please select a type of performer",
  }),
  performance_video: z
    .string()
    .trim()
    .min(1, "Link to a performance video is required")
    .max(500)
    .refine(
      (v) => {
        try {
          const url = new URL(v);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Please enter a valid performance video URL (https://...)" },
    ),
  additional_info: optionalText(3000),
});

export type PerformerDetails = z.infer<typeof performerDetailsSchema>;

/** Shared anti-abuse fields every public form posts alongside its data. */
export const antiAbuseFields = {
  turnstileToken: z.string().max(2048).optional(),
  /** Honeypot — must be empty. See HONEYPOT_FIELD in lib/server/guard.ts. */
  company_website: z.string().max(200).optional(),
};

export const inquirySchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(120),
    email: z.email("A valid email is required").trim().max(254),
    phone: optionalText(40),
    organization: optionalText(160),
    interest_type: z.enum(FORM_TYPES, { message: "Choose an interest type" }),
    message: optionalText(4000),
    source_page: optionalText(200),
    consent_to_contact: z.boolean().optional().default(false),
    performer_details: performerDetailsSchema.optional(),
    ...antiAbuseFields,
  })
  .superRefine((data, ctx) => {
    const isPerformerSubmission =
      data.source_page === "/get-involved/performers" || Boolean(data.performer_details);

    if (isPerformerSubmission) {
      if (!data.phone) {
        ctx.addIssue({
          code: "custom",
          path: ["phone"],
          message: "Phone number is required",
        });
      }
      if (!data.performer_details) {
        ctx.addIssue({
          code: "custom",
          path: ["performer_details"],
          message: "Performer details are required",
        });
      }
    }
  });

export type InquiryRequest = z.infer<typeof inquirySchema>;

export const subscribeSchema = z.object({
  email: z.email("Enter a valid email address").trim().max(254),
  ...antiAbuseFields,
});
