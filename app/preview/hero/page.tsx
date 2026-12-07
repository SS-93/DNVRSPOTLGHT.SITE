import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getCategorySubmissionsEnabled } from "@/lib/actions/categories";
import { DEFAULT_MYSTERY_PASSAGE_ITEMS } from "@/lib/hall-of-fame-placeholders";
import { awardsBody, awardsSeason } from "@/config/content";
import { org } from "@/config/organization";
import HeroPreviewClient, { type HeroGalleryPhoto } from "./HeroPreviewClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hero Redesign Preview · Denver Spotlight",
  description:
    "Private design preview for the Denver Spotlight Season 04 hero experience featuring ArcList, live Gallery photography, and interactive WebGL2 stages.",
  robots: {
    index: false,
    follow: false,
  },
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default async function HeroPreviewPage() {
  const admin = getSupabaseAdmin();
  const categorySubmissionsEnabled = await getCategorySubmissionsEnabled();

  let galleryPhotos: HeroGalleryPhoto[] = [];
  let openCategoriesCount = 0;
  let nominationsCount = 0;

  if (admin) {
    const [mediaRes, categoriesRes, nominationsRes] = await Promise.all([
      admin
        .from("media_assets")
        .select("id, storage_path, kind, caption, credit, location, alt_text, tags")
        .eq("bucket", "media-public")
        .order("created_at", { ascending: false })
        .limit(80),
      admin
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
      admin.from("nominations").select("id", { count: "exact", head: true }),
    ]);

    openCategoriesCount = categoriesRes.count ?? 0;
    nominationsCount = nominationsRes.count ?? 0;

    if (mediaRes.data && mediaRes.data.length > 0) {
      const imageRows = mediaRes.data.filter((row) => {
        const path = (row.storage_path ?? "").toLowerCase();
        const isVideo =
          row.kind === "video" ||
          path.endsWith(".mp4") ||
          path.endsWith(".mov") ||
          path.endsWith(".webm");
        return !isVideo && Boolean(row.storage_path);
      });

      galleryPhotos = imageRows.map((row) => {
        const publicUrl = admin.storage
          .from("media-public")
          .getPublicUrl(row.storage_path).data.publicUrl;
        return {
          id: row.id,
          url: publicUrl,
          title: row.caption || row.alt_text || "Denver Spotlight Archive",
          credit: row.credit || "Denver Spotlight",
          location: row.location || "Denver, CO",
        };
      });
    }
  }

  const hasLiveGallery = galleryPhotos.length > 0;

  // Shuffle live gallery photos randomly on every load; fall back to Cosmic Noir gloss cards only if DB has no photos yet
  const photoPool: HeroGalleryPhoto[] = hasLiveGallery
    ? shuffleArray(galleryPhotos)
    : DEFAULT_MYSTERY_PASSAGE_ITEMS.map((item, idx) => ({
        id: `mystery-${idx}`,
        url: item.src,
        title: item.title ?? "Spotlight Archive",
        credit: "Denver Spotlight",
        location: "Denver, CO",
      }));

  const { edition, title, when, venue, city, nominationsStatus } = awardsSeason;
  const place = venue ? `${venue} · ${city}` : `${city} · Venue announced soon`;

  return (
    <div className="flex min-h-screen flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />
      <main className="flex-1">
        <HeroPreviewClient
          logoUrl={org.logos.primary}
          orgName={org.name}
          edition={edition}
          title={title}
          when={when}
          place={place}
          body={awardsBody}
          nominationsStatus={nominationsStatus}
          categorySubmissionsEnabled={categorySubmissionsEnabled}
          galleryPool={photoPool}
          hasLiveGallery={hasLiveGallery}
          stats={{
            openCategories: openCategoriesCount,
            nominations: nominationsCount,
            galleryCount: galleryPhotos.length,
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
