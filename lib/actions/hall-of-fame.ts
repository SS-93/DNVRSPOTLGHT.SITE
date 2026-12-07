"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { mintToken } from "@/lib/server/crypto";
import { siteOrigin } from "@/lib/server/staff";
import { sendEmail, teamInboxAddress } from "@/lib/server/mailer";

export type HallOfFameViewTheme = "globe" | "passage" | "grid";

export interface HallOfFameCollection {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  seriesType: "album" | "award_year" | "series";
  yearLabel?: string;
  defaultTheme: HallOfFameViewTheme;
  showIntro: boolean;
  status: "draft" | "published";
  sortOrder: number;
  createdAt: string;
  updatedAt?: string;
}

export interface HallOfFameInductee {
  id: string;
  year: number;
  categoryName: string;
  artistName: string;
  discipline?: string;
  collectionId?: string;
  portraitUrl?: string;
  isMystery?: boolean;
  blurGloss?: boolean;
  bio?: string;
  quote?: string;
  links?: { label: string; url: string }[];
  status: "invited" | "pending_review" | "published";
  inviteToken?: string;
  inviteEmail?: string;
  invitedAt?: string;
  submittedAt?: string;
  publishedAt?: string;
}

export interface HofActionState {
  error?: string;
  message?: string;
  inviteLink?: string;
  collectionUrl?: string;
}

const RESERVED_HOF_SLUGS = new Set(["preview", "invite", "api", "new"]);

function sanitizeHofSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

/** Staff action: Create or update a Hall of Fame Album / Award Year / Series with custom URL & theme */
export async function saveHofCollectionAction(_prev: HofActionState, fd: FormData): Promise<HofActionState> {
  const staff = await assertStaff("season");
  const existingId = String(fd.get("id") ?? "").trim();
  const title = String(fd.get("title") ?? "").trim();
  const rawSlug = String(fd.get("slug") ?? "").trim() || title;
  const slug = sanitizeHofSlug(rawSlug);
  const subtitle = String(fd.get("subtitle") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const yearLabel = String(fd.get("year_label") ?? "").trim();
  const rawSeriesType = String(fd.get("series_type") ?? "album").trim();
  const seriesType: HallOfFameCollection["seriesType"] =
    rawSeriesType === "award_year" || rawSeriesType === "series" ? rawSeriesType : "album";
  const rawTheme = String(fd.get("default_theme") ?? "globe").trim();
  const defaultTheme: HallOfFameViewTheme =
    rawTheme === "passage" || rawTheme === "grid" ? rawTheme : "globe";
  const showIntro = String(fd.get("show_intro") ?? "") === "on" || String(fd.get("show_intro") ?? "") === "true";
  const status: "draft" | "published" =
    String(fd.get("status") ?? "published") === "draft" ? "draft" : "published";

  if (!title) return { error: "Please enter a title for this Hall of Fame album or series." };
  if (!slug) return { error: "Please enter a valid URL slug (letters, numbers, hyphens)." };
  if (RESERVED_HOF_SLUGS.has(slug)) {
    return { error: `The slug "${slug}" is reserved. Choose a different custom URL slug.` };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingCollections = Array.isArray(overrides.hall_of_fame_collections)
    ? (overrides.hall_of_fame_collections as HallOfFameCollection[])
    : [];

  const conflict = existingCollections.find((c) => c.slug === slug && c.id !== existingId);
  if (conflict) {
    return { error: `The URL "/awards/hall-of-fame/${slug}" is already used by "${conflict.title}".` };
  }

  const nowIso = new Date().toISOString();
  let updatedCollections: HallOfFameCollection[];
  let oldSlug: string | undefined;

  if (existingId && existingCollections.some((c) => c.id === existingId)) {
    updatedCollections = existingCollections.map((c) => {
      if (c.id !== existingId) return c;
      oldSlug = c.slug;
      return {
        ...c,
        title,
        slug,
        subtitle: subtitle || undefined,
        description: description || undefined,
        seriesType,
        yearLabel: yearLabel || undefined,
        defaultTheme,
        showIntro,
        status,
        updatedAt: nowIso,
      };
    });
  } else {
    const newCol: HallOfFameCollection = {
      id: `hof_col_${crypto.randomUUID().slice(0, 12)}`,
      title,
      slug,
      subtitle: subtitle || undefined,
      description: description || undefined,
      seriesType,
      yearLabel: yearLabel || undefined,
      defaultTheme,
      showIntro,
      status,
      sortOrder: existingCollections.length + 1,
      createdAt: nowIso,
    };
    updatedCollections = [...existingCollections, newCol];
  }

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        hall_of_fame_collections: updatedCollections,
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/backstage/hall-of-fame");
  revalidatePath("/awards/hall-of-fame/preview");
  revalidatePath(`/awards/hall-of-fame/${slug}`);
  if (oldSlug && oldSlug !== slug) {
    revalidatePath(`/awards/hall-of-fame/${oldSlug}`);
  }

  const origin = await siteOrigin();
  const collectionUrl = `${origin}/awards/hall-of-fame/${slug}`;

  return {
    message: existingId ? `Updated "${title}"!` : `Created Hall of Fame album "${title}"!`,
    collectionUrl,
  };
}

/** Staff action: Delete a Hall of Fame Album / Series */
export async function deleteHofCollectionAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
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
  const existingCollections = Array.isArray(overrides.hall_of_fame_collections)
    ? (overrides.hall_of_fame_collections as HallOfFameCollection[])
    : [];
  const target = existingCollections.find((c) => c.id === id);
  const filtered = existingCollections.filter((c) => c.id !== id);

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        hall_of_fame_collections: filtered,
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/backstage/hall-of-fame");
  revalidatePath("/awards/hall-of-fame/preview");
  if (target?.slug) {
    revalidatePath(`/awards/hall-of-fame/${target.slug}`);
  }
}

/** Staff action: Add / publish an inductee directly into an album or year (optional portrait or mystery gloss) */
export async function createHofInducteeDirectAction(_prev: HofActionState, fd: FormData): Promise<HofActionState> {
  const staff = await assertStaff("season");
  const artistName = String(fd.get("artist_name") ?? "").trim();
  const categoryName = String(fd.get("category_name") ?? "").trim();
  const discipline = String(fd.get("discipline") ?? "Music & Sound").trim();
  const year = parseInt(String(fd.get("year") ?? new Date().getFullYear()), 10) || new Date().getFullYear();
  const collectionId = String(fd.get("collection_id") ?? "").trim() || undefined;
  const bio = String(fd.get("bio") ?? "").trim();
  const quote = String(fd.get("quote") ?? "").trim();
  const blurGloss = String(fd.get("blur_gloss") ?? "") === "on";
  const portraitFile = fd.get("portrait_file") as File | null;

  if (!artistName) return { error: "Please enter the artist, honoree, or placeholder name." };
  if (!categoryName) return { error: "Please enter the award category or series honor." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const id = crypto.randomUUID();
  let portraitUrl: string | undefined;

  if (portraitFile && portraitFile instanceof File && portraitFile.size > 0) {
    const ext = portraitFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${staff.orgId}/hof/${id}.${ext}`;
    const buf = Buffer.from(await portraitFile.arrayBuffer());
    const { error: upErr } = await admin.storage.from("media-public").upload(path, buf, {
      contentType: portraitFile.type || "image/jpeg",
      upsert: true,
    });
    if (!upErr) {
      portraitUrl = admin.storage.from("media-public").getPublicUrl(path).data.publicUrl;
    }
  }

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existing = Array.isArray(overrides.hall_of_fame)
    ? (overrides.hall_of_fame as HallOfFameInductee[])
    : [];

  const newInductee: HallOfFameInductee = {
    id,
    year,
    categoryName,
    artistName,
    discipline,
    collectionId,
    portraitUrl,
    isMystery: !portraitUrl,
    blurGloss,
    bio: bio || undefined,
    quote: quote || undefined,
    status: "published",
    publishedAt: new Date().toISOString(),
    links: [],
  };

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        hall_of_fame: [newInductee, ...existing],
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/backstage/hall-of-fame");
  revalidatePath("/awards/hall-of-fame/preview");
  return { message: `Added "${artistName}" to the Hall of Fame!` };
}

/** Staff action: Assign/reassign an inductee to a specific album/series or toggle blur gloss */
export async function assignHofInducteeCollectionAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  const collectionId = String(fd.get("collection_id") ?? "").trim() || undefined;
  const blurGlossRaw = fd.get("blur_gloss");
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const list = Array.isArray(overrides.hall_of_fame)
    ? (overrides.hall_of_fame as HallOfFameInductee[])
    : [];

  const updated = list.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      collectionId,
      blurGloss: blurGlossRaw !== null ? String(blurGlossRaw) === "true" : item.blurGloss,
    };
  });

  await admin
    .from("organizations")
    .update({ config_overrides: { ...overrides, hall_of_fame: updated } })
    .eq("id", staff.orgId);

  revalidatePath("/backstage/hall-of-fame");
  revalidatePath("/awards/hall-of-fame/preview");
}

/** Staff action: Invite an artist to the Hall of Fame */
export async function inviteHofArtistAction(_prev: HofActionState, fd: FormData): Promise<HofActionState> {
  const staff = await assertStaff("season");
  const artistName = String(fd.get("artist_name") ?? "").trim();
  const inviteEmail = String(fd.get("invite_email") ?? "").trim().toLowerCase();
  const categoryName = String(fd.get("category_name") ?? "").trim();
  const discipline = String(fd.get("discipline") ?? "Music & Sound").trim();
  const collectionId = String(fd.get("collection_id") ?? "").trim() || undefined;
  const year = parseInt(String(fd.get("year") ?? new Date().getFullYear()), 10) || new Date().getFullYear();

  if (!artistName) return { error: "Please enter the artist or group name." };
  if (!categoryName) return { error: "Please specify the award category." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const id = crypto.randomUUID();
  const inviteToken = mintToken(32);

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existing = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const newInductee: HallOfFameInductee = {
    id,
    year,
    categoryName,
    artistName,
    discipline,
    collectionId,
    status: "invited",
    inviteToken,
    inviteEmail: inviteEmail || undefined,
    invitedAt: new Date().toISOString(),
    links: [],
  };

  await admin
    .from("organizations")
    .update({ config_overrides: { ...overrides, hall_of_fame: [newInductee, ...existing] } })
    .eq("id", staff.orgId);

  const origin = await siteOrigin();
  const inviteLink = `${origin}/awards/hall-of-fame/invite/${inviteToken}`;

  // If email was provided, dispatch invitation email
  if (inviteEmail) {
    try {
      await sendEmail({
        to: inviteEmail,
        subject: `You're Inducted into the Denver Spotlight Hall of Fame — Complete Your Artist Profile`,
        text: `Congratulations ${artistName}!

You have been officially inducted into the Denver Spotlight Hall of Fame for ${categoryName} (${year}).

Please complete your official artist profile, upload your winner portrait, and add your bio/links using your private link:
${inviteLink}

— The Denver Spotlight Committee`,
        html: `<div style="background:#000;color:#fff;padding:32px;font-family:sans-serif;border-radius:12px">
          <p style="color:#a855f7;font-family:monospace;font-size:12px;text-transform:uppercase;letter-spacing:2px">Denver Spotlight Hall of Fame</p>
          <h2>Congratulations, ${artistName}!</h2>
          <p>You have been officially inducted into the Denver Spotlight Hall of Fame celebrating <strong>${categoryName}</strong> (${year}).</p>
          <p>Complete your official artist profile, upload your portrait, and share your links for the permanent public archive:</p>
          <p style="margin:24px 0"><a href="${inviteLink}" style="background:#a855f7;color:#000;padding:12px 24px;border-radius:999px;font-weight:bold;text-decoration:none;display:inline-block">Complete Artist Profile &rarr;</a></p>
          <p style="color:#a1a1aa;font-size:13px">This private link is unique to your artist induction.</p>
        </div>`,
      });
    } catch (e) {
      console.warn("[hof] invite email send warning:", e);
    }
  }

  revalidatePath("/backstage/hall-of-fame");
  return {
    message: `Invitation created for ${artistName}!`,
    inviteLink,
  };
}

/** Artist public submission action */
export async function submitArtistHofProfileAction(_prev: HofActionState, fd: FormData): Promise<HofActionState> {
  const token = String(fd.get("token") ?? "").trim();
  const bio = String(fd.get("bio") ?? "").trim();
  const quote = String(fd.get("quote") ?? "").trim();
  const website = String(fd.get("website") ?? "").trim();
  const instagram = String(fd.get("instagram") ?? "").trim();
  const spotify = String(fd.get("spotify") ?? "").trim();
  const epk = String(fd.get("epk") ?? "").trim();
  const portraitFile = fd.get("portrait_file") as File | null;

  if (!token) return { error: "Invalid or missing invitation token." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData } = await admin.from("organizations").select("id, config_overrides").limit(1).maybeSingle();
  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const list = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const index = list.findIndex((i) => i.inviteToken === token);
  if (index === -1) return { error: "Invitation not found or has expired." };

  const inductee = list[index];
  let portraitUrl = inductee.portraitUrl;

  // Upload portrait if provided
  if (portraitFile && portraitFile instanceof File && portraitFile.size > 0) {
    const ext = portraitFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${orgData?.id}/hof/${inductee.id}.${ext}`;
    const buf = Buffer.from(await portraitFile.arrayBuffer());

    const { error: upErr } = await admin.storage.from("media-public").upload(path, buf, {
      contentType: portraitFile.type,
      upsert: true,
    });

    if (!upErr) {
      portraitUrl = admin.storage.from("media-public").getPublicUrl(path).data.publicUrl;
    }
  }

  const links = [
    website && { label: "Website", url: website },
    instagram && { label: "Instagram", url: instagram },
    spotify && { label: "Spotify", url: spotify },
    epk && { label: "EPK", url: epk },
  ].filter(Boolean) as { label: string; url: string }[];

  const updated: HallOfFameInductee = {
    ...inductee,
    bio: bio || inductee.bio,
    quote: quote || inductee.quote,
    portraitUrl,
    links,
    status: "pending_review",
    submittedAt: new Date().toISOString(),
  };

  list[index] = updated;

  await admin
    .from("organizations")
    .update({ config_overrides: { ...overrides, hall_of_fame: list } })
    .eq("id", orgData?.id);

  // Notify team of pending bio review
  try {
    await sendEmail({
      to: teamInboxAddress(),
      subject: `Hall of Fame Bio Submitted: ${inductee.artistName} (${inductee.categoryName})`,
      text: `${inductee.artistName} has submitted their Hall of Fame profile for review.

Log in to Backstage to polish and approve:
https://denverspotlight.org/backstage/hall-of-fame`,
    });
  } catch {
    // non-fatal
  }

  revalidatePath("/backstage/hall-of-fame");
  revalidatePath(`/awards/hall-of-fame/invite/${token}`);
  return { message: "Your profile has been submitted for review! The committee will review and publish your inductee page." };
}

/** Staff action: Approve & Publish inductee */
export async function approveHofInducteeAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  const bio = String(fd.get("bio") ?? "").trim();
  const quote = String(fd.get("quote") ?? "").trim();

  if (!id) return;
  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const list = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const index = list.findIndex((i) => i.id === id);
  if (index !== -1) {
    list[index] = {
      ...list[index],
      bio: bio || list[index].bio,
      quote: quote || list[index].quote,
      status: "published",
      publishedAt: new Date().toISOString(),
    };

    await admin
      .from("organizations")
      .update({ config_overrides: { ...overrides, hall_of_fame: list } })
      .eq("id", staff.orgId);
  }

  revalidatePath("/awards/hall-of-fame");
  revalidatePath("/awards/hall-of-fame/preview");
  revalidatePath("/backstage/hall-of-fame");
}

/** Staff action: Delete / remove inductee */
export async function deleteHofInducteeAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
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
  const list = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const filtered = list.filter((i) => i.id !== id);

  await admin
    .from("organizations")
    .update({ config_overrides: { ...overrides, hall_of_fame: filtered } })
    .eq("id", staff.orgId);

  revalidatePath("/awards/hall-of-fame");
  revalidatePath("/awards/hall-of-fame/preview");
  revalidatePath("/backstage/hall-of-fame");
}
