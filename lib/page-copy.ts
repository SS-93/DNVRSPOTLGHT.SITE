export type EditablePageKey =
  | "zine"
  | "home"
  | "gallery"
  | "nominate"
  | "suggest"
  | "hall_of_fame"
  | "awards"
  | "events"
  | "playlists"
  | "donate"
  | "get_involved"
  | "contact"
  | "extras"
  | "about"
  | "faq";

export interface PageCopyEntry {
  eyebrow: string;
  title: string;
  description: string;
}

export interface EditablePageDef {
  key: EditablePageKey;
  label: string;
  route: string;
  defaults: PageCopyEntry;
}

export const EDITABLE_PAGES: EditablePageDef[] = [
  {
    key: "zine",
    label: "Cultural Zine",
    route: "/zine",
    defaults: {
      eyebrow: "Denver Spotlight Publications",
      title: "The Cultural Zine",
      description:
        "Independent editorial retrospectives, visual chronicles, and artist essays honoring the people and rooms shaping Denver culture.",
    },
  },
  {
    key: "home",
    label: "Home Hero",
    route: "/",
    defaults: {
      eyebrow: "Denver Spotlight presents",
      title: "Denver Spotlight Awards",
      description:
        "Celebrating the artists, musicians, creatives, venues, and cultural leaders shaping Denver.",
    },
  },
  {
    key: "gallery",
    label: "Event Gallery",
    route: "/gallery",
    defaults: {
      eyebrow: "Visual Archives",
      title: "The Event Gallery",
      description:
        "Moments from Denver Spotlight ceremonies, monthly showcases, and behind-the-scenes community gatherings.",
    },
  },
  {
    key: "nominate",
    label: "Awards Submission Form",
    route: "/awards/nominate",
    defaults: {
      eyebrow: "4th Annual Denver Spotlight Awards",
      title: "Artist & Creator Submission",
      description:
        "Celebrate the individuals and collectives shaping Denver’s creative culture. Every submission is reviewed under uniform guidelines by our committee.",
    },
  },
  {
    key: "suggest",
    label: "Submit a Category Form",
    route: "/awards/suggest",
    defaults: {
      eyebrow: "4th Annual Denver Spotlight Awards",
      title: "Submit a Category",
      description:
        "Think our awards are missing an important discipline or community distinction? Propose a category and tell us why Denver needs it.",
    },
  },
  {
    key: "hall_of_fame",
    label: "Hall of Fame",
    route: "/awards/hall-of-fame",
    defaults: {
      eyebrow: "Denver Spotlight Legacy",
      title: "Hall of Fame",
      description:
        "Celebrating past Denver Spotlight Awards winners and cultural pioneers.",
    },
  },
  {
    key: "awards",
    label: "Denver Spotlight Awards Info",
    route: "/events/awards",
    defaults: {
      eyebrow: "The 4th Annual",
      title: "Denver Spotlight Awards",
      description:
        "Denver's annual celebration honoring the city's artists, musicians, creatives, venues, and community leaders.",
    },
  },
  {
    key: "events",
    label: "Events Hub",
    route: "/events",
    defaults: {
      eyebrow: "Events",
      title: "Events & Ceremonies",
      description:
        "Annual ceremonies, monthly live showcases, and community nights across Denver.",
    },
  },
  {
    key: "playlists",
    label: "Spotlight Spotify Playlists",
    route: "/playlists",
    defaults: {
      eyebrow: "Extras · Sound of Denver",
      title: "Spotlight Spotify Playlists",
      description:
        "Curated rotations featuring Denver artists, past honorees, and emerging local voices.",
    },
  },
  {
    key: "donate",
    label: "Donate / Support",
    route: "/donate",
    defaults: {
      eyebrow: "Community Support",
      title: "Support Denver Spotlight",
      description:
        "Your contribution directly fuels independent artists, live showcases, and community programming across Denver.",
    },
  },
  {
    key: "get_involved",
    label: "Get Involved Hub",
    route: "/get-involved",
    defaults: {
      eyebrow: "Get Involved",
      title: "Join the Movement",
      description:
        "Perform, sponsor, vend, volunteer, or cover Denver Spotlight events as press and media.",
    },
  },
  {
    key: "contact",
    label: "Contact",
    route: "/contact",
    defaults: {
      eyebrow: "Contact",
      title: "Get in Touch",
      description:
        "Questions about submissions, sponsorships, press, or upcoming showcases? Reach out to our team.",
    },
  },
  {
    key: "extras",
    label: "Extras Hub",
    route: "/extras",
    defaults: {
      eyebrow: "Extras",
      title: "Zine, Playlists & Archives",
      description:
        "Explore the Cultural Zine, official Spotify playlists, event photography, and community initiatives.",
    },
  },
  {
    key: "about",
    label: "About",
    route: "/about",
    defaults: {
      eyebrow: "Denver Spotlight",
      title: "About Denver Spotlight",
      description:
        "A community-driven platform amplifying Denver's artists, creatives, venues, and cultural architects.",
    },
  },
  {
    key: "faq",
    label: "FAQ",
    route: "/faq",
    defaults: {
      eyebrow: "Denver Spotlight · Answers",
      title: "Frequently Asked Questions",
      description:
        "Everything you need to know about attending Denver Spotlight events, performing, submitting for the Awards, and partnering with our community.",
    },
  },
];

export const EDITABLE_PAGE_MAP: Record<EditablePageKey, EditablePageDef> = Object.fromEntries(
  EDITABLE_PAGES.map((p) => [p.key, p]),
) as Record<EditablePageKey, EditablePageDef>;

export function normalizePageCopyMap(raw: unknown): Record<EditablePageKey, PageCopyEntry> {
  const input = (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}) ?? {};
  const result = {} as Record<EditablePageKey, PageCopyEntry>;

  for (const def of EDITABLE_PAGES) {
    const entry =
      input[def.key] && typeof input[def.key] === "object"
        ? (input[def.key] as Partial<PageCopyEntry>)
        : {};
    result[def.key] = {
      eyebrow:
        typeof entry.eyebrow === "string" && entry.eyebrow.trim()
          ? entry.eyebrow.trim()
          : def.defaults.eyebrow,
      title:
        typeof entry.title === "string" && entry.title.trim()
          ? entry.title.trim()
          : def.defaults.title,
      description:
        typeof entry.description === "string" && entry.description.trim()
          ? entry.description.trim()
          : def.defaults.description,
    };
  }
  return result;
}
