import "server-only";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";

/**
 * Public awards reads (service role, filtered to public views) plus the
 * voter lookups the ballot needs. Staff reads live in the Backstage pages and
 * go through the user's session so RLS applies.
 */

export interface VotingSeason {
  id: string;
  name: string;
  year: number;
  votingCloseAt: string | null;
}

export interface BallotFinalist {
  id: string;
  name: string;
  subtitle: string | null;
  photoUrl: string | null;
}

export interface BallotCategory {
  id: string;
  name: string;
  description: string | null;
  finalists: BallotFinalist[];
}

/** The season currently open for voting, or null. */
export async function getVotingSeason(): Promise<VotingSeason | null> {
  const supabase = getSupabaseAdmin();
  const orgId = await getOrgId();
  if (!supabase || !orgId) return null;
  const { data, error } = await supabase
    .from("public_seasons")
    .select("id, name, year, status, voting_open_at, voting_close_at")
    .eq("org_id", orgId)
    .eq("status", "voting")
    .maybeSingle();
  if (error) {
    console.error("[awards] season lookup failed:", error.message);
    return null;
  }
  if (!data) return null;
  const now = Date.now();
  if (data.voting_open_at && new Date(data.voting_open_at).getTime() > now) return null;
  if (data.voting_close_at && new Date(data.voting_close_at).getTime() <= now) return null;
  return { id: data.id, name: data.name, year: data.year, votingCloseAt: data.voting_close_at };
}

/** Categories with their active finalists, in display order. */
export async function getBallot(seasonId: string): Promise<BallotCategory[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("public_finalists")
    .select("id, category_id, category_name, category_description, category_sort_order, display_name, subtitle, photo_url, sort_order")
    .eq("season_id", seasonId)
    .order("category_sort_order")
    .order("sort_order")
    .order("display_name");
  if (error) {
    console.error("[awards] finalists lookup failed:", error.message);
    return [];
  }
  const byCat = new Map<string, BallotCategory>();
  for (const r of data ?? []) {
    let cat = byCat.get(r.category_id);
    if (!cat) {
      cat = { id: r.category_id, name: r.category_name, description: r.category_description, finalists: [] };
      byCat.set(r.category_id, cat);
    }
    cat.finalists.push({ id: r.id, name: r.display_name, subtitle: r.subtitle, photoUrl: r.photo_url });
  }
  return [...byCat.values()];
}

/** Participant id for a verified email hash, or null. */
export async function findParticipantId(emailHash: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  const orgId = await getOrgId();
  if (!supabase || !orgId) return null;
  const { data } = await supabase
    .from("participants")
    .select("id")
    .eq("org_id", orgId)
    .eq("email_hash", emailHash)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/** Category ids this participant already voted in this season. */
export async function getVotedCategoryIds(participantId: string, seasonId: string): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];
  const { data } = await supabase
    .from("award_votes")
    .select("category_id")
    .eq("participant_id", participantId)
    .eq("season_id", seasonId);
  return (data ?? []).map((r) => r.category_id as string);
}
