"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import {
  normalizeSponsorsCms,
  SPONSOR_TIER_ORDER,
  type SponsorItem,
  type SponsorTier,
} from "@/lib/sponsors-config";

export interface SponsorActionState {
  error?: string;
  message?: string;
}

const VALID_TIERS = new Set<SponsorTier>(SPONSOR_TIER_ORDER);

/** Staff action: Save Sponsors page intro copy and optional sponsorship deck link */
export async function saveSponsorsCopyAction(
  _prev: SponsorActionState,
  fd: FormData,
): Promise<SponsorActionState> {
  const staff = await assertStaff("content");
  const headline = String(fd.get("headline") ?? "").trim();
  const intro = String(fd.get("intro") ?? "").trim();
  const deckUrl = String(fd.get("deck_url") ?? "").trim();

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeSponsorsCms(overrides.sponsors_cms);

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        sponsors_cms: {
          ...current,
          headline: headline || current.headline,
          intro: intro || current.intro,
          deckUrl,
        },
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Failed to save sponsors settings: " + error.message };

  revalidatePath("/get-involved/sponsors");
  revalidatePath("/events/awards");
  revalidatePath("/backstage/sponsors");
  return { message: "Sponsors page settings saved!" };
}

/** Staff action: Create or update a Sponsor with direct logo & featured media upload */
export async function saveSponsorAction(
  _prev: SponsorActionState,
  fd: FormData,
): Promise<SponsorActionState> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  const rawTier = String(fd.get("tier") ?? "community").trim().toLowerCase() as SponsorTier;
  const tier: SponsorTier = VALID_TIERS.has(rawTier) ? rawTier : "community";
  const websiteUrl = String(fd.get("website_url") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const active = String(fd.get("active") ?? "on") !== "off";
  const existingLogoUrl = String(fd.get("existing_logo_url") ?? "").trim() || undefined;
  const existingBannerUrl = String(fd.get("existing_banner_url") ?? "").trim() || undefined;
  const logoFile = fd.get("logo_file") as File | null;
  const bannerFile = fd.get("banner_file") as File | null;

  if (!name) return { error: "Please enter the sponsor or partner name." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const sponsorId = id || `sp_${crypto.randomUUID().slice(0, 10)}`;
  let logoUrl = existingLogoUrl;
  let bannerUrl = existingBannerUrl;

  if (logoFile && logoFile instanceof File && logoFile.size > 0) {
    const ext = logoFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `${staff.orgId}/sponsors/${sponsorId}_logo_${Date.now()}.${ext}`;
    const buf = Buffer.from(await logoFile.arrayBuffer());
    const { error: upErr } = await admin.storage.from("media-public").upload(path, buf, {
      contentType: logoFile.type || "image/png",
      upsert: true,
    });
    if (upErr) return { error: "Failed to upload sponsor logo: " + upErr.message };
    logoUrl = admin.storage.from("media-public").getPublicUrl(path).data.publicUrl;
  }

  if (bannerFile && bannerFile instanceof File && bannerFile.size > 0) {
    const ext = bannerFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${staff.orgId}/sponsors/${sponsorId}_media_${Date.now()}.${ext}`;
    const buf = Buffer.from(await bannerFile.arrayBuffer());
    const { error: upErr } = await admin.storage.from("media-public").upload(path, buf, {
      contentType: bannerFile.type || "image/jpeg",
      upsert: true,
    });
    if (upErr) return { error: "Failed to upload sponsor media: " + upErr.message };
    bannerUrl = admin.storage.from("media-public").getPublicUrl(path).data.publicUrl;
  }

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeSponsorsCms(overrides.sponsors_cms);
  const nowIso = new Date().toISOString();

  let updatedSponsors: SponsorItem[];
  if (id && current.sponsors.some((s) => s.id === id)) {
    updatedSponsors = current.sponsors.map((s) =>
      s.id === id
        ? {
            ...s,
            name,
            tier,
            logoUrl,
            bannerUrl,
            websiteUrl: websiteUrl || undefined,
            description: description || undefined,
            active,
            updatedAt: nowIso,
          }
        : s,
    );
  } else {
    const nextSponsor: SponsorItem = {
      id: sponsorId,
      name,
      tier,
      logoUrl,
      bannerUrl,
      websiteUrl: websiteUrl || undefined,
      description: description || undefined,
      active,
      sortOrder: current.sponsors.length + 1,
      createdAt: nowIso,
    };
    updatedSponsors = [...current.sponsors, nextSponsor];
  }

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        sponsors_cms: {
          ...current,
          sponsors: updatedSponsors,
        },
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Failed to save sponsor: " + error.message };

  revalidatePath("/get-involved/sponsors");
  revalidatePath("/events/awards");
  revalidatePath("/backstage/sponsors");
  return { message: id ? `Updated sponsor "${name}"!` : `Added sponsor "${name}"!` };
}

/** Staff action: Delete a sponsor */
export async function deleteSponsorAction(fd: FormData): Promise<void> {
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

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeSponsorsCms(overrides.sponsors_cms);

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        sponsors_cms: {
          ...current,
          sponsors: current.sponsors.filter((s) => s.id !== id),
        },
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/get-involved/sponsors");
  revalidatePath("/events/awards");
  revalidatePath("/backstage/sponsors");
}

/** Staff action: Reorder sponsors */
export async function reorderSponsorsAction(orderedIds: string[]): Promise<void> {
  const staff = await assertStaff("content");
  if (!orderedIds.length) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeSponsorsCms(overrides.sponsors_cms);
  const rank = new Map(orderedIds.map((id, idx) => [id, idx + 1]));

  const reordered = [...current.sponsors]
    .map((s) => ({
      ...s,
      sortOrder: rank.get(s.id) ?? current.sponsors.length + 100,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        sponsors_cms: {
          ...current,
          sponsors: reordered,
        },
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/get-involved/sponsors");
  revalidatePath("/events/awards");
  revalidatePath("/backstage/sponsors");
}
