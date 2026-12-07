export type DonationPlatform =
  | "cashapp"
  | "paypal"
  | "venmo"
  | "zelle"
  | "stripe"
  | "givebutter"
  | "gofundme"
  | "custom";

export interface DonationPortal {
  id: string;
  platform: DonationPlatform;
  label: string;
  url: string;
  handle?: string;
  note?: string;
  qrImageUrl?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface DonatePageConfig {
  isPublished: boolean;
  eyebrow: string;
  headline: string;
  story: string;
  impactPoints: string[];
  goalNote?: string;
  transparencyNote?: string;
  portals: DonationPortal[];
}

export const DONATION_PLATFORM_LABELS: Record<DonationPlatform, string> = {
  cashapp: "Cash App",
  paypal: "PayPal",
  venmo: "Venmo",
  zelle: "Zelle",
  stripe: "Card / Stripe",
  givebutter: "Givebutter / Zeffy",
  gofundme: "GoFundMe",
  custom: "Custom Portal",
};

export const DEFAULT_DONATE_CONFIG: DonatePageConfig = {
  isPublished: false,
  eyebrow: "Support Denver Culture",
  headline: "Invest in Denver’s Creative Pulse",
  story:
    "Every contribution directly fuels independent Colorado artists, free community programming, Spotlight Connects stages, and the annual Denver Spotlight Awards.",
  impactPoints: [
    "Direct micro-grants and production stipends for local musicians, visual artists, and creatives",
    "Accessible, community-first live showcases and awards ceremonies across Denver",
    "Youth workshops, media documentation, and editorial spotlights via The Cultural Zine",
  ],
  goalNote: "100% community-powered programming across Denver.",
  transparencyNote:
    "Choose your preferred giving portal below. For sponsorship packages or in-kind partnerships, reach out through our Sponsors page.",
  portals: [],
};

export function normalizeDonateConfig(raw: unknown): DonatePageConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_DONATE_CONFIG;
  const obj = raw as Record<string, unknown>;
  return {
    isPublished: typeof obj.isPublished === "boolean" ? obj.isPublished : false,
    eyebrow:
      typeof obj.eyebrow === "string" && obj.eyebrow.trim()
        ? obj.eyebrow.trim()
        : DEFAULT_DONATE_CONFIG.eyebrow,
    headline:
      typeof obj.headline === "string" && obj.headline.trim()
        ? obj.headline.trim()
        : DEFAULT_DONATE_CONFIG.headline,
    story:
      typeof obj.story === "string" && obj.story.trim()
        ? obj.story.trim()
        : DEFAULT_DONATE_CONFIG.story,
    impactPoints: Array.isArray(obj.impactPoints)
      ? obj.impactPoints.map((p) => String(p).trim()).filter(Boolean)
      : DEFAULT_DONATE_CONFIG.impactPoints,
    goalNote:
      typeof obj.goalNote === "string" ? obj.goalNote.trim() : DEFAULT_DONATE_CONFIG.goalNote,
    transparencyNote:
      typeof obj.transparencyNote === "string"
        ? obj.transparencyNote.trim()
        : DEFAULT_DONATE_CONFIG.transparencyNote,
    portals: Array.isArray(obj.portals) ? (obj.portals as DonationPortal[]) : [],
  };
}
