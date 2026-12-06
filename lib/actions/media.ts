"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getFingerprint } from "@/lib/server/request";

export interface MediaActionState {
  error?: string;
  message?: string;
}

const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/quicktime",
];

export async function uploadMediaAction(_prev: MediaActionState, fd: FormData): Promise<MediaActionState> {
  const staff = await assertStaff("media");
  const file = fd.get("file") as File | null;
  const credit = String(fd.get("credit") ?? "").trim();
  const caption = String(fd.get("caption") ?? "").trim();
  const altText = String(fd.get("alt_text") ?? "").trim();
  const tag = String(fd.get("tag") ?? "connects").trim();

  if (!file || !(file instanceof File) || file.size === 0) {
    return { error: "Please select an image or video file to upload." };
  }

  if (!ALLOWED_MIME.includes(file.type)) {
    return { error: "Unsupported file type. Use JPEG, PNG, WEBP, AVIF, MP4, or MOV." };
  }

  // 15 MB for image, 50 MB for video
  const maxBytes = file.type.startsWith("video/") ? 52428800 : 15728640;
  if (file.size > maxBytes) {
    return { error: `File is too large. Max size is ${maxBytes / (1024 * 1024)}MB.` };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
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
        contentType: file.type,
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
      kind: file.type.startsWith("video/") ? "video" : "image",
      mime: file.type,
      bytes: file.size,
      credit: credit || staff.displayName || "Staff Photographer",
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
      p_after: { bucket, storagePath, tags },
      p_ip_hash: fp.ipHash,
    });
  } catch (err: any) {
    console.error("[media] unexpected upload error:", err);
    return { error: "Unexpected upload error: " + err.message };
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

  const { data: asset } = await admin.from("media_assets").select("*").eq("id", id).maybeSingle();
  if (!asset || asset.bucket === "media-public") return;

  // Move or copy from media-private to media-public
  try {
    const { data: fileData, error: downloadErr } = await admin.storage.from("media-private").download(asset.storage_path);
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

  await admin.from("media_assets").update({ bucket: "media-public" }).eq("id", id);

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
  const caption = String(fd.get("caption") ?? "").trim();
  const altText = String(fd.get("alt_text") ?? "").trim();
  const tag = String(fd.get("tag") ?? "").trim();

  if (!id) return;
  const admin = getSupabaseAdmin();
  if (!admin) return;

  const tags = tag ? [tag] : [];
  await admin.from("media_assets").update({
    credit: credit || "Staff",
    caption: caption || null,
    alt_text: altText || null,
    tags,
  }).eq("id", id);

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

  const { data: asset } = await admin.from("media_assets").select("bucket, storage_path").eq("id", id).maybeSingle();
  if (asset) {
    await admin.storage.from(asset.bucket).remove([asset.storage_path]);
    await admin.from("media_assets").delete().eq("id", id);
  }

  revalidatePath("/backstage/media");
  revalidatePath("/gallery");
}
