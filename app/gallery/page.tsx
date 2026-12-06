import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import GalleryClient, { type GalleryPhoto } from "./GalleryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Visual Archives · Event Gallery · Denver Spotlight",
  description: "Moments from Denver Spotlight ceremonies, monthly showcases, and community gatherings.",
};

// Fallback curated showcase items if no database photos are uploaded yet
const FALLBACK_PHOTOS: GalleryPhoto[] = [
  {
    id: "fb_1",
    url: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
    title: "Stage Lighting · Ogden Theatre",
    event: "Awards Gala 2026",
    tag: "gala-2026",
    photographer: "Devon Miller",
    aspect: "16/9",
  },
  {
    id: "fb_2",
    url: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80",
    title: "Live Performance · Number 38",
    event: "Spotlight Connects",
    tag: "connects",
    photographer: "Alex Chen",
    aspect: "4/3",
  },
  {
    id: "fb_3",
    url: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80",
    title: "Red Carpet Arrivals & Arrivals Lounge",
    event: "Awards Gala 2026",
    tag: "gala-2026",
    photographer: "Devon Miller",
    aspect: "1/1",
  },
  {
    id: "fb_4",
    url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80",
    title: "Soundcheck Whispers & Preparation",
    event: "Backstage & Studio",
    tag: "backstage",
    photographer: "Jordan Ortiz",
    aspect: "4/3",
  },
  {
    id: "fb_5",
    url: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
    title: "Crowd Cypher · RiNo Arts District",
    event: "Spotlight Connects",
    tag: "connects",
    photographer: "Alex Chen",
    aspect: "16/9",
  },
  {
    id: "fb_6",
    url: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=80",
    title: "Trophy Presentation & Honors",
    event: "Awards Gala 2026",
    tag: "gala-2026",
    photographer: "Jordan Ortiz",
    aspect: "1/1",
  },
];

export default async function GalleryPage() {
  const admin = getSupabaseAdmin();
  let photos: GalleryPhoto[] = [];

  if (admin) {
    const { data: rows } = await admin
      .from("media_assets")
      .select("id, storage_path, caption, credit, alt_text, tags, created_at")
      .eq("bucket", "media-public")
      .order("created_at", { ascending: false });

    if (rows && rows.length > 0) {
      photos = rows.map((r, i) => {
        const publicUrl = admin.storage.from("media-public").getPublicUrl(r.storage_path).data.publicUrl;
        const tag = r.tags?.[0] ?? "connects";
        const eventLabel =
          tag === "gala-2026" ? "Awards Gala 2026" : tag === "backstage" ? "Backstage & Studio" : "Spotlight Connects";
        const aspect = i % 3 === 0 ? "16/9" : i % 3 === 1 ? "4/3" : "1/1";

        return {
          id: r.id,
          url: publicUrl,
          title: r.caption || r.alt_text || "Ceremony Archive",
          event: eventLabel,
          tag,
          photographer: r.credit || "Denver Spotlight",
          aspect,
        };
      });
    }
  }

  // Use uploaded photos if present, otherwise showcase defaults
  const finalPhotos = photos.length > 0 ? photos : FALLBACK_PHOTOS;
  const isCuratedDefaults = photos.length === 0;

  return (
    <div className="min-h-screen bg-black text-white selection:bg-purple-500 selection:text-white">
      <SiteMenu />
      <main className="mx-auto max-w-[1400px] px-6 py-12 md:px-10">
        <GalleryClient initialPhotos={finalPhotos} isCuratedDefaults={isCuratedDefaults} />
      </main>
      <Footer />
    </div>
  );
}
