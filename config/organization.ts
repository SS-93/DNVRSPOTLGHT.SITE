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
  publicEmail: "Dnvrspotlightllc@gmail.com",
  tagline: "The Creative Pulse",
  description:
    "Illuminating the artists, innovators, and cultural leaders of Denver's vibrant community — recognition, events, culture, connection.",

  theme: {
    primary: "#E000FF",
    secondary: "#D9D9D9",
    background: "#000000",
    surface: "#09090B",
    cardSurface: "#121218",
    heroGradient: "linear-gradient(135deg, #9B00FF 0%, #E000FF 50%, #FF4AF2 100%)",
  },

  fonts: { heading: "Cinzel", ui: "Inter", impact: "Anton" },

  logos: {
    primary: "/LOGOS/denver-spotlight-logo.png",
    secondary: "/LOGOS/spotlight-connects-logo-2.png",
    particleSource: "/LOGOS/spotlight-connects-particle.png",
  },

  // Mirrors the client's site brief IA: two nested sections, four top-level.
  nav: [
    { label: "About", href: "/about" },
    {
      label: "Events",
      href: "/events",
      children: [
        { label: "Denver Spotlight Awards", href: "/events/awards" },
        { label: "Spotlight Connects", href: "/events/spotlight-connects" },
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
        { label: "Artist Fund", href: "/artist-fund" },
      ],
    },
    { label: "Contact", href: "/contact" },
  ],

  socials: [
    { label: "Instagram", href: "https://instagram.com/dnvrspotlight" },
    { label: "Spotlight Connects", href: "https://instagram.com/spotlightconnects" },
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
