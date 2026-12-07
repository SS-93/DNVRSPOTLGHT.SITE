"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import {
  normalizeDonateConfig,
  type DonationPlatform,
  type DonationPortal,
} from "@/lib/donate-config";

export interface DonateActionState {
  error?: string;
  message?: string;
}

const VALID_PLATFORMS = new Set<DonationPlatform>([
  "cashapp",
  "paypal",
  "venmo",
  "zelle",
  "stripe",
  "givebutter",
  "gofundme",
  "custom",
]);

/** Staff action: Toggle whether /donate is published live to the public */
export async function toggleDonatePublishedAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("content");
  const nextPublished = String(fd.get("published") ?? "") === "true";

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeDonateConfig(overrides.donate_cms);

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        donate_cms: {
          ...current,
          isPublished: nextPublished,
        },
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/donate");
  revalidatePath("/artist-fund");
  revalidatePath("/extras");
  revalidatePath("/backstage/donate");
}

/** Staff action: Save Donate page headline, story, impact bullets, and notes */
export async function saveDonateCopyAction(
  _prev: DonateActionState,
  fd: FormData,
): Promise<DonateActionState> {
  const staff = await assertStaff("content");
  const eyebrow = String(fd.get("eyebrow") ?? "").trim();
  const headline = String(fd.get("headline") ?? "").trim();
  const story = String(fd.get("story") ?? "").trim();
  const goalNote = String(fd.get("goal_note") ?? "").trim();
  const transparencyNote = String(fd.get("transparency_note") ?? "").trim();
  const rawPoints = String(fd.get("impact_points") ?? "");
  const impactPoints = rawPoints
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);

  if (!headline) return { error: "Please enter a headline for the Donate page." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeDonateConfig(overrides.donate_cms);

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        donate_cms: {
          ...current,
          eyebrow: eyebrow || current.eyebrow,
          headline,
          story: story || current.story,
          impactPoints,
          goalNote,
          transparencyNote,
        },
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Failed to save Donate page copy: " + error.message };

  revalidatePath("/donate");
  revalidatePath("/backstage/donate");
  return { message: "Donate page content saved!" };
}

/** Staff action: Add or update a donation portal (Cash App, PayPal, Venmo, Zelle, Stripe, etc.) */
export async function saveDonationPortalAction(
  _prev: DonateActionState,
  fd: FormData,
): Promise<DonateActionState> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  const rawPlatform = String(fd.get("platform") ?? "custom").trim().toLowerCase() as DonationPlatform;
  const platform: DonationPlatform = VALID_PLATFORMS.has(rawPlatform) ? rawPlatform : "custom";
  const label = String(fd.get("label") ?? "").trim();
  const url = String(fd.get("url") ?? "").trim();
  const handle = String(fd.get("handle") ?? "").trim();
  const note = String(fd.get("note") ?? "").trim();
  const active = String(fd.get("active") ?? "on") !== "off";
  const existingQrUrl = String(fd.get("existing_qr_url") ?? "").trim() || undefined;
  const qrFile = fd.get("qr_file") as File | null;

  if (!label) return { error: "Please enter a button/card label (e.g. Cash App or PayPal)." };
  if (!url && !handle) {
    return { error: "Enter either a direct donation link URL or a payment handle (e.g. $cashtag)." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const portalId = id || `don_${crypto.randomUUID().slice(0, 10)}`;
  let qrImageUrl = existingQrUrl;

  if (qrFile && qrFile instanceof File && qrFile.size > 0) {
    const ext = qrFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `${staff.orgId}/donate/${portalId}_qr_${Date.now()}.${ext}`;
    const buf = Buffer.from(await qrFile.arrayBuffer());
    const { error: upErr } = await admin.storage.from("media-public").upload(path, buf, {
      contentType: qrFile.type || "image/png",
      upsert: true,
    });
    if (!upErr) {
      qrImageUrl = admin.storage.from("media-public").getPublicUrl(path).data.publicUrl;
    }
  }

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const current = normalizeDonateConfig(overrides.donate_cms);
  const nowIso = new Date().toISOString();

  let updatedPortals: DonationPortal[];
  if (id && current.portals.some((p) => p.id === id)) {
    updatedPortals = current.portals.map((p) =>
      p.id === id
        ? {
            ...p,
            platform,
            label,
            url,
            handle: handle || undefined,
            note: note || undefined,
            qrImageUrl,
            active,
            updatedAt: nowIso,
          }
        : p,
    );
  } else {
    const nextPortal: DonationPortal = {
      id: portalId,
      platform,
      label,
      url,
      handle: handle || undefined,
      note: note || undefined,
      qrImageUrl,
      active,
      createdAt: nowIso,
    };
    updatedPortals = [...current.portals, nextPortal];
  }

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        donate_cms: {
          ...current,
          portals: updatedPortals,
        },
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Failed to save donation portal: " + error.message };

  revalidatePath("/donate");
  revalidatePath("/backstage/donate");
  return { message: id ? `Updated "${label}"!` : `Added "${label}" donation portal!` };
}

/** Staff action: Delete a donation portal */
export async function deleteDonationPortalAction(fd: FormData): Promise<void> {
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
  const current = normalizeDonateConfig(overrides.donate_cms);

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        donate_cms: {
          ...current,
          portals: current.portals.filter((p) => p.id !== id),
        },
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/donate");
  revalidatePath("/backstage/donate");
}

/** Staff action: Reorder donation portals */
export async function reorderDonationPortalsAction(orderedIds: string[]): Promise<void> {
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
  const current = normalizeDonateConfig(overrides.donate_cms);
  const rank = new Map(orderedIds.map((id, idx) => [id, idx + 1]));

  const reordered = [...current.portals]
    .map((p) => ({
      ...p,
      sortOrder: rank.get(p.id) ?? current.portals.length + 100,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        donate_cms: {
          ...current,
          portals: reordered,
        },
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/donate");
  revalidatePath("/backstage/donate");
}
