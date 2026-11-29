/**
 * Placeholder data for the wireframes only. Shapes hint at the loaders the
 * Middleware will publish (getSeason, listCategories, listFinalists…), but
 * nothing here is a contract — real data arrives via lib/** loaders.
 *
 * L8: voting rules, categories and season dates are editable in Backstage
 * (B4). Wireframe pages must DERIVE every count, date, year and rule from
 * this file (and mark it with <WfSetting>) — never hardcode them in copy.
 */

export type PhaseKey = "nominations" | "review" | "voting" | "results";

const year = 2027;
const ceremonyDate = "Feb 22, 2027";
const venue = "Ogden Theatre";

export const season = {
  name: `Denver Spotlight Awards ${year}`,
  year,
  /** Calendar year whose work is eligible (work released/performed in it). */
  eligibilityYear: year - 1,
  ceremonyDate,
  ceremonyWeekday: "Sunday",
  venue,
  city: "Denver, CO",
  /** Convenience label: "<date> · <venue>". */
  ceremony: `${ceremonyDate} · ${venue}`,
  phases: [
    { key: "nominations", label: "Nominations", opens: "Dec 1, 2026", closes: "Jan 5, 2027" },
    { key: "review", label: "Committee review", opens: "Jan 6, 2027", closes: "Jan 15, 2027" },
    { key: "voting", label: "Public voting", opens: "Jan 20, 2027", closes: "Feb 10, 2027" },
    { key: "results", label: "Ceremony & results", opens: "Feb 22, 2027", closes: "—" },
  ] as { key: PhaseKey; label: string; opens: string; closes: string }[],
  /**
   * Mirrors the backend `seasons.rules jsonb` (0008). Key casing is the
   * loader's job (Middleware maps snake_case ↔ camelCase).
   */
  rules: {
    /** Picks a verified voter gets per category. */
    votesPerCategory: 1,
    /** "once" = one ballot per season; "daily" = may vote again each day. */
    frequency: "once" as "once" | "daily",
    /**
     * Founder decision pending (B4 toggle "Block candidates from voting for
     * themselves"). Default OFF ⇒ self-votes allowed; founder said nominees
     * will vote too.
     */
    allowSelfVote: true,
    requireEmail: true,
    requireSms: true,
    /** Founder 2026-11-28: no distinction between nominating yourself or someone else. */
    selfNominationOnly: false,
    maxCategoriesPerNomination: 3,
    maxLinks: 3,
    maxImages: 3,
    maxImageMb: 10,
    /** Candidate eligibility (shown on categories, nominate, rules). */
    eligibility:
      "Lives or works in the 7-county Denver Metro area (Adams, Arapahoe, Boulder, Broomfield, Denver, Douglas, Jefferson).",
    /** Voter eligibility. Location is a soft signal only (L9), never a hard block. */
    voterEligibility: "Open to everyone. One verified person, one ballot.",
  },
};

/** Phase lookup — every phase key exists in the season above. */
export function phase(key: PhaseKey) {
  return season.phases.find((p) => p.key === key) ?? season.phases[0];
}

/** "Dec 1, 2026 – Jan 5, 2027" (or just the open date when there's no close). */
export function phaseWindow(key: PhaseKey) {
  const p = phase(key);
  return p.closes === "—" ? p.opens : `${p.opens} – ${p.closes}`;
}

/** "email + SMS" / "email" — from rules.requireEmail / requireSms. */
export function verifyChannels() {
  const r = season.rules;
  return [r.requireEmail && "email", r.requireSms && "SMS"].filter(Boolean).join(" + ") || "none";
}

/** "1 pick per category, once per season". */
export function ballotRule() {
  const r = season.rules;
  return `${r.votesPerCategory} pick${r.votesPerCategory === 1 ? "" : "s"} per category, ${
    r.frequency === "once" ? "once per season" : "once a day"
  }`;
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Spell small counts for headline copy ("Eight ways to shine"); numerals above twelve. */
export function spell(n: number, capitalize = false) {
  const w = WORDS[n] ?? String(n);
  return capitalize ? w.charAt(0).toUpperCase() + w.slice(1) : w;
}

export const categories = [
  { slug: "artist-of-the-year", name: "Artist of the Year", blurb: "A Denver artist whose work defined the year.", finalists: 5 },
  { slug: "best-live-performance", name: "Best Live Performance", blurb: "One night on a Denver stage people still talk about.", finalists: 5 },
  { slug: "breakout-act", name: "Breakout Act", blurb: "First full year of real momentum.", finalists: 5 },
  { slug: "dj-of-the-year", name: "DJ of the Year", blurb: "Selector, producer or resident shaping the city's dance floors.", finalists: 4 },
  { slug: "venue-of-the-year", name: "Venue of the Year", blurb: "The room that showed up for local creatives.", finalists: 4 },
  { slug: "visual-artist", name: "Visual Artist", blurb: "Painting, murals, photography, mixed media.", finalists: 5 },
  { slug: "creative-entrepreneur", name: "Creative Entrepreneur", blurb: "A business built on and for Denver's creative scene.", finalists: 5 },
  { slug: "community-champion", name: "Community Champion", blurb: "Someone lifting others up, on or off stage.", finalists: 5 },
];

/** Category slug for a category display name (nominee rows store the name). */
export function categorySlug(name: string) {
  return categories.find((c) => c.name.toLowerCase() === name.toLowerCase())?.slug ?? categories[0].slug;
}

export const nominees = [
  { slug: "marcus-delray", name: "Marcus Delray", sub: "Soul / R&B · Denver", category: "Artist of the Year" },
  { slug: "sofia-vega", name: "Sofia Vega", sub: "Latin Indie · Aurora", category: "Artist of the Year" },
  { slug: "north-table-collective", name: "North Table Collective", sub: "Folk / Americana · Golden", category: "Artist of the Year" },
  { slug: "amara-jones", name: "Amara Jones", sub: "Neo-Soul · Five Points", category: "Artist of the Year" },
  { slug: "lila-frost", name: "Lila Frost", sub: "Dream Pop · Denver", category: "Breakout Act" },
  { slug: "dj-plateau", name: "DJ Plateau", sub: "House / Techno · RiNo", category: "DJ of the Year" },
];

/**
 * One sample nomination record (W5 status page, B3 detail). Timestamps are
 * sample record data and must sit inside phases.nominations / phases.review.
 */
export const sampleNomination = {
  candidate: nominees[0],
  categories: [categories[0], categories[1]],
  submittedAt: "Dec 12, 2026 · 14:22 MST",
  decidedAt: "Jan 12, 2027",
};

/** Sponsor packages — display content editable in B9 (L11: no payments). */
export const sponsorTiers = [
  { key: "presenting", name: "Presenting", price: "Contact us", marqueeRow: 1, perks: ["Name in event title", "Stage mention ×3", "Logo row 1, first position", "8 ceremony tickets"] },
  { key: "gold", name: "Gold", price: "$2,500", marqueeRow: 1, perks: ["Category naming", "Logo row 1", "Social feature", "4 tickets"] },
  { key: "community", name: "Community", price: "$500", marqueeRow: 2, perks: ["Logo row 2", "Program listing", "2 tickets"] },
];
