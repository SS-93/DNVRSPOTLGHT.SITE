import type { HallOfFameCollection, HallOfFameInductee } from "@/lib/actions/hall-of-fame";

export type MysteryCardVariant = "question" | "blur";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Builds a Cosmic Editorial Noir SVG data URI for unreleased / mystery Hall of Fame honorees.
 * Zero stock photography: mixes crisp glossy `?` emblem cards and frosted cosmic-blur gloss cards.
 */
export function buildMysteryCardDataUrl(opts: {
  variant: MysteryCardVariant;
  year?: number | string;
  label?: string;
  accentIndex?: number;
}): string {
  const yearText = escapeXml(String(opts.year ?? "2026"));
  const labelText = escapeXml((opts.label ?? "HONOREE").toUpperCase().slice(0, 26));
  const idx = Math.abs(opts.accentIndex ?? 0) % 4;

  // Purple-only Cosmic Editorial Noir palettes (zero orange/yellow)
  const palettes = [
    { c1: "#D50AE7", c2: "#9333ea", c3: "#2e1065", glow: "#f0abfc" },
    { c1: "#a855f7", c2: "#6b21a8", c3: "#1e1b4b", glow: "#d8b4fe" },
    { c1: "#c026d3", c2: "#7e22ce", c3: "#0f0720", glow: "#e879f9" },
    { c1: "#9333ea", c2: "#D50AE7", c3: "#180828", glow: "#c4b5fd" },
  ];
  const p = palettes[idx]!;

  const svg =
    opts.variant === "blur"
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05030a"/>
      <stop offset="50%" stop-color="${p.c3}"/>
      <stop offset="100%" stop-color="#030206"/>
    </linearGradient>
    <radialGradient id="orb1" cx="32%" cy="30%" r="55%">
      <stop offset="0%" stop-color="${p.c1}" stop-opacity="0.72"/>
      <stop offset="60%" stop-color="${p.c2}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb2" cx="72%" cy="74%" r="55%">
      <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.5"/>
      <stop offset="55%" stop-color="${p.c2}" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gloss" x1="0%" y1="0%" x2="85%" y2="95%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.32"/>
      <stop offset="28%" stop-color="#ffffff" stop-opacity="0.09"/>
      <stop offset="48%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="78%" stop-color="${p.glow}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.18"/>
    </linearGradient>
    <filter id="heavyBlur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="44"/>
    </filter>
    <filter id="softGlow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="14" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <g filter="url(#heavyBlur)">
    <circle cx="270" cy="260" r="210" fill="${p.c1}" opacity="0.62"/>
    <circle cx="560" cy="520" r="230" fill="${p.c2}" opacity="0.58"/>
    <ellipse cx="400" cy="340" rx="135" ry="155" fill="${p.glow}" opacity="0.32"/>
    <ellipse cx="400" cy="640" rx="230" ry="160" fill="${p.c1}" opacity="0.35"/>
  </g>
  <rect width="800" height="800" fill="url(#orb1)"/>
  <rect width="800" height="800" fill="url(#orb2)"/>
  <rect x="28" y="28" width="744" height="744" rx="40" fill="rgba(10,6,20,0.28)" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
  <path d="M 28 68 Q 28 28 68 28 L 732 28 Q 772 28 772 68 L 772 310 Q 410 420 28 260 Z" fill="url(#gloss)"/>
  <text x="400" y="458" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="250" font-weight="800" fill="rgba(255,255,255,0.88)" filter="url(#softGlow)">?</text>
  <text x="400" y="640" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,monospace" font-size="22" letter-spacing="8" fill="${p.glow}" opacity="0.92">${labelText}</text>
  <text x="400" y="684" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,monospace" font-size="18" letter-spacing="6" fill="rgba(255,255,255,0.58)">DENVER SPOTLIGHT · ${yearText}</text>
</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090412"/>
      <stop offset="52%" stop-color="#050308"/>
      <stop offset="100%" stop-color="${p.c3}"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="44%" r="48%">
      <stop offset="0%" stop-color="${p.c1}" stop-opacity="0.46"/>
      <stop offset="55%" stop-color="${p.c2}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gloss" x1="12%" y1="0%" x2="88%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
      <stop offset="22%" stop-color="#ffffff" stop-opacity="0.1"/>
      <stop offset="44%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="${p.glow}" stop-opacity="0.14"/>
    </linearGradient>
    <linearGradient id="qGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="${p.glow}"/>
      <stop offset="100%" stop-color="${p.c1}"/>
    </linearGradient>
    <filter id="qGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="18" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#halo)"/>
  <circle cx="400" cy="365" r="215" fill="none" stroke="${p.glow}" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="10 10"/>
  <circle cx="400" cy="365" r="168" fill="rgba(255,255,255,0.03)" stroke="${p.c1}" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="28" y="28" width="744" height="744" rx="40" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
  <path d="M 28 68 Q 28 28 68 28 L 732 28 Q 772 28 772 68 L 772 280 Q 380 390 28 220 Z" fill="url(#gloss)"/>
  <text x="400" y="452" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="275" font-weight="900" fill="url(#qGrad)" filter="url(#qGlow)">?</text>
  <text x="400" y="642" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,monospace" font-size="22" letter-spacing="8" fill="${p.glow}">${labelText}</text>
  <text x="400" y="686" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,monospace" font-size="18" letter-spacing="6" fill="rgba(255,255,255,0.55)">UNVEILING SOON · ${yearText}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getMysteryPortraitUrl(
  inductee: Pick<HallOfFameInductee, "id" | "year" | "categoryName" | "portraitUrl">,
  index = 0,
): string {
  if (inductee.portraitUrl && inductee.portraitUrl.trim()) {
    return inductee.portraitUrl;
  }
  const variant: MysteryCardVariant = index % 2 === 0 ? "question" : "blur";
  return buildMysteryCardDataUrl({
    variant,
    year: inductee.year,
    label: inductee.categoryName,
    accentIndex: index,
  });
}

export const DEFAULT_MYSTERY_PASSAGE_ITEMS = [
  {
    src: buildMysteryCardDataUrl({ variant: "question", year: 2026, label: "ARTIST OF THE YEAR", accentIndex: 0 }),
    alt: "Mystery Honoree — Artist of the Year (2026)",
    title: "Artist of the Year · 2026",
  },
  {
    src: buildMysteryCardDataUrl({ variant: "blur", year: 2026, label: "VISUAL MEDIA", accentIndex: 1 }),
    alt: "Mystery Honoree — Creative & Visual Media (2026)",
    title: "Creative & Visual Media · 2026",
  },
  {
    src: buildMysteryCardDataUrl({ variant: "question", year: 2026, label: "EVENTS & VENUES", accentIndex: 2 }),
    alt: "Mystery Honoree — Events & Venues (2026)",
    title: "Events & Venues · 2026",
  },
  {
    src: buildMysteryCardDataUrl({ variant: "blur", year: 2025, label: "LIVE PERFORMANCE", accentIndex: 3 }),
    alt: "Mystery Honoree — Best Live Performance (2025)",
    title: "Best Live Performance · 2025",
  },
  {
    src: buildMysteryCardDataUrl({ variant: "question", year: 2025, label: "BREAKOUT ACT", accentIndex: 0 }),
    alt: "Mystery Honoree — Breakout Act (2025)",
    title: "Breakout Act · 2025",
  },
  {
    src: buildMysteryCardDataUrl({ variant: "blur", year: 2025, label: "COMMUNITY CHAMPION", accentIndex: 1 }),
    alt: "Mystery Honoree — Community Champion (2025)",
    title: "Community Champion · 2025",
  },
];

export const PREVIEW_COLLECTIONS: HallOfFameCollection[] = [
  {
    id: "hof_col_awards_2026",
    title: "Denver Spotlight Awards 2026",
    slug: "2026-awards",
    subtitle: "Inaugural Pantheon Honorees",
    description:
      "Celebrating Denver's defining artists, creatives, venues, and cultural leaders from the 2026 Awards season.",
    seriesType: "award_year",
    yearLabel: "2026",
    defaultTheme: "globe",
    showIntro: true,
    status: "published",
    sortOrder: 1,
    createdAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "hof_col_connects",
    title: "Spotlight Connects Series",
    slug: "spotlight-connects",
    subtitle: "Featured Performers & Speakers",
    description:
      "Honoring featured collaborators, hosts, and artists spotlighted across the Spotlight Connects live series.",
    seriesType: "series",
    yearLabel: "2025–2026",
    defaultTheme: "passage",
    showIntro: false,
    status: "published",
    sortOrder: 2,
    createdAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "hof_col_archive_2025",
    title: "Mile High Cultural Pioneers",
    slug: "cultural-pioneers",
    subtitle: "Community & Legacy Album",
    description:
      "A curated archival album honoring grassroots organizers, collectives, and foundational rooms across Denver.",
    seriesType: "album",
    yearLabel: "2024–2025",
    defaultTheme: "grid",
    showIntro: false,
    status: "published",
    sortOrder: 3,
    createdAt: "2026-12-01T00:00:00Z",
  },
];

/**
 * Curated mystery preview inductees with zero stock photography — alternating glossy `?`
 * emblems and frosted blurred-gloss mystery portraits.
 */
export function buildPreviewMysteryInductees(collectionId?: string, yearOverride?: number): HallOfFameInductee[] {
  const specs: Array<{
    id: string;
    artistName: string;
    categoryName: string;
    year: number;
    discipline: string;
    collectionId: string;
    variant: MysteryCardVariant;
    bio: string;
    quote: string;
  }> = [
    {
      id: "hof_mystery_1",
      artistName: "Honoree Unveiling Soon",
      categoryName: "Artist of the Year",
      year: 2026,
      discipline: "Music Artists & Creators",
      collectionId: "hof_col_awards_2026",
      variant: "question",
      bio: "Official honoree portrait and biography will be unveiled once the 2026 Denver Spotlight Awards archive opens.",
      quote: "Honoring the sound shaping Denver's next chapter.",
    },
    {
      id: "hof_mystery_2",
      artistName: "Mystery Inductee · 02",
      categoryName: "Visual Artist of the Year",
      year: 2026,
      discipline: "Creative & Visual Media",
      collectionId: "hof_col_awards_2026",
      variant: "blur",
      bio: "Veiled behind frosted glass until induction night. Celebrate Denver's muralists, photographers, and visual storytellers.",
      quote: "Art belongs directly to the community.",
    },
    {
      id: "hof_mystery_3",
      artistName: "Mystery Inductee · 03",
      categoryName: "Event & Venue of the Year",
      year: 2026,
      discipline: "Events",
      collectionId: "hof_col_awards_2026",
      variant: "question",
      bio: "Recognizing the rooms, stages, and curators building unforgettable nights across the Mile High City.",
      quote: "Every movement begins in a room that listens.",
    },
    {
      id: "hof_mystery_4",
      artistName: "Mystery Inductee · 04",
      categoryName: "Best Live Performance",
      year: 2025,
      discipline: "Music Artists & Creators",
      collectionId: "hof_col_connects",
      variant: "blur",
      bio: "Spotlight Connects alumni and stage standouts being added directly from Backstage.",
      quote: "Built live in Denver rooms.",
    },
    {
      id: "hof_mystery_5",
      artistName: "Mystery Inductee · 05",
      categoryName: "Breakout Act",
      year: 2025,
      discipline: "Music Artists & Creators",
      collectionId: "hof_col_connects",
      variant: "question",
      bio: "Emerging Denver voice unveiled when this Hall of Fame series publishes.",
      quote: "From local stages to permanent legacy.",
    },
    {
      id: "hof_mystery_6",
      artistName: "Mystery Inductee · 06",
      categoryName: "DJ & Industry Leader",
      year: 2025,
      discipline: "Music Industry & Business",
      collectionId: "hof_col_connects",
      variant: "blur",
      bio: "Curators, engineers, and industry builders powering Colorado's creative economy.",
      quote: "Behind every unforgettable night is a builder.",
    },
    {
      id: "hof_mystery_7",
      artistName: "Mystery Inductee · 07",
      categoryName: "Cultural Pioneer",
      year: 2024,
      discipline: "Community & Organizations",
      collectionId: "hof_col_archive_2025",
      variant: "question",
      bio: "Foundational collective or organizer preserving Denver's cultural heartbeat.",
      quote: "Legacy is built together.",
    },
    {
      id: "hof_mystery_8",
      artistName: "Mystery Inductee · 08",
      categoryName: "Community Champion",
      year: 2024,
      discipline: "Community & Organizations",
      collectionId: "hof_col_archive_2025",
      variant: "blur",
      bio: "Grassroots leaders opening doors for the next generation of Denver creators.",
      quote: "Lift the whole city as you rise.",
    },
  ];

  return specs.map((item, idx) => ({
    id: item.id,
    artistName: item.artistName,
    categoryName: item.categoryName,
    year: yearOverride ?? item.year,
    discipline: item.discipline,
    collectionId: collectionId ?? item.collectionId,
    portraitUrl: buildMysteryCardDataUrl({
      variant: item.variant,
      year: yearOverride ?? item.year,
      label: item.categoryName,
      accentIndex: idx,
    }),
    bio: item.bio,
    quote: item.quote,
    isMystery: true,
    status: "published",
    links: [],
  }));
}
