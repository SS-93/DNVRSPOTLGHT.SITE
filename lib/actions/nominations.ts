"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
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
  const city = String(fd.get("city") ?? "").trim() || "Denver";
  const website = String(fd.get("website") ?? "").trim();
  const instagram = String(fd.get("instagram") ?? "").trim();
  const publicNote = String(fd.get("public_note") ?? "").trim();
  const nominatorName = String(fd.get("nominator_name") ?? "").trim();
  const nominatorEmail = String(fd.get("nominator_email") ?? "").trim();
  const categoryIds = fd.getAll("category_ids").map(String).filter(Boolean);

  if (!candidateName) return { error: "Please enter the artist or nominee's name." };
  if (!discipline) return { error: "Please select a discipline/category." };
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

  const musicVideo = String(fd.get("music_video") ?? "").trim();
  const epk = String(fd.get("epk") ?? "").trim();
  const wantsToPerform = fd.get("wants_to_perform") === "on";

  const links = [
    website && { label: "Website", url: website },
    instagram && { label: "Instagram", url: instagram },
    musicVideo && { label: "Music Video", url: musicVideo },
    epk && { label: "EPK", url: epk },
    wantsToPerform && { label: "Performance Request", url: "yes" },
  ].filter((link): link is { label: string; url: string } => Boolean(link));

  const finalPublicNote = wantsToPerform
    ? `[PERFORMANCE REQUESTED] ${publicNote}`.trim()
    : publicNote;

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
    message: `Nomination for "${candidateName}" submitted successfully! It is now queued for backstage review.`,
    nominationId,
    token: rawToken,
  };
}

/**
 * Backstage Staff Action: update status of a nomination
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
  if (!id || !VALID_STATUSES.includes(status)) {
    return { error: "Valid nomination ID and status required." };
  }

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database unavailable." };

  const { error } = await supabase
    .from("nominations")
    .update({
      status,
      staff_notes: staffNotes || null,
      public_note: publicNote || null,
      reviewed_by: staff.userId,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("org_id", staff.orgId);

  if (error) {
    console.error("[nominations] update failed:", error.message);
    return { error: "Failed to update nomination: " + error.message };
  }

  // Create timeline event
  await supabase.from("nomination_events").insert({
    org_id: staff.orgId,
    nomination_id: id,
    to_status: status,
    public_note: publicNote || null,
    actor_type: "staff",
  });

  const fp = await getFingerprint();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "nomination.status_changed",
      p_entity: "nominations",
      p_entity_id: id,
      p_before: null,
      p_after: { status, staffNotes },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/nominations");
  return { message: "Nomination status updated to " + status };
}
