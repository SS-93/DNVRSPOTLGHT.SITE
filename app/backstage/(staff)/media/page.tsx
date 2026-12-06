import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import MediaManager, { type MediaAssetItem } from "./MediaManager";

export const metadata: Metadata = {
  title: "Media Library · Denver Spotlight Backstage",
};

export default async function BackstageMediaPage() {
  const staff = await requireStaff("media");
  const admin = getSupabaseAdmin();

  let assets: MediaAssetItem[] = [];

  if (admin) {
    const { data: rows } = await admin
      .from("media_assets")
      .select("id, bucket, storage_path, kind, mime, bytes, credit, alt_text, caption, tags, created_at, uploaded_by")
      .eq("org_id", staff.orgId)
      .order("created_at", { ascending: false });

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
          altText: r.alt_text ?? "",
          caption: r.caption ?? "",
          tags: r.tags ?? [],
          createdAt: r.created_at,
          uploadedBy: r.uploaded_by,
        };
      });
    }
  }

  return <MediaManager assets={assets} role={staff.role} />;
}
