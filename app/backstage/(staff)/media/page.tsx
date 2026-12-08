import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import type { GalleryAlbum } from "@/lib/actions/media";
import MediaManager, { type MediaAssetItem } from "./MediaManager";

export const metadata: Metadata = {
  title: "Media Library · Denver Spotlight Backstage",
};

export default async function BackstageMediaPage() {
  const staff = await requireStaff("media");
  const admin = getSupabaseAdmin();

  let assets: MediaAssetItem[] = [];
  let albums: GalleryAlbum[] = [];

  if (admin) {
    const [{ data: rows }, { data: albumRows }] = await Promise.all([
      admin
        .from("media_assets")
        .select(
          "id, bucket, storage_path, kind, mime, bytes, credit, location, alt_text, caption, tags, created_at, uploaded_by, sort_order"
        )
        .eq("org_id", staff.orgId)
        .order("sort_order", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false }),
      admin
        .from("gallery_albums")
        .select("id, slug, title, description, sort_order")
        .eq("org_id", staff.orgId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

    if (rows) {
      assets = rows.map((r) => {
        const publicUrl = admin.storage.from(r.bucket).getPublicUrl(r.storage_path).data.publicUrl;
        return {
          id: r.id,
          bucket: r.bucket,
          storagePath: r.storage_path,
          url: publicUrl,
          kind: r.kind,
          mime: r.mime,
          bytes: r.bytes,
          credit: r.credit ?? "Staff",
          location: r.location ?? "",
          altText: r.alt_text ?? "",
          caption: r.caption ?? "",
          tags: r.tags ?? [],
          createdAt: r.created_at,
          uploadedBy: r.uploaded_by,
        };
      });
    }

    if (albumRows) {
      albums = albumRows.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        description: a.description ?? "",
        sortOrder: a.sort_order ?? 0,
      }));
    }
  }

  return <MediaManager assets={assets} albums={albums} role={staff.role} />;
}
