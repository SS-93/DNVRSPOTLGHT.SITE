import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

async function loadHofData() {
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

  return { inductees, collections };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { collections } = await loadHofData();
  const pool = collections.length > 0 ? collections : PREVIEW_COLLECTIONS;
  const match = pool.find((c) => c.slug === slug);
  if (!match) {
    return { title: "Hall of Fame · Denver Spotlight Awards" };
  }
  return {
    title: `${match.title} · Hall of Fame · Denver Spotlight`,
    description:
      match.description ||
      `Explore ${match.title} in the Denver Spotlight Hall of Fame archive.`,
  };
}

export default async function HallOfFameCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const { inductees, collections } = await loadHofData();

  const effectiveCollections = collections.length > 0 ? collections : PREVIEW_COLLECTIONS;
  const collection = effectiveCollections.find((c) => c.slug === slug);

  if (!collection) {
    notFound();
  }

  if (collection.status === "draft" && preview !== "1") {
    notFound();
  }

  // Match inductees assigned to this collection, or by award year if seriesType === "award_year"
  let matched = inductees.filter((i) => i.collectionId === collection.id);
  if (matched.length === 0 && collection.yearLabel) {
    const parsedYear = Number(collection.yearLabel);
    if (Number.isFinite(parsedYear)) {
      matched = inductees.filter((i) => i.year === parsedYear);
    }
  }

  const parsedYear = collection.yearLabel ? Number(collection.yearLabel) : undefined;
  const fallbackYear = parsedYear && Number.isFinite(parsedYear) ? parsedYear : undefined;
  const finalInductees =
    matched.length > 0 ? matched : buildPreviewMysteryInductees(collection.id, fallbackYear);
  const isCuratedPreview = matched.length === 0;

  return (
    <div className="flex min-h-screen flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />
      <main className="flex-1">
        <HallOfFameExperience
          inductees={finalInductees}
          collections={effectiveCollections}
          activeCollection={collection}
          initialViewMode={collection.defaultTheme}
          initialShowIntro={collection.showIntro}
          isCuratedPreview={isCuratedPreview}
        />
      </main>
      <Footer />
    </div>
  );
}
