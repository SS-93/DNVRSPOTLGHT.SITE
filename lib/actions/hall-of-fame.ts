"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { mintToken } from "@/lib/server/crypto";
import { siteOrigin } from "@/lib/server/staff";
import { sendEmail, teamInboxAddress } from "@/lib/server/mailer";

export interface HallOfFameInductee {
  id: string;
  year: number;
  categoryName: string;
  artistName: string;
  discipline?: string;
  portraitUrl?: string;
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
}

/** Staff action: Invite an artist to the Hall of Fame */
export async function inviteHofArtistAction(_prev: HofActionState, fd: FormData): Promise<HofActionState> {
  const staff = await assertStaff("season");
  const artistName = String(fd.get("artist_name") ?? "").trim();
  const inviteEmail = String(fd.get("invite_email") ?? "").trim().toLowerCase();
  const categoryName = String(fd.get("category_name") ?? "").trim();
  const discipline = String(fd.get("discipline") ?? "Music & Sound").trim();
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

  const overrides = (orgData?.config_overrides as Record<string, any>) ?? {};
  const existing = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const newInductee: HallOfFameInductee = {
    id,
    year,
    categoryName,
    artistName,
    discipline,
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
  const overrides = (orgData?.config_overrides as Record<string, any>) ?? {};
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
  } catch (e) {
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

  const overrides = (orgData?.config_overrides as Record<string, any>) ?? {};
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

  const overrides = (orgData?.config_overrides as Record<string, any>) ?? {};
  const list = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const filtered = list.filter((i) => i.id !== id);

  await admin
    .from("organizations")
    .update({ config_overrides: { ...overrides, hall_of_fame: filtered } })
    .eq("id", staff.orgId);

  revalidatePath("/awards/hall-of-fame");
  revalidatePath("/backstage/hall-of-fame");
}
