import type { NavItem } from "@/config/organization";

/**
 * Wireframe route registry (AGENTS.awards §7). Single source for:
 *  - the /wf index (site map),
 *  - the "WIREFRAME · <page> · W#" top bar (matched by pathname),
 *  - the wireframe hamburger nav below.
 *
 * `pattern` may contain [param] segments; `href` is the sample URL to open.
 * `final` is the production route the wireframe stands in for.
 */
export interface WfRoute {
  id: string;
  name: string;
  pattern: string;
  href: string;
  final: string;
  purpose: string;
  area: "public" | "backstage" | "meta";
}

export const SAMPLE = {
  category: "artist-of-the-year",
  nominee: "marcus-delray",
  token: "st_9f2c-sample",
  nomination: "nom-0142",
} as const;

export const wfRoutes: WfRoute[] = [
  { id: "WF", name: "Wireframe index", pattern: "/wf", href: "/wf", final: "—", purpose: "Site map of every wireframe.", area: "meta" },

  { id: "W1", name: "Awards Home", pattern: "/wf/home", href: "/wf/home", final: "/", purpose: "Phase-aware awards homepage: hero, how it works, categories, nominees, countdown, sponsors.", area: "public" },
  { id: "W2", name: "Awards Hub", pattern: "/wf/awards", href: "/wf/awards", final: "/awards", purpose: "Story, season timeline, rules summary and the committee.", area: "public" },
  { id: "W2a", name: "Choose your path", pattern: "/wf/awards/start", href: "/wf/awards/start", final: "/ (hero chooser)", purpose: "Funnel fork: Submit a Category (left), Nominate (right), Submit to Perform (below).", area: "public" },
  { id: "W3", name: "Categories", pattern: "/wf/awards/categories", href: "/wf/awards/categories", final: "/awards/categories", purpose: "All award categories with eligibility blurbs.", area: "public" },
  { id: "W3", name: "Category detail", pattern: "/wf/awards/categories/[slug]", href: `/wf/awards/categories/${SAMPLE.category}`, final: "/awards/categories/[slug]", purpose: "One category: criteria, phase CTA, finalists when published.", area: "public" },
  { id: "W4", name: "Nominate", pattern: "/wf/awards/nominate", href: "/wf/awards/nominate", final: "/awards/nominate", purpose: "Verify → profile → categories → samples → review → submitted.", area: "public" },
  { id: "W4c", name: "Submit a Category", pattern: "/wf/awards/suggest", href: "/wf/awards/suggest", final: "/awards/suggest", purpose: "Path A: verify email, propose a category, review, done.", area: "public" },
  { id: "W5", name: "Candidate status (Lobby)", pattern: "/wf/lobby/status/[token]", href: `/wf/lobby/status/${SAMPLE.token}`, final: "/lobby/status/[token]", purpose: "Private status link: timeline, team note, per-category status, edit while allowed.", area: "public" },
  { id: "W6", name: "Lobby · Recover my link", pattern: "/wf/lobby", href: "/wf/lobby", final: "/lobby", purpose: "Check my nomination: re-send the private status link by email.", area: "public" },
  { id: "W7", name: "Nominees directory", pattern: "/wf/awards/nominees", href: "/wf/awards/nominees", final: "/awards/nominees", purpose: "Browse approved finalists by category.", area: "public" },
  { id: "W7", name: "Nominee profile", pattern: "/wf/awards/nominees/[slug]", href: `/wf/awards/nominees/${SAMPLE.nominee}`, final: "/awards/nominees/[slug]", purpose: "Finalist profile, work samples, share + vote CTA.", area: "public" },
  { id: "W8", name: "Ballot", pattern: "/wf/awards/vote", href: "/wf/awards/vote", final: "/awards/vote", purpose: "Verify email + SMS → category stepper → review → submit.", area: "public" },
  { id: "W9", name: "Vote confirmation", pattern: "/wf/awards/vote/done", href: "/wf/awards/vote/done", final: "/awards/vote/done", purpose: "Thanks, ballot summary, share, what's next.", area: "public" },
  { id: "W10", name: "Results / Hall of Fame", pattern: "/wf/awards/results", href: "/wf/awards/results", final: "/awards/results", purpose: "Winners by season; archive of past seasons.", area: "public" },
  { id: "W11", name: "Sponsors", pattern: "/wf/get-involved/sponsors", href: "/wf/get-involved/sponsors", final: "/get-involved/sponsors", purpose: "Packages, logo wall, application form (no payments).", area: "public" },
  { id: "W12", name: "Spotlight Connects", pattern: "/wf/events/spotlight-connects", href: "/wf/events/spotlight-connects", final: "/events/spotlight-connects", purpose: "Old homepage: facade hero, season bill, RSVP.", area: "public" },
  { id: "W13", name: "Gallery", pattern: "/wf/gallery", href: "/wf/gallery", final: "/gallery", purpose: "Approved event photos by event/season.", area: "public" },
  { id: "W14", name: "About", pattern: "/wf/about", href: "/wf/about", final: "/about", purpose: "Mission, team, what we do.", area: "public" },
  { id: "W14", name: "Contact", pattern: "/wf/contact", href: "/wf/contact", final: "/contact", purpose: "Inquiry form with type routing.", area: "public" },
  { id: "W14", name: "Get Involved", pattern: "/wf/get-involved", href: "/wf/get-involved", final: "/get-involved", purpose: "Hub for sponsor/vendor/volunteer/paparazzi/performer tracks.", area: "public" },
  { id: "W14", name: "Artist Fund", pattern: "/wf/artist-fund", href: "/wf/artist-fund", final: "/artist-fund", purpose: "Fund story, donate (soon), apply.", area: "public" },
  { id: "W14", name: "FAQ", pattern: "/wf/faq", href: "/wf/faq", final: "/faq", purpose: "Grouped FAQ: events, nominations, voting.", area: "public" },
  { id: "W14", name: "Press", pattern: "/wf/press", href: "/wf/press", final: "/press", purpose: "Press kit, logos, media contact.", area: "public" },
  { id: "W16", name: "Submit to Perform", pattern: "/wf/get-involved/perform", href: "/wf/get-involved/perform", final: "/get-involved/perform", purpose: "Path C: act, media, availability, review, done.", area: "public" },
  { id: "W15", name: "Voting rules", pattern: "/wf/legal/voting-rules", href: "/wf/legal/voting-rules", final: "/legal/voting-rules", purpose: "Official rules rendered from season rules.", area: "public" },
  { id: "W15", name: "Privacy", pattern: "/wf/legal/privacy", href: "/wf/legal/privacy", final: "/legal/privacy", purpose: "What we collect (email, phone, IP hash) and why.", area: "public" },

  { id: "B1", name: "Backstage · Sign in", pattern: "/wf/backstage/login", href: "/wf/backstage/login", final: "/backstage/login", purpose: "Invite-only magic-link sign in.", area: "backstage" },
  { id: "B2", name: "Backstage · Overview", pattern: "/wf/backstage", href: "/wf/backstage", final: "/backstage", purpose: "Stat tiles, phase switcher, to-do queue.", area: "backstage" },
  { id: "B3", name: "Backstage · Nominations", pattern: "/wf/backstage/nominations", href: "/wf/backstage/nominations", final: "/backstage/nominations", purpose: "Queue table: filters, bulk actions with reasons, expandable rows.", area: "backstage" },
  { id: "B3", name: "Backstage · Nomination detail", pattern: "/wf/backstage/nominations/[id]", href: `/wf/backstage/nominations/${SAMPLE.nomination}`, final: "/backstage/nominations/[id]", purpose: "Full review view: profile, categories, notes, history.", area: "backstage" },
  { id: "B4", name: "Backstage · Season & rules", pattern: "/wf/backstage/season", href: "/wf/backstage/season", final: "/backstage/season", purpose: "Phases + dates, categories CRUD, voting rules editor.", area: "backstage" },
  { id: "B5", name: "Backstage · Vote integrity", pattern: "/wf/backstage/integrity", href: "/wf/backstage/integrity", final: "/backstage/integrity", purpose: "Duplicate clusters, velocity spikes, void + recount.", area: "backstage" },
  { id: "B6", name: "Backstage · Inbox", pattern: "/wf/backstage/inbox", href: "/wf/backstage/inbox", final: "/backstage/inbox", purpose: "Inquiries from every public form.", area: "backstage" },
  { id: "B7", name: "Backstage · Content", pattern: "/wf/backstage/content", href: "/wf/backstage/content", final: "/backstage/content", purpose: "Content slots by page: draft → preview → publish.", area: "backstage" },
  { id: "B8", name: "Backstage · Media", pattern: "/wf/backstage/media", href: "/wf/backstage/media", final: "/backstage/media", purpose: "Upload, tag, approve photos/video.", area: "backstage" },
  { id: "B9", name: "Backstage · Sponsors", pattern: "/wf/backstage/sponsors", href: "/wf/backstage/sponsors", final: "/backstage/sponsors", purpose: "Packages editor, sponsor logos, applications.", area: "backstage" },
  { id: "B10", name: "Backstage · Team", pattern: "/wf/backstage/team", href: "/wf/backstage/team", final: "/backstage/team", purpose: "Invite staff, assign roles.", area: "backstage" },
  { id: "B10", name: "Backstage · Audit log", pattern: "/wf/backstage/audit", href: "/wf/backstage/audit", final: "/backstage/audit", purpose: "Every privileged action, filterable.", area: "backstage" },
];

/** Resolve a pathname to its registry entry ([param] segments match anything). */
export function matchWfRoute(pathname: string): WfRoute | undefined {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return wfRoutes.find((r) => {
    const re = new RegExp(`^${r.pattern.replace(/\[[^\]]+\]/g, "[^/]+")}$`);
    return re.test(clean);
  });
}

const link = (label: string, href: string): NavItem => ({ label, href });

/**
 * Wireframe hamburger nav — same SiteMenu component as the real site, fed a
 * separate tree that links every wireframe. The first groups are the curated
 * main IA; "Extras" is DERIVED: every public wfRoute not already linked above
 * (incl. the sample detail pages), so a new route can never be orphaned from
 * the menu. Mirrors org.nav's Extras ("put all the pages there"). Backstage
 * lists every backstage wfRoute.
 */
const curated: NavItem[] = [
  {
    label: "Awards",
    href: "/wf/awards",
    children: [
      link("Awards Home (W1)", "/wf/home"),
      link("Choose your path", "/wf/awards/start"),
      link("Submit a Category", "/wf/awards/suggest"),
      link("Categories", "/wf/awards/categories"),
      link("Nominate", "/wf/awards/nominate"),
      link("Nominees", "/wf/awards/nominees"),
      link("Vote", "/wf/awards/vote"),
      link("Results", "/wf/awards/results"),
    ],
  },
  {
    label: "Get Involved",
    href: "/wf/get-involved",
    children: [link("Sponsors", "/wf/get-involved/sponsors"), link("Submit to Perform", "/wf/get-involved/perform")],
  },
  link("About", "/wf/about"),
  link("Contact", "/wf/contact"),
];

const curatedHrefs = new Set(
  curated.flatMap((n) => [n.href, ...(n.children ?? []).map((c) => c.href)]),
);

export const wfNav: NavItem[] = [
  ...curated,
  {
    label: "Extras",
    href: "/wf#extras",
    children: wfRoutes
      .filter((r) => r.area === "public" && !curatedHrefs.has(r.href))
      .map((r) => link(`${r.name} (${r.id})`, r.href)),
  },
  {
    label: "Backstage",
    href: "/wf/backstage",
    children: wfRoutes
      .filter((r) => r.area === "backstage")
      .map((r) => link(r.name.replace(/^Backstage · /, ""), r.href)),
  },
  link("Site map", "/wf"),
];
