"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getFingerprint } from "@/lib/server/request";
import { normalizeEmail, hmac, mintToken } from "@/lib/server/crypto";
import { sendEmail, teamInboxAddress } from "@/lib/server/mailer";
import { nominationReceivedEmail, nominationTeamNotificationEmail } from "@/lib/server/email-templates";
import { siteOrigin } from "@/lib/server/staff";

export interface NominationActionState {
  error?: string;
  message?: string;
  nominationId?: string;
  token?: string;
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "nominee"
  );
}

/**
 * Public action: Submit an artist/creator nomination.
 * Directly inserts into nominee_profiles, nominations, nomination_categories,
 * and nomination_events on Supabase.
 */
export async function submitPublicNominationAction(
  _prev: NominationActionState,
  fd: FormData
): Promise<NominationActionState> {
  const candidateName = String(fd.get("candidate_name") ?? "").trim();
  const discipline = String(fd.get("discipline") ?? "").trim();
  const bio = String(fd.get("bio") ?? "").trim();
  const city = String(fd.get("city") ?? "").trim();
  const website = String(fd.get("website") ?? "").trim();
  const instagram = String(fd.get("instagram") ?? "").trim();
  const musicVideo = String(fd.get("music_video") ?? "").trim();
  const epk = String(fd.get("epk") ?? "").trim();
  const publicNote = String(fd.get("public_note") ?? "").trim();
  const nominatorName = String(fd.get("nominator_name") ?? "").trim();
  const nominatorEmail = String(fd.get("nominator_email") ?? "").trim();
  const categoryIds = fd.getAll("category_ids").map(String).filter(Boolean);

  if (!candidateName) return { error: "Please enter the artist, creator, or project's name." };
  if (!discipline) return { error: "Please select a primary discipline." };
  if (!city) return { error: "Please enter the artist's city or neighborhood." };
  if (!website) return { error: 'Please enter a website or portfolio link (or "N/A" if not applicable).' };
  const igNorm = instagram.toLowerCase();
  if (!instagram || igNorm === "n/a" || igNorm === "na" || igNorm === "none") {
    return { error: "A valid Instagram handle is required (e.g. @yourhandle)." };
  }
  if (!musicVideo) return { error: 'Please enter a music video or live reel link (or "N/A" if not applicable).' };
  if (!epk) return { error: 'Please enter an EPK or press kit link (or "N/A" if not applicable).' };
  if (!bio) return { error: "Please enter the artist bio and background." };
  if (categoryIds.length > 10) {
    return { error: "You can select up to 10 categories per submission." };
  }
  if (!nominatorEmail || !nominatorEmail.includes("@")) {
    return { error: "Please provide a valid email address for submission confirmation." };
  }

  const orgId = await getOrgId();
  const admin = getSupabaseAdmin();
  if (!admin || !orgId) {
    return { error: "Submission service is temporarily unavailable (Database client not initialized). Please check environment configuration." };
  }

  // 1. Fetch current active season
  const { data: season, error: seasonErr } = await admin
    .from("seasons")
    .select("id")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (seasonErr || !season) {
    return { error: "Could not find an active awards season." };
  }

  // 2. Identify or register nominator participant
  const fp = await getFingerprint();
  const normalized = normalizeEmail(nominatorEmail);
  const emailHash = hmac("email", normalized);

  const { data: partRes, error: partErr } = await admin.rpc("upsert_participant", {
    p_org: orgId,
    p_email: nominatorEmail,
    p_email_normalized: normalized,
    p_email_hash: emailHash,
    p_display_name: nominatorName || "Nominator",
    p_ip_hash: fp.ipHash,
    p_email_verified: true,
  });

  const participantId = partRes?.participant_id;
  if (partErr || !participantId) {
    console.error("[nomination] participant upsert error:", partErr?.message);
    return { error: "Could not record nominator details." };
  }

  // 3. Create nominee profile
  const nomineeProfileId = crypto.randomUUID();
  const baseSlug = slugify(candidateName);
  const slug = `${baseSlug}-${nomineeProfileId.slice(0, 8)}`;

  const isProvidedLink = (value: string) => {
    const normalizedLink = value.trim().toLowerCase();
    return Boolean(normalizedLink) && normalizedLink !== "n/a" && normalizedLink !== "na" && normalizedLink !== "none";
  };

  const links = [
    isProvidedLink(website) && { label: "Website", url: website },
    isProvidedLink(instagram) && { label: "Instagram", url: instagram },
    isProvidedLink(musicVideo) && { label: "Music Video", url: musicVideo },
    isProvidedLink(epk) && { label: "EPK", url: epk },
  ].filter((link): link is { label: string; url: string } => Boolean(link));

  const { error: profileErr } = await admin.from("nominee_profiles").insert({
    id: nomineeProfileId,
    org_id: orgId,
    participant_id: participantId,
    display_name: candidateName,
    slug,
    discipline: discipline || null,
    bio: bio || null,
    city: city || null,
    links,
    consent_public: true,
  });

  if (profileErr) {
    console.error("[nomination] profile creation error:", profileErr.message);
    return { error: "Could not create nominee profile: " + profileErr.message };
  }

  // 4. Create nomination
  const nominationId = crypto.randomUUID();
  const now = new Date().toISOString();

  const { error: nomErr } = await admin.from("nominations").insert({
    id: nominationId,
    org_id: orgId,
    season_id: season.id,
    nominee_profile_id: nomineeProfileId,
    nominated_by_participant_id: participantId,
    status: "submitted",
    public_note: publicNote || null,
    work_images: [],
    submitted_at: now,
    updated_at: now,
  });

  if (nomErr) {
    console.error("[nomination] nomination insert error:", nomErr.message);
    return { error: "Could not record nomination: " + nomErr.message };
  }

  // 5. Link nomination categories if provided
  if (categoryIds.length > 0) {
    const categoryRows = categoryIds.map((catId) => ({
      nomination_id: nominationId,
      category_id: catId,
      status: "submitted",
    }));

    const { error: catErr } = await admin.from("nomination_categories").insert(categoryRows);
    if (catErr) {
      console.warn("[nomination] category links error:", catErr.message);
    }
  }

  // 6. Record timeline event
  await admin.from("nomination_events").insert({
    org_id: orgId,
    nomination_id: nominationId,
    to_status: "submitted",
    public_note: publicNote || null,
    actor_type: "participant",
  });

  // 7. Write audit log
  await admin.rpc("write_audit", {
    p_org: orgId,
    p_actor_type: "participant",
    p_actor_id: participantId,
    p_action: "nomination.submitted",
    p_entity: "nominations",
    p_entity_id: nominationId,
    p_before: null,
    p_after: { candidateName, discipline, categoryCount: categoryIds.length },
    p_ip_hash: fp.ipHash,
  });

  // 8. Mint unique status tracking token
  const rawToken = mintToken(24);
  const tokenHash = hmac("status-token", rawToken);

  try {
    await admin.from("status_tokens").insert({
      id: crypto.randomUUID(),
      org_id: orgId,
      nomination_id: nominationId,
      token_hash: tokenHash,
    });
  } catch (tokenErr) {
    console.warn("[nomination] status token insert error:", tokenErr);
  }

  // 9. Dispatch emails: submitter confirmation receipt + team inbox notification
  try {
    const origin = await siteOrigin();
    const statusUrl = `${origin}/awards/status/${rawToken}`;
    const reviewUrl = `${origin}/backstage/nominations`;

    // Fetch human-readable category names if categories were provided
    let categoryNames: string[] = [];
    if (categoryIds.length > 0) {
      try {
        const { data: catRows } = await admin
          .from("award_categories")
          .select("name")
          .in("id", categoryIds);
        if (catRows) categoryNames = catRows.map((c: { name: string }) => c.name);
      } catch (catErr) {
        console.warn("[nomination] category name lookup error:", catErr);
      }
    }

    // A) Submitter receipt with private status link
    try {
      const receiptMail = nominationReceivedEmail({
        candidateName,
        discipline,
        city,
        bio,
        links,
        publicNote,
        nominatorName,
        categoryNames,
        statusUrl,
      });
      await sendEmail({
        to: nominatorEmail,
        ...receiptMail,
        replyTo: teamInboxAddress(),
      });
    } catch (recErr) {
      console.error("[nomination] submitter receipt email error:", recErr);
    }

    // B) Team inbox notification
    try {
      const teamMail = nominationTeamNotificationEmail({
        candidateName,
        discipline,
        city,
        bio,
        links,
        publicNote,
        nominatorName,
        nominatorEmail,
        categoryNames,
        reviewUrl,
      });
      await sendEmail({
        to: teamInboxAddress(),
        ...teamMail,
        replyTo: nominatorEmail,
      });
    } catch (teamErr) {
      console.error("[nomination] team notification email error:", teamErr);
    }
  } catch (outerMailErr) {
    console.error("[nomination] email orchestration error:", outerMailErr);
  }

  revalidatePath("/backstage/nominations");
  return {
    message: `Submission for "${candidateName}" received! Use your private link below anytime to track status or update your creator profile.`,
    nominationId,
    token: rawToken,
  };
}

/**
 * Backstage Staff Action: update status of a nomination via the
 * `transition_nomination` RPC (required by Postgres `nominations_guard_columns`
 * trigger — direct table status updates raise `use_transition_rpc`).
 */
export async function updateNominationStatusAction(
  _prev: NominationActionState,
  fd: FormData
): Promise<NominationActionState> {
  const staff = await assertStaff("nominations");
  const id = String(fd.get("id") ?? "").trim();
  const status = String(fd.get("status") ?? "").trim();
  const staffNotes = String(fd.get("staff_notes") ?? "").trim();
  const publicNote = String(fd.get("public_note") ?? "").trim();

  const VALID_STATUSES = ["submitted", "under_review", "needs_info", "finalist", "rejected", "withdrawn"];
  if (!id || !UUID_RE.test(id) || !VALID_STATUSES.includes(status)) {
    return { error: "Valid nomination ID and status required." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database unavailable." };

  // Verify the nomination belongs to the staff member's org before transitioning
  const { data: owned, error: ownedErr } = await admin
    .from("nominations")
    .select("id")
    .eq("id", id)
    .eq("org_id", staff.orgId)
    .maybeSingle();

  if (ownedErr || !owned) {
    return { error: "Nomination not found." };
  }

  const { error } = await admin.rpc("transition_nomination", {
    p_nomination: id,
    p_to: status,
    p_actor: staff.userId,
    p_public_note: publicNote || null,
    p_staff_note: staffNotes || null,
  });

  if (error) {
    console.error("[nominations] transition_nomination failed:", error.message);
    if (error.message.includes("owner_only")) {
      return { error: "Only an Owner can reject or withdraw a nomination already marked as a Finalist." };
    }
    if (error.message.includes("illegal_transition")) {
      return { error: `Cannot change nomination status to "${status}" from its current state.` };
    }
    return { error: "Failed to update nomination: " + error.message };
  }

  revalidatePath("/backstage/nominations");
  revalidatePath("/backstage");
  return { message: "Nomination status updated to " + status.replace(/_/g, " ") };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Backstage Staff Action: permanently delete a nomination submission
 * (e.g. test, spam, or duplicate entries rather than marking rejected).
 */
export async function deleteNominationAction(
  _prev: NominationActionState,
  fd: FormData
): Promise<NominationActionState> {
  const staff = await assertStaff("nominations");
  const id = String(fd.get("nomination_id") ?? fd.get("id") ?? "").trim();

  if (!id || !UUID_RE.test(id)) {
    return { error: "Valid nomination ID is required." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database unavailable." };

  const { data: existing, error: fetchErr } = await admin
    .from("nominations")
    .select("id, status, nominee_profile_id, season_id")
    .eq("id", id)
    .eq("org_id", staff.orgId)
    .maybeSingle();

  if (fetchErr) {
    console.error("[nominations] delete lookup failed:", fetchErr.message);
    return { error: "Could not locate nomination: " + fetchErr.message };
  }
  if (!existing) {
    return { error: "Nomination not found." };
  }

  // Delete dependent rows explicitly first so FK constraints never block removal.
  const { error: catErr } = await admin
    .from("nomination_categories")
    .delete()
    .eq("nomination_id", id);
  if (catErr) {
    console.error("[nominations] delete categories failed:", catErr.message);
    return { error: "Failed to clean up nomination categories: " + catErr.message };
  }

  const { error: eventErr } = await admin
    .from("nomination_events")
    .delete()
    .eq("nomination_id", id)
    .eq("org_id", staff.orgId);
  if (eventErr) {
    console.error("[nominations] delete events failed:", eventErr.message);
    return { error: "Failed to clean up nomination history: " + eventErr.message };
  }

  const { error: tokenErr } = await admin
    .from("status_tokens")
    .delete()
    .eq("nomination_id", id)
    .eq("org_id", staff.orgId);
  if (tokenErr) {
    console.error("[nominations] delete status tokens failed:", tokenErr.message);
    return { error: "Failed to clean up status tokens: " + tokenErr.message };
  }

  const { error: delErr } = await admin
    .from("nominations")
    .delete()
    .eq("id", id)
    .eq("org_id", staff.orgId);

  if (delErr) {
    console.error("[nominations] delete failed:", delErr.message);
    return { error: "Failed to delete nomination: " + delErr.message };
  }

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "nomination.deleted",
    p_entity: "nominations",
    p_entity_id: id,
    p_before: existing,
    p_after: null,
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/backstage/nominations");
  revalidatePath("/backstage");
  return { message: "Nomination permanently deleted." };
}

export interface CreatorProfileActionState {
  error?: string;
  message?: string;
}

/**
 * Self-service Creator / Artist Profile update authenticated by the private
 * submission status token (`/awards/status/[token]`).
 */
export async function updateCreatorProfileByTokenAction(
  _prev: CreatorProfileActionState,
  fd: FormData,
): Promise<CreatorProfileActionState> {
  const token = String(fd.get("token") ?? "").trim();
  const displayName = String(fd.get("display_name") ?? "").trim();
  const pronouns = String(fd.get("pronouns") ?? "").trim();
  const discipline = String(fd.get("discipline") ?? "").trim();
  const city = String(fd.get("city") ?? "").trim();
  const bio = String(fd.get("bio") ?? "").trim();
  const instagram = String(fd.get("instagram") ?? "").trim();
  const website = String(fd.get("website") ?? "").trim();
  const musicVideo = String(fd.get("music_video") ?? "").trim();
  const epk = String(fd.get("epk") ?? "").trim();
  const spotify = String(fd.get("spotify") ?? "").trim();
  const tiktok = String(fd.get("tiktok") ?? "").trim();
  const publicNote = String(fd.get("public_note") ?? "").trim();
  const categoryIds = Array.from(new Set(fd.getAll("category_ids").map(String).filter(Boolean)));
  const updateCategoriesFlag = String(fd.get("update_categories") ?? "") === "1";
  const photoFile = fd.get("photo_file") as File | null;

  if (!token) return { error: "Missing tracking token." };
  if (!displayName) return { error: "Artist / creator display name is required." };
  if (!discipline) return { error: "Primary discipline is required." };
  if (!city) return { error: "City or neighborhood is required." };
  const igNorm = instagram.toLowerCase();
  if (!instagram || igNorm === "n/a" || igNorm === "na" || igNorm === "none") {
    return { error: "A valid Instagram handle is required (e.g. @yourhandle)." };
  }
  if (!bio) return { error: "Artist bio is required." };
  if (updateCategoriesFlag && categoryIds.length > 10) {
    return { error: "You can select up to 10 categories per submission." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database unavailable. Please try again shortly." };

  const tokenHash = hmac("status-token", token);
  const { data: tokenRow } = await admin
    .from("status_tokens")
    .select("nomination_id, org_id")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  const nominationId = tokenRow?.nomination_id ?? token;

  const { data: nomination, error: nomErr } = await admin
    .from("nominations")
    .select("id, org_id, status, nominee_profile_id, nominated_by_participant_id, nominee_profiles(photo_path, links)")
    .eq("id", nominationId)
    .maybeSingle();

  if (nomErr || !nomination || !nomination.nominee_profile_id) {
    return { error: "We could not verify this submission token." };
  }

  const existingProfile = nomination.nominee_profiles as
    | { photo_path?: string | null; links?: Array<{ label: string; url: string }> | null }
    | null;

  let photoPath = existingProfile?.photo_path ?? null;

  if (photoFile && photoFile instanceof File && photoFile.size > 0) {
    if (photoFile.size > 10 * 1024 * 1024) {
      return { error: "Press photo must be under 10 MB." };
    }
    const ext = photoFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const storagePath = `${nomination.org_id}/creators/${nomination.nominee_profile_id}_${Date.now()}.${ext}`;
    const buf = Buffer.from(await photoFile.arrayBuffer());
    const { error: upErr } = await admin.storage.from("media-public").upload(storagePath, buf, {
      contentType: photoFile.type || "image/jpeg",
      upsert: true,
    });
    if (upErr) {
      return { error: "Could not upload press photo: " + upErr.message };
    }
    photoPath = admin.storage.from("media-public").getPublicUrl(storagePath).data.publicUrl;
  }

  const isReal = (v: string) => {
    const n = v.trim().toLowerCase();
    return Boolean(n) && n !== "n/a" && n !== "na" && n !== "none";
  };

  const preservedLinks = (existingProfile?.links ?? []).filter(
    (l) => !["Website", "Instagram", "Music Video", "EPK", "Spotify", "TikTok"].includes(l.label),
  );

  const nextLinks = [
    ...preservedLinks,
    isReal(instagram) && { label: "Instagram", url: instagram },
    isReal(website) && { label: "Website", url: website },
    isReal(musicVideo) && { label: "Music Video", url: musicVideo },
    isReal(epk) && { label: "EPK", url: epk },
    isReal(spotify) && { label: "Spotify", url: spotify },
    isReal(tiktok) && { label: "TikTok", url: tiktok },
  ].filter((item): item is { label: string; url: string } => Boolean(item));

  const { error: profErr } = await admin
    .from("nominee_profiles")
    .update({
      display_name: displayName,
      pronouns: pronouns || null,
      discipline,
      city,
      bio,
      photo_path: photoPath,
      links: nextLinks,
      updated_at: new Date().toISOString(),
    })
    .eq("id", nomination.nominee_profile_id);

  if (profErr) {
    return { error: "Failed to save creator profile: " + profErr.message };
  }

  try {
    await admin
      .from("nominations")
      .update({
        public_note: publicNote || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", nomination.id);
  } catch (noteErr) {
    console.warn("[creator-profile] public_note update warning:", noteErr);
  }

  const isEditableStage = !["finalist", "rejected"].includes(nomination.status);
  if (updateCategoriesFlag && isEditableStage) {
    await admin.from("nomination_categories").delete().eq("nomination_id", nomination.id);
    if (categoryIds.length > 0) {
      await admin.from("nomination_categories").insert(
        categoryIds.map((catId) => ({
          nomination_id: nomination.id,
          category_id: catId,
          status: "submitted",
        })),
      );
    }
  }

  try {
    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: nomination.org_id,
      p_actor_type: "participant",
      p_actor_id: nomination.nominated_by_participant_id ?? nomination.nominee_profile_id,
      p_action: "creator_profile.updated",
      p_entity: "nominee_profiles",
      p_entity_id: nomination.nominee_profile_id,
      p_before: null,
      p_after: { displayName, discipline, city, categoryCount: categoryIds.length },
      p_ip_hash: fp.ipHash,
    });
  } catch {
    // non-fatal audit log
  }

  revalidatePath(`/awards/status/${token}`);
  revalidatePath("/backstage/nominations");
  return { message: "Your creator profile has been updated!" };
}
