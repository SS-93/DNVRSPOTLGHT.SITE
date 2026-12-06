import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import HallOfFameClient from "./HallOfFameClient";
import type { HallOfFameInductee } from "@/lib/actions/hall-of-fame";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hall of Fame · Denver Spotlight Awards",
  description: "The permanent archival pantheon honoring Denver's defining artists, venues, and cultural pioneers across all award seasons.",
};

const DEFAULT_INDUCTEES: HallOfFameInductee[] = [
  {
    id: "hof_default_1",
    artistName: "BAE Wave",
    categoryName: "Artist of the Year",
    year: 2026,
    discipline: "Music & Sound",
    portraitUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
    bio: "Pioneering producer and live vocalist whose breakout performances reshaped Denver electronic dance culture throughout 2026.",
    quote: "Building the sounds we wanted to hear in Denver rooms.",
    status: "published",
    links: [
      { label: "Spotify", url: "https://open.spotify.com" },
      { label: "Instagram", url: "https://instagram.com" },
    ],
  },
  {
    id: "hof_default_2",
    artistName: "Thomas Evans (Detour)",
    categoryName: "Visual Artist of the Year",
    year: 2026,
    discipline: "Visual Art & Muralism",
    portraitUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80",
    bio: "Celebrated multi-disciplinary artist and community creator whose monumental public murals have anchored the Five Points and RiNo creative corridors.",
    quote: "Art belongs directly to the community.",
    status: "published",
    links: [
      { label: "Website", url: "https://instagram.com" },
      { label: "Instagram", url: "https://instagram.com" },
    ],
  },
  {
    id: "hof_default_3",
    artistName: "The Marigold Lounge",
    categoryName: "Venue of the Year",
    year: 2026,
    discipline: "Community Space & Venue",
    portraitUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80",
    bio: "An intimate, artist-first room that hosted over 120 underground local performances, cyphers, and residency nights.",
    quote: "Every artist started on a small stage with someone who listened.",
    status: "published",
    links: [
      { label: "Website", url: "https://instagram.com" },
    ],
  },
];

export default async function HallOfFamePage() {
  const admin = getSupabaseAdmin();
  let inductees: HallOfFameInductee[] = [];

  if (admin) {
    const { data: orgData } = await admin.from("organizations").select("config_overrides").limit(1).maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, any>) ?? {};
    if (Array.isArray(overrides.hall_of_fame)) {
      inductees = overrides.hall_of_fame.filter((i: HallOfFameInductee) => i.status === "published");
    }
  }

  const finalInductees = inductees.length > 0 ? inductees : DEFAULT_INDUCTEES;
  const isCuratedDefault = inductees.length === 0;

  return (
    <div className="min-h-screen bg-black text-white selection:bg-purple-500 selection:text-white">
      <SiteMenu />
      <main className="mx-auto max-w-[1400px] px-6 py-12 md:px-10">
        <HallOfFameClient inductees={finalInductees} isCuratedDefault={isCuratedDefault} />
      </main>
      <Footer />
    </div>
  );
}
