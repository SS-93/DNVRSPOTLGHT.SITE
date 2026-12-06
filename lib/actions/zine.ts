"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getFingerprint } from "@/lib/server/request";

export interface ZineIssue {
  id: string;
  title: string;
  issueNumber: number;
  season: string;
  description: string;
  coverUrl: string;
  kind: "pdf" | "video" | "carousel";
  assetUrl?: string;
  pages: string[];
  publishedAt: string;
  updatedAt?: string;
}

export interface ZineActionState {
  error?: string;
  message?: string;
}

export interface ZineSignedUploadResult {
  signedUrl?: string;
  path?: string;
  publicUrl?: string;
  error?: string;
}

export interface SaveZineIssueInput {
  id?: string;
  title: string;
  issueNumber: number;
  season: string;
  description: string;
  kind: "pdf" | "video" | "carousel";
  coverUrl: string;
  assetUrl?: string;
  pages: string[];
}

export interface SaveZineIssueResult {
  error?: string;
  message?: string;
  issue?: ZineIssue;
}

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const ASSET_MIME_TYPES = new Set([
  "application/pdf",
  "video/mp4",
  "video/quicktime",
]);

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  pdf: "application/pdf",
  mp4: "video/mp4",
  mov: "video/quicktime",
};

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

function resolveSafeExt(filename: string, contentType: string, fallback: string): string {
  const rawExt = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  if (rawExt && EXT_TO_MIME[rawExt]) return rawExt;
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  if (contentType === "image/avif") return "avif";
  if (contentType === "image/jpeg") return "jpg";
  if (contentType === "application/pdf") return "pdf";
  if (contentType === "video/mp4") return "mp4";
  if (contentType === "video/quicktime") return "mov";
  return fallback;
}

export async function createZineSignedUploadAction(input: {
  issueId: string;
  filename: string;
  contentType: string;
  role: "cover" | "asset" | "page";
  pageIndex?: number;
}): Promise<ZineSignedUploadResult> {
  const staff = await assertStaff("content");

  const safeIssueId = sanitizeId(String(input.issueId ?? "").trim());
  if (!safeIssueId) {
    return { error: "Invalid issue identifier." };
  }

  const filename = String(input.filename ?? "").trim();
  const rawExt = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  const contentType = String(input.contentType ?? "").trim().toLowerCase() || EXT_TO_MIME[rawExt] || "";

  if (input.role === "cover" || input.role === "page") {
    if (!IMAGE_MIME_TYPES.has(contentType)) {
      return { error: "Cover and spread pages must be JPEG, PNG, WEBP, or AVIF images." };
    }
  } else if (input.role === "asset") {
    if (!ASSET_MIME_TYPES.has(contentType)) {
      return { error: "Primary zine asset must be a PDF, MP4, or MOV file." };
    }
  } else {
    return { error: "Invalid upload role." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const stamp = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const ext = resolveSafeExt(filename, contentType, input.role === "asset" ? "pdf" : "jpg");

  let safeName: string;
  if (input.role === "cover") {
    safeName = `cover_${stamp}.${ext}`;
  } else if (input.role === "asset") {
    safeName = `asset_${stamp}.${ext}`;
  } else {
    const idx = Math.max(1, Number.isFinite(input.pageIndex) ? Number(input.pageIndex) + 1 : 1);
    safeName = `page_${idx}_${stamp}.${ext}`;
  }

  const storagePath = `${staff.orgId}/zines/${safeIssueId}/${safeName}`;

  const { data, error } = await admin.storage
    .from("zines")
    .createSignedUploadUrl(storagePath, { upsert: true });

  if (error || !data?.signedUrl) {
    console.error("[zine] signed upload URL error:", error?.message);
    return { error: "Could not initialize storage upload: " + (error?.message ?? "Unknown error") };
  }

  const publicUrl = admin.storage.from("zines").getPublicUrl(storagePath).data.publicUrl;

  return {
    signedUrl: data.signedUrl,
    path: data.path,
    publicUrl,
  };
}

export async function saveZineIssueAction(payload: SaveZineIssueInput): Promise<SaveZineIssueResult> {
  const staff = await assertStaff("content");

  const title = String(payload.title ?? "").trim();
  const coverUrl = String(payload.coverUrl ?? "").trim();
  const season = String(payload.season ?? "2026 / 2027").trim() || "2026 / 2027";
  const description = String(payload.description ?? "").trim();
  const parsedNum = Number(payload.issueNumber);
  const issueNumber = Number.isFinite(parsedNum) && parsedNum > 0 ? Math.floor(parsedNum) : 1;
  const kind: "pdf" | "video" | "carousel" =
    payload.kind === "pdf" || payload.kind === "video" || payload.kind === "carousel"
      ? payload.kind
      : "carousel";
  const assetUrl = String(payload.assetUrl ?? "").trim() || undefined;

  if (!title) return { error: "Please enter a zine title." };
  if (!coverUrl) return { error: "A cover image is required." };

  const cleanedPages = Array.isArray(payload.pages)
    ? payload.pages.map((p) => String(p ?? "").trim()).filter(Boolean)
    : [];
  const pages = cleanedPages.length > 0 ? cleanedPages : [coverUrl];

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  try {
    const { data: orgData, error: fetchErr } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    if (fetchErr) {
      console.error("[zine] fetch org error:", fetchErr.message);
      return { error: "Failed to load current publications: " + fetchErr.message };
    }

    const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    const existingZines = Array.isArray(currentOverrides.zines)
      ? (currentOverrides.zines as ZineIssue[])
      : [];

    const nowIso = new Date().toISOString();
    const requestedId = payload.id ? sanitizeId(String(payload.id).trim()) : "";
    const existingIndex = requestedId ? existingZines.findIndex((z) => z.id === requestedId) : -1;
    const isUpdate = existingIndex !== -1;

    let savedIssue: ZineIssue;
    let updatedZines: ZineIssue[];
    let beforeSnapshot: Record<string, unknown> | null = null;

    if (isUpdate) {
      const prev = existingZines[existingIndex];
      beforeSnapshot = {
        title: prev.title,
        issueNumber: prev.issueNumber,
        kind: prev.kind,
        pagesCount: prev.pages?.length ?? 0,
      };
      savedIssue = {
        id: prev.id,
        title,
        issueNumber,
        season,
        description,
        coverUrl,
        kind,
        assetUrl,
        pages,
        publishedAt: prev.publishedAt || nowIso,
        updatedAt: nowIso,
      };
      updatedZines = existingZines.map((z, idx) => (idx === existingIndex ? savedIssue : z));
    } else {
      const issueId = requestedId || crypto.randomUUID();
      savedIssue = {
        id: issueId,
        title,
        issueNumber,
        season,
        description,
        coverUrl,
        kind,
        assetUrl,
        pages,
        publishedAt: nowIso,
      };
      updatedZines = [savedIssue, ...existingZines];
    }

    const { error: updateErr } = await admin
      .from("organizations")
      .update({
        config_overrides: { ...currentOverrides, zines: updatedZines },
      })
      .eq("id", staff.orgId);

    if (updateErr) {
      console.error("[zine] save org config error:", updateErr.message);
      return { error: "Failed to save publication: " + updateErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: isUpdate ? "zine.updated" : "zine.published",
      p_entity: "zines",
      p_entity_id: savedIssue.id,
      p_before: beforeSnapshot,
      p_after: { title, issueNumber, kind, pagesCount: pages.length, hasAsset: Boolean(assetUrl) },
      p_ip_hash: fp.ipHash,
    });

    revalidatePath("/zine");
    revalidatePath("/extras");
    revalidatePath("/backstage/zine");

    return {
      issue: savedIssue,
      message: isUpdate
        ? `Successfully updated "${title}"!`
        : `Successfully published "${title}"!`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[zine] unexpected save error:", err);
    return { error: "Unexpected error: " + message };
  }
}

export async function uploadZineIssueAction(_prev: ZineActionState, fd: FormData): Promise<ZineActionState> {
  const staff = await assertStaff("content");
  const title = String(fd.get("title") ?? "").trim();
  const issueNumber = parseInt(String(fd.get("issue_number") ?? "1"), 10) || 1;
  const season = String(fd.get("season") ?? "2026 / 2027").trim();
  const description = String(fd.get("description") ?? "").trim();
  const kind = String(fd.get("kind") ?? "carousel") as "pdf" | "video" | "carousel";

  const coverFile = fd.get("cover_file") as File | null;
  const primaryFile = fd.get("primary_file") as File | null;
  const pageFiles = fd.getAll("page_files") as File[];

  if (!title) return { error: "Please enter a zine title." };
  if (!coverFile || !(coverFile instanceof File) || coverFile.size === 0) {
    return { error: "A cover image is required (JPEG, PNG, or WEBP)." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const issueId = crypto.randomUUID();
  const baseFolder = `${staff.orgId}/zines/${issueId}`;

  try {
    const coverExt = resolveSafeExt(coverFile.name, coverFile.type, "jpg");
    const coverPath = `${baseFolder}/cover.${coverExt}`;
    const coverBuf = Buffer.from(await coverFile.arrayBuffer());

    const { error: coverErr } = await admin.storage
      .from("zines")
      .upload(coverPath, coverBuf, { contentType: coverFile.type, upsert: true });

    if (coverErr) {
      console.error("[zine] cover upload error:", coverErr.message);
      return { error: "Failed to upload cover: " + coverErr.message };
    }

    const coverUrl = admin.storage.from("zines").getPublicUrl(coverPath).data.publicUrl;

    let assetUrl: string | undefined = undefined;
    if (primaryFile && primaryFile instanceof File && primaryFile.size > 0) {
      const assetExt = resolveSafeExt(primaryFile.name, primaryFile.type, "pdf");
      const assetPath = `${baseFolder}/asset.${assetExt}`;
      const assetBuf = Buffer.from(await primaryFile.arrayBuffer());

      const { error: assetErr } = await admin.storage
        .from("zines")
        .upload(assetPath, assetBuf, { contentType: primaryFile.type, upsert: true });

      if (assetErr) {
        console.error("[zine] primary asset upload error:", assetErr.message);
        return { error: "Failed to upload primary asset: " + assetErr.message };
      }
      assetUrl = admin.storage.from("zines").getPublicUrl(assetPath).data.publicUrl;
    }

    const pages: string[] = [];
    for (let i = 0; i < pageFiles.length; i++) {
      const pageFile = pageFiles[i];
      if (pageFile instanceof File && pageFile.size > 0) {
        const pageExt = resolveSafeExt(pageFile.name, pageFile.type, "jpg");
        const pagePath = `${baseFolder}/page_${i + 1}.${pageExt}`;
        const pageBuf = Buffer.from(await pageFile.arrayBuffer());

        const { error: pageErr } = await admin.storage
          .from("zines")
          .upload(pagePath, pageBuf, { contentType: pageFile.type, upsert: true });

        if (!pageErr) {
          pages.push(admin.storage.from("zines").getPublicUrl(pagePath).data.publicUrl);
        }
      }
    }

    const res = await saveZineIssueAction({
      id: issueId,
      title,
      issueNumber,
      season,
      description,
      kind,
      coverUrl,
      assetUrl,
      pages,
    });

    if (res.error) return { error: res.error };
    return { message: res.message };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[zine] unexpected error:", err);
    return { error: "Unexpected error: " + message };
  }
}

export async function deleteZineIssueAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingZines = Array.isArray(currentOverrides.zines)
    ? (currentOverrides.zines as ZineIssue[])
    : [];
  const target = existingZines.find((z) => z.id === id);
  const updatedZines = existingZines.filter((z) => z.id !== id);

  await admin
    .from("organizations")
    .update({
      config_overrides: { ...currentOverrides, zines: updatedZines },
    })
    .eq("id", staff.orgId);

  if (target) {
    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "zine.deleted",
      p_entity: "zines",
      p_entity_id: id,
      p_before: { title: target.title, issueNumber: target.issueNumber },
      p_after: null,
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/zine");
  revalidatePath("/extras");
  revalidatePath("/backstage/zine");
}
