"use server";

import { z } from "zod";
import { guardSubmission } from "@/lib/server/guard";
import { LIMITS, hitRateLimit } from "@/lib/server/rate-limit";
import { getProof } from "@/lib/server/verified-session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getVotingSeason, findParticipantId, getVotedCategoryIds } from "@/lib/server/awards";
import { sendEmail } from "@/lib/server/mailer";
import { ballotReceiptEmail } from "@/lib/server/email-templates";
import { antiAbuseFields } from "@/lib/schemas/inquiry";

/**
 * Public ballot Server Actions.
 *
 * Flow (app/vote): startVerificationAction (purpose "vote") → confirm code →
 * registerVoterAction (the "sign up": creates/updates the participant with a
 * verified email) → submitBallotAction (cast_ballot RPC, all-or-nothing).
 *
 * Identity = the verified email in the encrypted session cookie. Nothing the
 * browser sends can name a different voter.
 */

type Fail = { ok: false; error: string; code?: string };

const NOT_VERIFIED: Fail = { ok: false, error: "Your email verification expired. Verify again to vote.", code: "unverified" };

const registerSchema = z.object({
  displayName: z.string().trim().min(1, "Enter your name").max(80),
});

/** After the code is confirmed: create/update the voter and report what they've already voted for. */
export async function registerVoterAction(
  input: z.input<typeof registerSchema>,
): Promise<{ ok: true; votedCategoryIds: string[] } | Fail> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." };

  const proof = await getProof("email", "vote");
  if (!proof) return NOT_VERIFIED;

  const supabase = getSupabaseAdmin();
  const orgId = await getOrgId();
  const season = await getVotingSeason();
  if (!supabase || !orgId) return { ok: false, error: "Voting is temporarily unavailable." };
  if (!season) return { ok: false, error: "Voting isn't open right now.", code: "voting_closed" };

  const { getFingerprint } = await import("@/lib/server/request");
  const fp = await getFingerprint();

  const { data, error } = await supabase.rpc("upsert_participant", {
    p_org: orgId,
    p_email: proof.value,
    p_email_normalized: proof.value,
    p_email_hash: proof.hash,
    p_display_name: parsed.data.displayName,
    p_ip_hash: fp.ipHash,
    p_email_verified: true,
  });
  if (error || !data?.participant_id) {
    console.error("[ballot] upsert_participant failed:", error?.message);
    return { ok: false, error: "We couldn't save your details. Please try again." };
  }

  return { ok: true, votedCategoryIds: await getVotedCategoryIds(data.participant_id as string, season.id) };
}

const ballotSchema = z.object({
  picks: z
    .array(z.object({ categoryId: z.string().uuid(), finalistId: z.string().uuid() }))
    .min(1, "Pick at least one finalist.")
    .max(50),
  ...antiAbuseFields,
});

export interface BallotReceipt {
  receiptId: string;
  castAt: string;
  picks: { categoryId: string; category: string; finalist: string }[];
}

const CAST_ERRORS: Record<string, string> = {
  voting_closed: "Voting is closed.",
  already_voted: "You've already voted in one of these categories. Each email gets one pick per category.",
  invalid_pick: "One of your picks is no longer available. Refresh and try again.",
  participant_unverified: NOT_VERIFIED.error,
  participant_not_found: NOT_VERIFIED.error,
  participant_blocked: "This ballot can't be accepted. Contact us if you think this is a mistake.",
  season_not_found: "Voting is closed.",
};

export async function submitBallotAction(
  input: z.input<typeof ballotSchema>,
): Promise<{ ok: true; receipt: BallotReceipt } | Fail> {
  const parsed = ballotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid ballot." };

  const proof = await getProof("email", "vote");
  if (!proof) return NOT_VERIFIED;

  const guard = await guardSubmission({
    action: "vote",
    turnstileToken: parsed.data.turnstileToken,
    honeypot: parsed.data.company_website,
    ipLimits: [LIMITS.votePerIp],
  });
  if (!guard.ok) return guard.silent ? { ok: false, error: "Please try again." } : { ok: false, error: guard.message };
  if (!(await hitRateLimit(LIMITS.ballotPerVoter, proof.hash))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes and try again." };
  }

  const supabase = getSupabaseAdmin();
  const season = await getVotingSeason();
  if (!supabase) return { ok: false, error: "Voting is temporarily unavailable." };
  if (!season) return { ok: false, error: CAST_ERRORS.voting_closed!, code: "voting_closed" };

  const participantId = await findParticipantId(proof.hash);
  if (!participantId) return NOT_VERIFIED;

  const { data, error } = await supabase.rpc("cast_ballot", {
    p_participant: participantId,
    p_season: season.id,
    p_picks: parsed.data.picks.map((p) => ({ category_id: p.categoryId, finalist_id: p.finalistId })),
    p_ip_hash: guard.fp.ipHash,
  });
  if (error) {
    const code = error.message;
    if (!CAST_ERRORS[code]) console.error("[ballot] cast_ballot failed:", error.message);
    return { ok: false, error: CAST_ERRORS[code] ?? "We couldn't save your ballot. Please try again.", code };
  }

  const result = data as {
    ballot_id: string;
    created_at: string;
    picks: { category_id: string; category_name: string; finalist_name: string }[];
  };
  const receipt: BallotReceipt = {
    receiptId: result.ballot_id.slice(0, 8).toUpperCase(),
    castAt: result.created_at,
    picks: result.picks.map((p) => ({ categoryId: p.category_id, category: p.category_name, finalist: p.finalist_name })),
  };

  // Receipt email: best effort. The vote is already saved.
  try {
    const { data: part } = await supabase.from("participants").select("display_name").eq("id", participantId).maybeSingle();
    const mail = ballotReceiptEmail(
      (part?.display_name as string | null) ?? null,
      season.name,
      receipt.picks.map((p) => ({ category: p.category, finalist: p.finalist })),
      receipt.receiptId,
    );
    const { sent } = await sendEmail({ to: proof.value, ...mail });
    if (!sent) console.info(`[ballot] receipt not emailed (Resend not configured) — ${receipt.receiptId}`);
  } catch (e) {
    console.error("[ballot] receipt email failed:", e);
  }

  return { ok: true, receipt };
}
