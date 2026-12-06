// ─────────────────────────────────────────────────────────────
// Denver Spotlight — deployment content.
// Copy/data specific to THIS org, kept out of components so pages stay
// white-label-clean. A new org replaces this file (and organization.ts),
// never the component tree. Source: Assets/…/Denver Spotlight Website.docx
// (client brief, 2026-09-02) — the authoritative copy for Phase 1.
// ─────────────────────────────────────────────────────────────

import type { FormType } from "@/config/organization";

export interface EventDate {
  date: string; // "Jun 18" — display form
  title: string;
  venue: string;
  time: string;
  /** Machine-readable start/end, Denver time (MDT = UTC-6 for this season).
   *  Drives which dates read as "played" vs. "next" on the season bill —
   *  see lib/season.ts. Keep these in sync with the display strings above. */
  startsAt: string;
  endsAt: string;
  /** Optional still for the next-show card. Omit and the card renders without
   *  an image rather than reserving an empty slot. */
  image?: string;
}

export const spotlightConnectsDates: EventDate[] = [
  {
    date: "Jun 18",
    title: "Summer Kickoff",
    venue: "Club Vinyl Rooftop",
    time: "7:00 – 10:00 PM",
    startsAt: "2026-06-18T19:00:00-06:00",
    endsAt: "2026-06-18T22:00:00-06:00",
  },
  {
    date: "Jul 16",
    title: "Spotlight Connects",
    venue: "Beacon",
    time: "7:00 – 10:00 PM",
    startsAt: "2026-07-16T19:00:00-06:00",
    endsAt: "2026-07-16T22:00:00-06:00",
  },
  {
    date: "Aug 20",
    title: "Spotlight Connects",
    venue: "Resident Rooftop",
    time: "7:00 – 10:00 PM",
    startsAt: "2026-08-20T19:00:00-06:00",
    endsAt: "2026-08-20T22:00:00-06:00",
  },
  {
    date: "Sep 17",
    title: "Spotlight Connects",
    venue: "Number 38",
    time: "7:00 – 10:00 PM",
    startsAt: "2026-09-17T19:00:00-06:00",
    endsAt: "2026-09-17T22:00:00-06:00",
    image: "/images/next-show.jpg",
  },
];

/** Label for the run of dates above — shown as the bill's heading. */
export const seasonLabel = "The 2026 season";

export interface Pillar {
  title: string;
  body: string;
  href: string;
}

/** "What We Do" — the three pillars from the home page brief. */
export const pillars: Pillar[] = [
  {
    title: "Denver Spotlight Awards",
    body: "An annual awards show recognizing the people, businesses, artists, and creatives making an impact throughout the Denver community.",
    href: "/events/awards",
  },
  {
    title: "Spotlight Connects",
    body: "A monthly networking and open mic series bringing together musicians, comedians, photographers, artists, entrepreneurs and community members.",
    href: "/events/spotlight-connects",
  },
  {
    title: "Community Opportunities",
    body: "Whether you're here to perform, volunteer, sponsor, or simply connect with others, there's a place for you within the Denver Spotlight community.",
    href: "/get-involved",
  },
];

/** One entry per Get Involved track — each gets its own landing page. */
export interface InvolvementTrack {
  slug: string;
  form: FormType;
  title: string;
  cta: string;
  body: string;
}

export const involvementTracks: InvolvementTrack[] = [
  {
    slug: "sponsors",
    form: "sponsor",
    title: "Partner with Denver Spotlight",
    cta: "View Sponsorship Opportunities",
    body: "Sponsorship opportunities are available for businesses looking to connect with an engaged local audience while supporting Denver's creative community. Sponsors receive valuable exposure through event marketing, social media promotion, event-day recognition, and community engagement opportunities.",
  },
  {
    slug: "vendors",
    form: "vendor",
    title: "Become a Vendor",
    cta: "Apply as a Vendor",
    body: "Denver Spotlight welcomes local vendors interested in showcasing their products and services at our events. Vendor opportunities may include community events, networking experiences, award shows, and special activations throughout the year.",
  },
  {
    slug: "volunteers",
    form: "volunteer",
    title: "Join Our Volunteer Team",
    cta: "Volunteer with Us",
    body: "Join our volunteer team and help bring Denver Spotlight events to life. Volunteers play an essential role in creating memorable experiences while gaining valuable event experience and networking opportunities within the community.",
  },
  {
    slug: "paparazzi",
    form: "paparazzi",
    title: "Join the Media Team",
    cta: "Apply for Media Access",
    body: "Photographers and videographers help us capture the energy and creativity of our events. If you're interested in building your portfolio while gaining access to unique community experiences, we'd love to hear from you.",
  },
  {
    slug: "performers",
    form: "performer",
    title: "Perform With Us",
    cta: "Performer Interest Form",
    body: "Denver Spotlight provides opportunities for musicians, comedians, spoken word artists, DJs, and entertainers. Whether you're interested in open mic opportunities or headlining future events, we encourage you to apply.",
  },
];

export interface FaqItem {
  q: string;
  a: string;
}

export const faq: FaqItem[] = [
  { q: "Is it free?", a: "Yes." },
  { q: "How do I perform?", a: "Open mic sign-ups happen in person." },
  { q: "How do I become a headliner?", a: "Fill out the Headliner form." },
  { q: "Can I become a vendor?", a: "Yes. Complete the vendor application." },
];

/** Contact page inquiry-type dropdown — distinct wording from the form's
 *  internal FormType, mapped to the closest FormType for routing. */
export const contactInquiryTypes: { label: string; form: FormType }[] = [
  { label: "General Question", form: "contact" },
  { label: "Headliner Interest", form: "performer" },
  { label: "Vendor Inquiry", form: "vendor" },
  { label: "Sponsorship Inquiry", form: "sponsor" },
  { label: "Media/Press", form: "paparazzi" },
  { label: "Partnership Opportunity", form: "sponsor" },
];

export const aboutBody =
  "Denver Spotlight is dedicated to celebrating, connecting, and uplifting Denver's creative community. Through events, awards, networking experiences, and community initiatives, we create opportunities for local artists, entrepreneurs, performers, photographers, businesses, and community members to be recognized, supported, and connected.";

/**
 * The upcoming awards show. Every awards-facing page reads from here, so when
 * the date/venue/nominations open are confirmed, this is the only edit.
 * Leave a field null to show the "announced soon" wording instead.
 */
export const awardsSeason = {
  edition: "4th Annual",
  title: "Denver Spotlight Awards",
  /** Display string for the show date. */
  when: "Coming February 2027",
  venue: null as string | null,
  city: "Denver, CO",
  /** Short line under the date about the nominations stage. */
  nominationsStatus: "Nominations open now",
};

export const awardsBody =
  "Denver Spotlight Awards is our signature annual event dedicated to recognizing outstanding individuals, businesses, creators, artists, and organizations making a difference throughout the Denver community. The evening features live entertainment, community recognition, networking opportunities, and award presentations honoring local excellence.";

export const spotlightConnectsBody =
  "Spotlight Connects was a four-part summer series that brought together local creatives, entrepreneurs, community leaders, and supporters through open mic performances, featured artists, networking opportunities, and small business activations. It was created for musicians, comedians, photographers, artists, entrepreneurs, and anyone looking to meet new people. Thank you to everyone who came out in 2026.";

export const spotlightConnectsAudience: string[] = [
  "Musicians",
  "Comedians",
  "Poets",
  "DJs",
  "Photographers",
  "Artists",
  "Creatives",
  "Entrepreneurs",
  "Anyone looking to connect",
];

export const spotlightConnectsExpect: string[] = [
  "Open mic performances",
  "Featured headliners",
  "Networking opportunities",
  "Community and connection",
];

export const artistFund = {
  body: "The Denver Spotlight Artist Fund was created to support and invest in local creatives by providing opportunities, resources, and community-driven support. Contributions help expand programming, support artists, and create more opportunities for Denver's creative community to thrive.",
  policy:
    "The Artist Fund is administered by Denver Spotlight LLC. Full fund policies, eligibility criteria, and terms & conditions will be published here before contributions or applications open.",
};
