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
}

export interface ZineActionState {
  error?: string;
  message?: string;
}

export async function uploadZineIssueAction(_prev: ZineActionState, fd: FormData): Promise<ZineActionState> {
  const staff = await assertStaff("content");
  const title = String(fd.get("title") ?? "").trim();
  const issueNumber = parseInt(String(fd.get("issue_number") ?? "1"), 10) || 1;
  const season = String(fd.get("season") ?? "2026 / 2027").trim();
  const description = String(fd.get("description") ?? "").trim();
  const kind = (String(fd.get("kind") ?? "carousel") as "pdf" | "video" | "carousel");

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
    // 1. Upload Cover
    const coverExt = coverFile.name.split(".").pop()?.toLowerCase() || "jpg";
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

    // 2. Upload Primary Asset (PDF or Video) if provided
    let assetUrl: string | undefined = undefined;
    if (primaryFile && primaryFile instanceof File && primaryFile.size > 0) {
      const assetExt = primaryFile.name.split(".").pop()?.toLowerCase() || "pdf";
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

    // 3. Upload Multi-Page Spreads if provided
    const pages: string[] = [];
    for (let i = 0; i < pageFiles.length; i++) {
      const pageFile = pageFiles[i];
      if (pageFile instanceof File && pageFile.size > 0) {
        const pageExt = pageFile.name.split(".").pop()?.toLowerCase() || "jpg";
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

    // If no individual spreads uploaded, use cover as first page
    if (pages.length === 0) {
      pages.push(coverUrl);
    }

    const newIssue: ZineIssue = {
      id: issueId,
      title,
      issueNumber,
      season,
      description,
      coverUrl,
      kind,
      assetUrl,
      pages,
      publishedAt: new Date().toISOString(),
    };

    // 4. Update organizations.config_overrides
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    const currentOverrides = (orgData?.config_overrides as Record<string, any>) ?? {};
    const existingZines = (currentOverrides.zines as ZineIssue[]) ?? [];
    const updatedZines = [newIssue, ...existingZines];

    await admin
      .from("organizations")
      .update({
        config_overrides: { ...currentOverrides, zines: updatedZines },
      })
      .eq("id", staff.orgId);

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "zine.published",
      p_entity: "zines",
      p_entity_id: issueId,
      p_before: null,
      p_after: { title, issueNumber, kind },
      p_ip_hash: fp.ipHash,
    });
  } catch (err: any) {
    console.error("[zine] unexpected error:", err);
    return { error: "Unexpected error: " + err.message };
  }

  revalidatePath("/zine");
  revalidatePath("/extras");
  revalidatePath("/backstage/zine");
  return { message: `Successfully published "${title}"!` };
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

  const currentOverrides = (orgData?.config_overrides as Record<string, any>) ?? {};
  const existingZines = (currentOverrides.zines as ZineIssue[]) ?? [];
  const updatedZines = existingZines.filter((z) => z.id !== id);

  await admin
    .from("organizations")
    .update({
      config_overrides: { ...currentOverrides, zines: updatedZines },
    })
    .eq("id", staff.orgId);

  revalidatePath("/zine");
  revalidatePath("/extras");
  revalidatePath("/backstage/zine");
}
