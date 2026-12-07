import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import HallOfFameExperience from "../HallOfFameExperience";
import type { HallOfFameCollection, HallOfFameInductee } from "@/lib/actions/hall-of-fame";
import {
  PREVIEW_COLLECTIONS,
  buildPreviewMysteryInductees,
} from "@/lib/hall-of-fame-placeholders";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hall of Fame Preview · Denver Spotlight Awards",
  description:
    "Interactive preview of the Denver Spotlight Hall of Fame archival pantheon with Bend Gallery intro, 3D Globe, Passage tunnel, and Grid views.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function HallOfFamePreviewPage() {
  const admin = getSupabaseAdmin();
  let inductees: HallOfFameInductee[] = [];
  let collections: HallOfFameCollection[] = [];

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.hall_of_fame)) {
      inductees = (overrides.hall_of_fame as HallOfFameInductee[]).filter(
        (i) => i.status === "published",
      );
    }
    if (Array.isArray(overrides.hall_of_fame_collections)) {
      collections = overrides.hall_of_fame_collections as HallOfFameCollection[];
    }
  }

  const finalCollections = collections.length > 0 ? collections : PREVIEW_COLLECTIONS;
  const finalInductees = inductees.length > 0 ? inductees : buildPreviewMysteryInductees();
  const isCuratedPreview = inductees.length === 0;

  return (
    <div className="flex min-h-screen flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />
      <main className="flex-1">
        <HallOfFameExperience
          inductees={finalInductees}
          collections={finalCollections}
          isCuratedPreview={isCuratedPreview}
        />
      </main>
      <Footer />
    </div>
  );
}
