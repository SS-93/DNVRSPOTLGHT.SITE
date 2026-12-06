import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import NominationReview, { type NominationItem } from "./NominationReview";

export const metadata: Metadata = {
  title: "Nominees · Denver Spotlight Backstage",
};

export default async function BackstageNominationsPage() {
  const staff = await requireStaff("nominations");
  const supabase = await getSupabaseUser();

  if (!supabase) {
    return <div className="text-neutral-400">Database unavailable.</div>;
  }

  // Fetch nominations with profiles and category links
  const { data: rows } = await supabase
    .from("nominations")
    .select(`
      id,
      status,
      submitted_at,
      public_note,
      staff_notes,
      nominee_profiles (
        display_name,
        discipline,
        bio,
        links
      ),
      nomination_categories (
        award_categories (
          name
        )
      )
    `)
    .eq("org_id", staff.orgId)
    .order("submitted_at", { ascending: false });

  const nominations: NominationItem[] = (rows ?? []).map((r) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawProfile = r.nominee_profiles as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawCategories = (r.nomination_categories as any[]) ?? [];

    const categories = rawCategories
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((nc: any) => nc.award_categories?.name)
      .filter((n: unknown): n is string => Boolean(n));

    return {
      id: r.id,
      candidate_name: rawProfile?.display_name ?? "Anonymous Nominee",
      discipline: rawProfile?.discipline ?? null,
      bio: rawProfile?.bio ?? null,
      status: r.status,
      submitted_at: r.submitted_at,
      categories,
      public_note: r.public_note,
      staff_notes: r.staff_notes,
      links: rawProfile?.links ?? [],
    };
  });

  return <NominationReview nominations={nominations} />;
}
