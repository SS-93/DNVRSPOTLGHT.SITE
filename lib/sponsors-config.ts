export type SponsorTier = "presenting" | "gold" | "silver" | "community" | "media";

export interface SponsorItem {
  id: string;
  name: string;
  tier: SponsorTier;
  logoUrl?: string;
  bannerUrl?: string;
  websiteUrl?: string;
  description?: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt?: string;
}

export interface SponsorsCmsConfig {
  headline: string;
  intro: string;
  deckUrl?: string;
  sponsors: SponsorItem[];
}

export const SPONSOR_TIER_LABELS: Record<SponsorTier, string> = {
  presenting: "Presenting Sponsor",
  gold: "Gold Partner",
  silver: "Silver Partner",
  community: "Community Partner",
  media: "Media Partner",
};

export const SPONSOR_TIER_ORDER: SponsorTier[] = [
  "presenting",
  "gold",
  "silver",
  "community",
  "media",
];

export const DEFAULT_SPONSORS_CMS: SponsorsCmsConfig = {
  headline: "Sponsors & Cultural Partners",
  intro:
    "Denver Spotlight is powered by visionary brands, local venues, and community leaders investing directly in Colorado's creative ecosystem.",
  deckUrl: "",
  sponsors: [],
};

export function normalizeSponsorsCms(raw: unknown): SponsorsCmsConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_SPONSORS_CMS;
  const obj = raw as Record<string, unknown>;
  return {
    headline:
      typeof obj.headline === "string" && obj.headline.trim()
        ? obj.headline.trim()
        : DEFAULT_SPONSORS_CMS.headline,
    intro:
      typeof obj.intro === "string" && obj.intro.trim()
        ? obj.intro.trim()
        : DEFAULT_SPONSORS_CMS.intro,
    deckUrl: typeof obj.deckUrl === "string" ? obj.deckUrl.trim() : "",
    sponsors: Array.isArray(obj.sponsors) ? (obj.sponsors as SponsorItem[]) : [],
  };
}
