"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getFingerprint } from "@/lib/server/request";

export interface GalleryAlbum {
  id: string;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
}

export interface MediaActionState {
  error?: string;
  message?: string;
}

export interface AlbumActionState {
  error?: string;
  message?: string;
}

export interface MediaSignedUploadResult {
  id?: string;
  bucket?: string;
  storagePath?: string;
  kind?: "image" | "video";
  signedUrl?: string;
  error?: string;
}

const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/quicktime",
];

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  mp4: "video/mp4",
  mov: "video/quicktime",
};

function resolveMediaMime(filename: string, contentType: string): string {
  const normalized = String(contentType ?? "").trim().toLowerCase();
  if (ALLOWED_MIME.includes(normalized)) return normalized;
  const ext = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  return EXT_TO_MIME[ext] ?? normalized;
}

function resolveMediaExt(filename: string, mime: string): string {
  const rawExt = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  if (rawExt && EXT_TO_MIME[rawExt]) return rawExt;
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/avif") return "avif";
  if (mime === "video/mp4") return "mp4";
  if (mime === "video/quicktime") return "mov";
  return "jpg";
}

function slugifyAlbum(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "album";
}

// ============================================================
// Signed-URL Direct Media Upload (bypasses Vercel 4.5MB limit)
// ============================================================

export async function createMediaSignedUploadAction(input: {
  filename: string;
  contentType: string;
  bytes: number;
}): Promise<MediaSignedUploadResult> {
  const staff = await assertStaff("media");

  const filename = String(input.filename ?? "").trim();
  const mime = resolveMediaMime(filename, input.contentType);
  const bytes = Number(input.bytes);

  if (!filename || !Number.isFinite(bytes) || bytes <= 0) {
    return { error: "Please select an image or video file to upload." };
  }

  if (!ALLOWED_MIME.includes(mime)) {
    return { error: "Unsupported file type. Use JPEG, PNG, WEBP, AVIF, MP4, or MOV." };
  }

  const isVideo = mime.startsWith("video/");
  const maxBytes = isVideo ? 52428800 : 15728640; // 50 MB video, 15 MB image
  if (bytes > maxBytes) {
    return { error: `File is too large. Max size is ${maxBytes / (1024 * 1024)}MB.` };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const ext = resolveMediaExt(filename, mime);
  const id = crypto.randomUUID();
  const storagePath = `${staff.orgId}/${year}/${month}/${id}.${ext}`;

  const isAutoApproved = staff.role === "owner" || staff.role === "editor";
  const bucket = isAutoApproved ? "media-public" : "media-private";

  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath, { upsert: true });

  if (error || !data?.signedUrl) {
    console.error("[media] signed upload URL error:", error?.message);
    return { error: "Failed to prepare storage upload: " + (error?.message ?? "Unknown error") };
  }

  return {
    id,
    bucket,
    storagePath,
    kind: isVideo ? "video" : "image",
    signedUrl: data.signedUrl,
  };
}

export async function commitMediaAssetAction(input: {
  id: string;
  bucket: string;
  storagePath: string;
  kind: "image" | "video";
  mime: string;
  bytes: number;
  credit: string;
  location: string;
  caption: string;
  altText: string;
  tag: string;
}): Promise<MediaActionState> {
  const staff = await assertStaff("media");

  const id = String(input.id ?? "").trim();
  const storagePath = String(input.storagePath ?? "").trim();
  const expectedBucket =
    staff.role === "owner" || staff.role === "editor" ? "media-public" : "media-private";
  const bucket = input.bucket === expectedBucket ? input.bucket : expectedBucket;
  const mime = resolveMediaMime(storagePath, input.mime);
  const bytes = Number(input.bytes);

  if (!id || !storagePath || !storagePath.startsWith(`${staff.orgId}/`)) {
    return { error: "Invalid upload payload." };
  }

  if (!ALLOWED_MIME.includes(mime)) {
    return { error: "Unsupported file type." };
  }

  const maxBytes = mime.startsWith("video/") ? 52428800 : 15728640;
  if (!Number.isFinite(bytes) || bytes <= 0 || bytes > maxBytes) {
    return { error: "Invalid file size." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const credit = String(input.credit ?? "").trim();
  const location = String(input.location ?? "").trim();
  const caption = String(input.caption ?? "").trim();
  const altText = String(input.altText ?? "").trim();
  const tag = String(input.tag ?? "").trim();
  const tags = tag ? [tag] : [];
  const kind: "image" | "video" = mime.startsWith("video/") ? "video" : "image";

  try {
    const { error: dbErr } = await admin.from("media_assets").insert({
      id,
      org_id: staff.orgId,
      storage_path: storagePath,
      bucket,
      kind,
      mime,
      bytes,
      credit: credit || staff.displayName || "Staff Photographer",
      location: location || null,
      alt_text: altText || caption || "Denver Spotlight media",
      caption: caption || null,
      tags,
      uploaded_by: staff.userId,
    });

    if (dbErr) {
      console.error("[media] db insert error:", dbErr.message);
      return { error: "Failed to record asset: " + dbErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "media.uploaded",
      p_entity: "media_assets",
      p_entity_id: id,
      p_before: null,
      p_after: { bucket, storagePath, tags, location: location || null },
      p_ip_hash: fp.ipHash,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[media] unexpected commit error:", err);
    return { error: "Unexpected error: " + message };
  }

  revalidatePath("/backstage/media");
  revalidatePath("/gallery");
  return { message: "Media uploaded successfully!" };
}

// ============================================================
// Legacy FormData Media Upload (kept for compatibility)
// ============================================================

export async function uploadMediaAction(_prev: MediaActionState, fd: FormData): Promise<MediaActionState> {
  const staff = await assertStaff("media");
  const file = fd.get("file") as File | null;
  const credit = String(fd.get("credit") ?? "").trim();
  const location = String(fd.get("location") ?? "").trim();
  const caption = String(fd.get("caption") ?? "").trim();
  const altText = String(fd.get("alt_text") ?? "").trim();
  const tag = String(fd.get("tag") ?? "connects").trim();

  if (!file || !(file instanceof File) || file.size === 0) {
    return { error: "Please select an image or video file to upload." };
  }

  const mime = resolveMediaMime(file.name, file.type);
  if (!ALLOWED_MIME.includes(mime)) {
    return { error: "Unsupported file type. Use JPEG, PNG, WEBP, AVIF, MP4, or MOV." };
  }

  // 15 MB for image, 50 MB for video
  const maxBytes = mime.startsWith("video/") ? 52428800 : 15728640;
  if (file.size > maxBytes) {
    return { error: `File is too large. Max size is ${maxBytes / (1024 * 1024)}MB.` };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const ext = resolveMediaExt(file.name, mime);
  const uuid = crypto.randomUUID();
  const storagePath = `${staff.orgId}/${year}/${month}/${uuid}.${ext}`;

  // Default bucket: media-public for owner/editor, media-private for media role
  const isAutoApproved = staff.role === "owner" || staff.role === "editor";
  const bucket = isAutoApproved ? "media-public" : "media-private";

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await admin.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: mime,
        upsert: true,
      });

    if (uploadErr) {
      console.error("[media] storage upload error:", uploadErr.message);
      return { error: "Failed to upload file to storage: " + uploadErr.message };
    }

    const tags = tag ? [tag] : [];

    const { error: dbErr } = await admin.from("media_assets").insert({
      id: uuid,
      org_id: staff.orgId,
      storage_path: storagePath,
      bucket,
      kind: mime.startsWith("video/") ? "video" : "image",
      mime,
      bytes: file.size,
      credit: credit || staff.displayName || "Staff Photographer",
      location: location || null,
      alt_text: altText || caption || file.name,
      caption: caption || null,
      tags,
      uploaded_by: staff.userId,
    });

    if (dbErr) {
      console.error("[media] db insert error:", dbErr.message);
      return { error: "Failed to record asset: " + dbErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "media.uploaded",
      p_entity: "media_assets",
      p_entity_id: uuid,
      p_before: null,
      p_after: { bucket, storagePath, tags, location: location || null },
      p_ip_hash: fp.ipHash,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[media] unexpected upload error:", err);
    return { error: "Unexpected upload error: " + message };
  }

  revalidatePath("/backstage/media");
  revalidatePath("/gallery");
  return { message: "Media uploaded successfully!" };
}

export async function approveMediaAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("media");
  if (staff.role !== "owner" && staff.role !== "editor") return;

  const id = String(fd.get("id") ?? "");
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: asset } = await admin
    .from("media_assets")
    .select("*")
    .eq("id", id)
    .eq("org_id", staff.orgId)
    .maybeSingle();
  if (!asset || asset.bucket === "media-public") return;

  // Move or copy from media-private to media-public
  try {
    const { data: fileData, error: downloadErr } = await admin.storage
      .from("media-private")
      .download(asset.storage_path);
    if (!downloadErr && fileData) {
      const buffer = Buffer.from(await fileData.arrayBuffer());
      await admin.storage.from("media-public").upload(asset.storage_path, buffer, {
        contentType: asset.mime || "image/jpeg",
        upsert: true,
      });
      await admin.storage.from("media-private").remove([asset.storage_path]);
    }
  } catch (e) {
    console.warn("[media] move storage warning:", e);
  }

  await admin
    .from("media_assets")
    .update({ bucket: "media-public" })
    .eq("id", id)
    .eq("org_id", staff.orgId);

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "media.approved",
    p_entity: "media_assets",
    p_entity_id: id,
    p_before: null,
    p_after: { bucket: "media-public" },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/backstage/media");
  revalidatePath("/gallery");
}

export async function updateMediaAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("media");
  const id = String(fd.get("id") ?? "");
  const credit = String(fd.get("credit") ?? "").trim();
  const location = String(fd.get("location") ?? "").trim();
  const caption = String(fd.get("caption") ?? "").trim();
  const hasAltField = fd.has("alt_text");
  const altText = String(fd.get("alt_text") ?? "").trim();
  const tag = String(fd.get("tag") ?? "").trim();

  if (!id) return;
  const admin = getSupabaseAdmin();
  if (!admin) return;

  const tags = tag ? [tag] : [];
  const updatePayload: Record<string, unknown> = {
    credit: credit || "Staff",
    location: location || null,
    caption: caption || null,
    tags,
  };
  if (hasAltField) {
    updatePayload.alt_text = altText || null;
  }

  await admin
    .from("media_assets")
    .update(updatePayload)
    .eq("id", id)
    .eq("org_id", staff.orgId);

  revalidatePath("/backstage/media");
  revalidatePath("/gallery");
}

export async function deleteMediaAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("media");
  if (staff.role !== "owner" && staff.role !== "editor") return;

  const id = String(fd.get("id") ?? "");
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: asset } = await admin
    .from("media_assets")
    .select("bucket, storage_path")
    .eq("id", id)
    .eq("org_id", staff.orgId)
    .maybeSingle();

  if (asset) {
    await admin.storage.from(asset.bucket).remove([asset.storage_path]);
    await admin.from("media_assets").delete().eq("id", id).eq("org_id", staff.orgId);
  }

  revalidatePath("/backstage/media");
  revalidatePath("/gallery");
}

// ============================================================
// Gallery Albums CRUD (Task 14)
// ============================================================

export async function createAlbumAction(
  _prev: AlbumActionState,
  fd: FormData
): Promise<AlbumActionState> {
  const staff = await assertStaff("media");

  const title = String(fd.get("title") ?? "").trim();
  const rawSlug = String(fd.get("slug") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const rawOrder = parseInt(String(fd.get("sort_order") ?? "0"), 10);
  const sortOrder = Number.isFinite(rawOrder) ? rawOrder : 0;

  if (!title) {
    return { error: "Please enter an album title." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const baseSlug = slugifyAlbum(rawSlug || title);

  try {
    // Check for slug collisions within this organization
    const { data: existingSlugs } = await admin
      .from("gallery_albums")
      .select("slug")
      .eq("org_id", staff.orgId);

    const used = new Set((existingSlugs ?? []).map((r) => String(r.slug)));
    let slug = baseSlug;
    let suffix = 2;
    while (used.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const { data: created, error: insertErr } = await admin
      .from("gallery_albums")
      .insert({
        org_id: staff.orgId,
        slug,
        title,
        description: description || null,
        sort_order: sortOrder,
      })
      .select("id, slug, title")
      .single();

    if (insertErr || !created) {
      console.error("[albums] create error:", insertErr?.message);
      return { error: "Failed to create album: " + (insertErr?.message ?? "Unknown error") };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "album.created",
      p_entity: "gallery_albums",
      p_entity_id: created.id,
      p_before: null,
      p_after: { slug: created.slug, title, description: description || null, sort_order: sortOrder },
      p_ip_hash: fp.ipHash,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[albums] unexpected create error:", err);
    return { error: "Unexpected error: " + message };
  }

  revalidatePath("/gallery");
  revalidatePath("/backstage/media");
  return { message: `Created album "${title}"!` };
}

export async function updateAlbumAction(
  _prev: AlbumActionState,
  fd: FormData
): Promise<AlbumActionState> {
  const staff = await assertStaff("media");

  const id = String(fd.get("id") ?? "").trim();
  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const rawOrder = parseInt(String(fd.get("sort_order") ?? "0"), 10);
  const sortOrder = Number.isFinite(rawOrder) ? rawOrder : 0;

  if (!id) return { error: "Missing album ID." };
  if (!title) return { error: "Album title cannot be empty." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  try {
    const { data: before } = await admin
      .from("gallery_albums")
      .select("slug, title, description, sort_order")
      .eq("id", id)
      .eq("org_id", staff.orgId)
      .maybeSingle();

    if (!before) return { error: "Album not found." };

    const { error: updateErr } = await admin
      .from("gallery_albums")
      .update({
        title,
        description: description || null,
        sort_order: sortOrder,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("org_id", staff.orgId);

    if (updateErr) {
      console.error("[albums] update error:", updateErr.message);
      return { error: "Failed to update album: " + updateErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "album.updated",
      p_entity: "gallery_albums",
      p_entity_id: id,
      p_before: before,
      p_after: { slug: before.slug, title, description: description || null, sort_order: sortOrder },
      p_ip_hash: fp.ipHash,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[albums] unexpected update error:", err);
    return { error: "Unexpected error: " + message };
  }

  revalidatePath("/gallery");
  revalidatePath("/backstage/media");
  return { message: `Updated album "${title}"!` };
}

export async function deleteAlbumAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("media");
  if (staff.role !== "owner" && staff.role !== "editor") return;

  const id = String(fd.get("id") ?? "").trim();
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: before } = await admin
    .from("gallery_albums")
    .select("slug, title")
    .eq("id", id)
    .eq("org_id", staff.orgId)
    .maybeSingle();

  if (!before) return;

  await admin
    .from("gallery_albums")
    .delete()
    .eq("id", id)
    .eq("org_id", staff.orgId);

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "album.deleted",
    p_entity: "gallery_albums",
    p_entity_id: id,
    p_before: before,
    p_after: null,
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/gallery");
  revalidatePath("/backstage/media");
}

/**
 * Staff action: Persist drag-and-drop / arrow display order for gallery photos.
 * Updates `media_assets.sort_order` sequentially and revalidates `/gallery`.
 */
export async function reorderMediaAssetsAction(orderedIds: string[]): Promise<{ error?: string }> {
  const staff = await assertStaff("media");
  if (!orderedIds.length) return {};

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const updates = orderedIds.map((id, idx) =>
    admin
      .from("media_assets")
      .update({ sort_order: idx + 1 })
      .eq("id", id)
      .eq("org_id", staff.orgId),
  );

  const results = await Promise.all(updates);
  const firstErr = results.find((r) => r.error)?.error;
  if (firstErr) {
    console.error("[media] reorder failed:", firstErr.message);
    return { error: "Failed to save photo order: " + firstErr.message };
  }

  try {
    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "media.reordered",
      p_entity: "media_assets",
      p_entity_id: orderedIds[0] ?? staff.orgId,
      p_before: null,
      p_after: { count: orderedIds.length },
      p_ip_hash: fp.ipHash,
    });
  } catch {
    // non-fatal audit log
  }

  revalidatePath("/gallery");
  revalidatePath("/backstage/media");
  return {};
}
