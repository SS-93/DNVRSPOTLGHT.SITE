import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import HallOfFameComingSoonLive from "./HallOfFameComingSoonLive";
import type { HallOfFameInductee } from "@/lib/actions/hall-of-fame";
import {
  DEFAULT_MYSTERY_PASSAGE_ITEMS,
  getMysteryPortraitUrl,
} from "@/lib/hall-of-fame-placeholders";
import type { PassageGalleryItem } from "@/components/react-bits/passage-gallery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hall of Fame · Denver Spotlight Awards",
  description:
    "The Denver Spotlight Hall of Fame archive is unveiling soon. Request to be notified when the permanent pantheon opens.",
};

export default async function HallOfFamePage() {
  const admin = getSupabaseAdmin();
  let published: HallOfFameInductee[] = [];

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.hall_of_fame)) {
      published = (overrides.hall_of_fame as HallOfFameInductee[]).filter(
        (i) => i.status === "published",
      );
    }
  }

  const passageItems: PassageGalleryItem[] =
    published.length > 0
      ? published.map((ind, idx) => ({
          src: getMysteryPortraitUrl(ind, idx),
          alt: `${ind.artistName} — ${ind.categoryName} (${ind.year})`,
          title: `${ind.artistName} · ${ind.categoryName}`,
        }))
      : DEFAULT_MYSTERY_PASSAGE_ITEMS;

  return (
    <div className="flex min-h-screen flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />
      <main className="flex-1">
        <HallOfFameComingSoonLive items={passageItems} />
      </main>
      <Footer />
    </div>
  );
}
