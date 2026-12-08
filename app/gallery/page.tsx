import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPageCopy } from "@/lib/actions/page-copy";
import type { GalleryAlbum } from "@/lib/actions/media";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import GalleryClient, { type GalleryPhoto } from "./GalleryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Visual Archives · Event Gallery · Denver Spotlight",
  description: "Moments from Denver Spotlight ceremonies, monthly showcases, and community gatherings.",
};

// Graceful fallback album definitions used only when DB is unconfigured
const DEFAULT_ALBUMS: GalleryAlbum[] = [
  {
    id: "default-gala-2026",
    slug: "gala-2026",
    title: "Awards Gala 2026",
    description: "Ceremony highlights, red carpet portraits, and honoree moments.",
    sortOrder: 1,
  },
  {
    id: "default-connects",
    slug: "connects",
    title: "Spotlight Connects",
    description: "Monthly live showcases, cyphers, and community gatherings across Denver.",
    sortOrder: 2,
  },
  {
    id: "default-backstage",
    slug: "backstage",
    title: "Backstage & Studio",
    description: "Soundcheck moments, green room portraits, and behind-the-scenes frames.",
    sortOrder: 3,
  },
];

// Fallback curated showcase items if no database photos are uploaded yet
const FALLBACK_PHOTOS: GalleryPhoto[] = [
  {
    id: "fb_1",
    url: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
    title: "Stage Lighting · Ogden Theatre",
    event: "Awards Gala 2026",
    tag: "gala-2026",
    photographer: "Devon Miller",
    location: "Ogden Theatre · Denver",
    aspect: "16/9",
  },
  {
    id: "fb_2",
    url: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80",
    title: "Live Performance · Number 38",
    event: "Spotlight Connects",
    tag: "connects",
    photographer: "Alex Chen",
    location: "Number 38 · RiNo",
    aspect: "4/3",
  },
  {
    id: "fb_3",
    url: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80",
    title: "Red Carpet Arrivals & Arrivals Lounge",
    event: "Awards Gala 2026",
    tag: "gala-2026",
    photographer: "Devon Miller",
    location: "Downtown Denver",
    aspect: "1/1",
  },
  {
    id: "fb_4",
    url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80",
    title: "Soundcheck Whispers & Preparation",
    event: "Backstage & Studio",
    tag: "backstage",
    photographer: "Jordan Ortiz",
    location: "Five Points · Denver",
    aspect: "4/3",
  },
  {
    id: "fb_5",
    url: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
    title: "Crowd Cypher · RiNo Arts District",
    event: "Spotlight Connects",
    tag: "connects",
    photographer: "Alex Chen",
    location: "RiNo Arts District",
    aspect: "16/9",
  },
  {
    id: "fb_6",
    url: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=80",
    title: "Trophy Presentation & Honors",
    event: "Awards Gala 2026",
    tag: "gala-2026",
    photographer: "Jordan Ortiz",
    location: "Ogden Theatre · Denver",
    aspect: "1/1",
  },
];

export default async function GalleryPage() {
  const admin = getSupabaseAdmin();
  let photos: GalleryPhoto[] = [];
  let albums: GalleryAlbum[] = [];

  if (admin) {
    const [{ data: albumRows }, { data: rows }] = await Promise.all([
      admin
        .from("gallery_albums")
        .select("id, slug, title, description, sort_order")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      admin
        .from("media_assets")
        .select("id, storage_path, kind, caption, credit, location, alt_text, tags, created_at, sort_order")
        .eq("bucket", "media-public")
        .order("sort_order", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false }),
    ]);

    if (albumRows && albumRows.length > 0) {
      albums = albumRows.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        description: a.description ?? "",
        sortOrder: a.sort_order ?? 0,
      }));
    }

    const activeAlbums = albums.length > 0 ? albums : DEFAULT_ALBUMS;
    const albumTitleBySlug = new Map(activeAlbums.map((a) => [a.slug, a.title]));

    if (rows && rows.length > 0) {
      photos = rows.map((r, i) => {
        const publicUrl = admin.storage.from("media-public").getPublicUrl(r.storage_path).data.publicUrl;
        const tag = r.tags?.[0] ?? activeAlbums[0]?.slug ?? "connects";
        const eventLabel = albumTitleBySlug.get(tag) ?? tag;
        const aspect = i % 3 === 0 ? "16/9" : i % 3 === 1 ? "4/3" : "1/1";

        return {
          id: r.id,
          url: publicUrl,
          kind: r.kind ?? "image",
          title: r.caption || r.alt_text || "Ceremony Archive",
          event: eventLabel,
          tag,
          photographer: r.credit || "Denver Spotlight",
          location: r.location ?? null,
          aspect,
        };
      });
    }
  }

  const finalAlbums = albums.length > 0 ? albums : DEFAULT_ALBUMS;
  // Use uploaded photos if present, otherwise showcase defaults
  const finalPhotos = photos.length > 0 ? photos : FALLBACK_PHOTOS;
  const isCuratedDefaults = photos.length === 0;
  const pageCopy = await getPageCopy("gallery");

  return (
    <div className="min-h-[100dvh] bg-black text-white selection:bg-[#d50ae7] selection:text-white">
      <SiteMenu />
      <main className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-12 md:px-10">
        <GalleryClient
          initialPhotos={finalPhotos}
          albums={finalAlbums}
          isCuratedDefaults={isCuratedDefaults}
          pageCopy={pageCopy}
        />
      </main>
      <Footer />
    </div>
  );
}
