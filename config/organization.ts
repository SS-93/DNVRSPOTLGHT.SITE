// ─────────────────────────────────────────────────────────────
// White-Label Organization Contract
// A new organization deploys this template by editing THIS FILE only —
// never application logic. Denver Spotlight is deployment #001.
// ─────────────────────────────────────────────────────────────

export type FormType =
  | "sponsor"
  | "vendor"
  | "volunteer"
  | "paparazzi"
  | "performer"
  | "contact"
  | "artist-fund";

export interface NavItem {
  label: string;
  href: string;
  /** Second-level items. Rendered as a desktop dropdown and an expanded
   *  group in the mobile drawer. A parent href is always itself a real page. */
  children?: NavItem[];
  /** Page isn't ready for visitors yet (no real route, or a staff/dev-only
   *  tool). Shows in local dev so the team can review it; hidden from every
   *  deployed build (`npm run build` / Vercel preview & production) by
   *  `visibleNav()` below. Flip it off the day the real page ships. */
  preview?: boolean;
}

/** `false` on every deployed build (Vercel inlines NODE_ENV at build time for
 *  both server and client bundles), `true` under `next dev`. */
const SHOW_PREVIEW_NAV = process.env.NODE_ENV !== "production";

/** Recursively drops `preview` items (and empty parents left behind) unless
 *  running locally. Use this instead of reading `org.nav` directly anywhere
 *  a menu is rendered. */
export function visibleNav(items: NavItem[]): NavItem[] {
  if (SHOW_PREVIEW_NAV) return items;
  return items
    .filter((item) => !item.preview)
    .map((item) => (item.children ? { ...item, children: visibleNav(item.children) } : item));
}

export interface OrganizationConfig {
  /** Stable id — also used as the Buckets tenant/project id. */
  id: string;
  name: string;
  domain: string;
  /** Sending identity for transactional email. MUST stay on a domain verified
   *  with the email provider — this is the Resend `from`, not a display value. */
  contactEmail: string;
  /** Address shown to the public on the Contact page. May differ from the
   *  sending identity (e.g. an org's existing inbox). */
  publicEmail: string;
  /** Where form submissions are delivered. CONTACT_FORWARD_TO overrides it
   *  per environment; this is the fallback so a missing env var never drops
   *  a submission on the floor. */
  teamInbox: string;
  tagline: string;
  description: string;

  /** Brand tokens. Source of truth for theming lives in app/globals.css
   *  (@theme); these mirror them for reference / future runtime theming. */
  theme: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    cardSurface: string;
    heroGradient: string;
  };

  fonts: { heading: string; ui: string; impact: string };

  logos: {
    primary: string;
    secondary: string;
    /** Dark-background variant sampled by the hero particle field. The GPU
     *  shader reads RGB only, so a transparent/black-ink logo must be
     *  pre-composited onto a dark background with light ink. */
    particleSource: string;
  };

  /** Non-logo media assets. All optional — a deployment with none of these
   *  simply renders without the section that uses it. */
  media: {
    /** Muted/looping promo clip shown on the homepage. */
    featuredVideo?: string;
    /** Vertical (9:16) clip that fills the hero's right column. Omit and the
     *  hero renders as type on black — the layout does not depend on it. */
    heroVideo?: string;
    /** First-frame still. Paints as the LCP element so the hero isn't blank
     *  while the video loads, and stands in wholesale under reduced motion. */
    heroPoster?: string;
  };

  nav: NavItem[];
  socials: NavItem[];

  /** Which interest forms this deployment exposes. */
  forms: FormType[];

  /** Buckets ecosystem integration — opt-in per deployment.
   *  Phase 1 keeps everything off: the site runs on Supabase + Resend only.
   *  Flipping a flag reveals the corresponding Phase 2/3 capability. */
  buckets: {
    enabled: boolean;
    passport: boolean;
    concierto: boolean;
    treasury: boolean;
    coliseum: boolean;
    mediaId: boolean;
  };
}

export const org: OrganizationConfig = {
  id: "denver-spotlight",
  name: "Denver Spotlight",
  domain: "denverspotlight.org",
  contactEmail: "info@denverspotlight.org",
  publicEmail: "dnvrspotlight@gmail.com",
  teamInbox: "dnvrspotlight@gmail.com",
  tagline: "The Creative Pulse",
  description:
    "Illuminating the artists, innovators, and cultural leaders of Denver's vibrant community — recognition, events, culture, connection.",

  theme: {
    primary: "#D50AE7",
    secondary: "#D9D9D9",
    background: "#000000",
    surface: "#09090B",
    cardSurface: "#121218",
    heroGradient: "linear-gradient(135deg, #9B00FF 0%, #D50AE7 50%, #FF4AF2 100%)",
  },

  fonts: { heading: "Baloo 2", ui: "Inter", impact: "Anton" },

  logos: {
    primary: "/LOGOS/denver-spotlight-logo.png",
    secondary: "/LOGOS/spotlight-connects-logo-2.png",
    particleSource: "/LOGOS/spotlight-connects-particle-strip.png",
  },

  media: {
    featuredVideo: "/videos/spotlight-connects-headliners.mp4",
    // 6.6s seamless loop cut from the undated live footage in the three
    // headliner promos. The full promos can't be used here: their middle and
    // end sections are flyer cards with "THURSDAY JUNE 18 · CLUB VINYL
    // ROOFTOP · RSVP NOW" burned in, which is both past and contradicts the
    // next-show card sitting beside it.
    heroVideo: "/videos/hero-loop.mp4",
    heroPoster: "/videos/hero-poster.jpg",
  },

  // Drives the single site menu (components/site/SiteMenu.tsx, AGENTS.awards
  // L3). Only routes that exist today. "Extras" parks pages that aren't sorted
  // into the IA yet; its parent href is a real hub page (/extras) that lists
  // the same children. Awards sub-links are added here as those routes ship.
  nav: [
    {
      label: "About",
      href: "/about",
      children: [
        { label: "Meet the Team", href: "/about/team" },
        { label: "FAQ", href: "/faq" },
      ],
    },
    {
      label: "Events",
      href: "/events",
      children: [
        { label: "Denver Spotlight Awards", href: "/events/awards" },
        { label: "Spotlight Connects", href: "/events/spotlight-connects" },
      ],
    },
    {
      label: "Awards",
      href: "/events/awards",
      children: [
        { label: "Submit a Category", href: "/awards/suggest" },
        { label: "Nominate", href: "/awards/nominate" },
        { label: "Vote", href: "/vote" },
        { label: "Check My Nomination", href: "/awards/status" },
      ],
    },
    {
      label: "Get Involved",
      href: "/get-involved",
      children: [
        { label: "Sponsors", href: "/get-involved/sponsors" },
        { label: "Vendors", href: "/get-involved/vendors" },
        { label: "Volunteers", href: "/get-involved/volunteers" },
        { label: "Paparazzi", href: "/get-involved/paparazzi" },
        { label: "Performers", href: "/get-involved/performers" },
        { label: "Donate", href: "/donate" },
      ],
    },
    { label: "Contact", href: "/contact" },
    {
      label: "Extras",
      href: "/extras",
      // Holding pen (L3): every page being brought in, unsorted. Items with a
      // real route ship online now; everything else is `preview: true` — it
      // renders in local dev (so the team can review it) but `visibleNav()`
      // drops it from every deployed build until its real page exists. Move
      // the item out of here (and drop `preview`) the day it ships.
      children: [
        { label: "Hall of Fame", href: "/awards/hall-of-fame" },
        { label: "Cultural Zine", href: "/zine" },
        { label: "Playlists", href: "/playlists" },
        { label: "Artist Fund", href: "/artist-fund" },
        { label: "Gallery", href: "/gallery" },
        { label: "Awards Home", href: "/wf/home", preview: true },
        { label: "Award Categories", href: "/wf/awards/categories", preview: true },
        { label: "Choose Your Path", href: "/wf/awards/start", preview: true },
        { label: "Nominees", href: "/wf/awards/nominees", preview: true },
        { label: "Results", href: "/wf/awards/results", preview: true },
        { label: "Press", href: "/wf/press", preview: true },
        { label: "Voting Rules", href: "/wf/legal/voting-rules", preview: true },
        { label: "Privacy", href: "/wf/legal/privacy", preview: true },
        { label: "Backstage (Staff)", href: "/wf/backstage", preview: true },
        { label: "All Wireframes", href: "/wf", preview: true },
      ],
    },
  ],

  socials: [
    { label: "Instagram", href: "https://instagram.com/dnvrspotlight" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/denver-spotlight/" },
  ],

  forms: ["sponsor", "vendor", "volunteer", "paparazzi", "performer", "contact", "artist-fund"],

  buckets: {
    enabled: false,
    passport: false,
    concierto: false,
    treasury: false,
    coliseum: false,
    mediaId: false,
  },
};
