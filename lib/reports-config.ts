export type ReportDatasetKey =
  | "submissions"
  | "categories"
  | "category_suggestions"
  | "inquiries_performers"
  | "signups_emails"
  | "all_users";

export interface ReportColumnDef {
  key: string;
  label: string;
  width?: number;
}

export interface ReportDatasetDef {
  key: ReportDatasetKey;
  sheetName: string;
  title: string;
  description: string;
  columns: ReportColumnDef[];
}

export const REPORT_DATASETS: ReportDatasetDef[] = [
  {
    key: "submissions",
    sheetName: "Submissions",
    title: "Awards Submissions (All Form Fields)",
    description:
      "Every artist/creator submission with full form fields, IG handle, portfolio links, categories, bio, and submitter contact details.",
    columns: [
      { key: "id", label: "Submission ID", width: 22 },
      { key: "status", label: "Status", width: 14 },
      { key: "candidate_name", label: "Artist / Creator Name", width: 26 },
      { key: "pronouns", label: "Pronouns", width: 14 },
      { key: "discipline", label: "Primary Discipline", width: 22 },
      { key: "city", label: "City / Neighborhood", width: 20 },
      { key: "instagram", label: "Instagram Handle", width: 24 },
      { key: "website", label: "Website / Portfolio", width: 28 },
      { key: "music_video", label: "Music Video / Reel", width: 28 },
      { key: "epk", label: "EPK / Press Kit", width: 28 },
      { key: "spotify", label: "Spotify", width: 26 },
      { key: "tiktok", label: "TikTok", width: 22 },
      { key: "categories", label: "Submitted Categories", width: 40 },
      { key: "category_count", label: "Category Count", width: 15 },
      { key: "bio", label: "Artist Bio", width: 44 },
      { key: "public_note", label: "Public Statement / Note", width: 40 },
      { key: "photo_url", label: "Press Photo URL", width: 32 },
      { key: "submitter_name", label: "Submitter Name", width: 22 },
      { key: "submitter_email", label: "Submitter Email", width: 28 },
      { key: "submitter_phone", label: "Submitter Phone", width: 18 },
      { key: "submitted_at", label: "Submitted At", width: 22 },
    ],
  },
  {
    key: "categories",
    sheetName: "Categories",
    title: "Award Categories & Counts",
    description: "All official categories, group tags, open/closed status, URL slugs, and live submission tallies.",
    columns: [
      { key: "name", label: "Category Name", width: 32 },
      { key: "group_tag", label: "Group Tag", width: 20 },
      { key: "is_open", label: "Open for Submissions", width: 20 },
      { key: "sort_order", label: "Display Order", width: 14 },
      { key: "submission_count", label: "Total Submissions", width: 18 },
      { key: "slug", label: "URL Path", width: 28 },
      { key: "description", label: "Description", width: 44 },
      { key: "eligibility", label: "Eligibility Notes", width: 34 },
    ],
  },
  {
    key: "category_suggestions",
    sheetName: "Category Suggestions",
    title: "Community Category Suggestions",
    description: "Every proposed new category submitted through /awards/suggest.",
    columns: [
      { key: "name", label: "Submitter Name", width: 24 },
      { key: "email", label: "Submitter Email", width: 28 },
      { key: "message", label: "Proposal & Rationale", width: 52 },
      { key: "status", label: "Status", width: 14 },
      { key: "created_at", label: "Submitted At", width: 22 },
    ],
  },
  {
    key: "inquiries_performers",
    sheetName: "Inquiries & Performers",
    title: "Performers, Sponsors & Form Inquiries",
    description:
      "Performer applications, sponsor/vendor/volunteer/media inquiries, Artist Fund, and general Contact submissions with all fields.",
    columns: [
      { key: "interest_type", label: "Form / Track", width: 20 },
      { key: "name", label: "Contact Name", width: 24 },
      { key: "email", label: "Email", width: 28 },
      { key: "phone", label: "Phone", width: 18 },
      { key: "organization", label: "Organization / Act", width: 24 },
      { key: "message", label: "Full Form Fields / Message", width: 56 },
      { key: "source_page", label: "Source Page", width: 24 },
      { key: "consent_to_contact", label: "Consent to Contact", width: 18 },
      { key: "status", label: "Status", width: 14 },
      { key: "created_at", label: "Submitted At", width: 22 },
    ],
  },
  {
    key: "signups_emails",
    sheetName: "Signups & Waitlists",
    title: "Email Signups, Waitlists & Playlist Pitches",
    description: "Newsletter signups, Hall of Fame early-access notify requests, Donate notify signups, and Spotify music pitches.",
    columns: [
      { key: "interest_type", label: "Signup Source", width: 24 },
      { key: "name", label: "Name", width: 24 },
      { key: "email", label: "Email", width: 30 },
      { key: "source_page", label: "Page URL", width: 24 },
      { key: "message", label: "Details / Pitch", width: 46 },
      { key: "created_at", label: "Signed Up At", width: 22 },
    ],
  },
  {
    key: "all_users",
    sheetName: "All Users & Emails",
    title: "Master Users & Signups Directory",
    description: "Deduplicated contact directory combining every submitter, inquiry, performer, and email signup.",
    columns: [
      { key: "email", label: "Email", width: 30 },
      { key: "name", label: "Display Name", width: 24 },
      { key: "phone", label: "Phone", width: 18 },
      { key: "activities", label: "Activities / Forms Used", width: 36 },
      { key: "submission_count", label: "Submissions", width: 14 },
      { key: "inquiry_count", label: "Inquiries / Signups", width: 18 },
      { key: "first_seen", label: "First Seen", width: 22 },
    ],
  },
];

export const REPORT_DATASET_MAP: Record<ReportDatasetKey, ReportDatasetDef> = Object.fromEntries(
  REPORT_DATASETS.map((d) => [d.key, d]),
) as Record<ReportDatasetKey, ReportDatasetDef>;
