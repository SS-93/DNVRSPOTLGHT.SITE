import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import ReportsBuilderClient from "./ReportsBuilderClient";

export const dynamic = "force-dynamic";

const SIGNUP_TYPES = new Set([
  "newsletter_signup",
  "hall_of_fame_notify",
  "donate_notify",
  "playlist_music_submission",
]);

export default async function BackstageReportsPage() {
  const staff = await requireStaff("overview");
  const admin = getSupabaseAdmin();

  let counts = {
    submissions: 0,
    categories: 0,
    category_suggestions: 0,
    inquiries_performers: 0,
    signups_emails: 0,
    all_users: 0,
  };
  let categories: Array<{ id: string; name: string }> = [];

  if (admin) {
    const [nomsRes, catsRes, inqRes, partsRes] = await Promise.all([
      admin.from("nominations").select("id", { count: "exact", head: true }).eq("org_id", staff.orgId),
      admin
        .from("award_categories")
        .select("id, name")
        .eq("org_id", staff.orgId)
        .order("sort_order", { ascending: true }),
      admin.from("inquiries").select("email, interest_type"),
      admin.from("participants").select("email").eq("org_id", staff.orgId),
    ]);

    const inqs = inqRes.data ?? [];
    const suggestions = inqs.filter((i) => i.interest_type === "category_suggestion");
    const signups = inqs.filter((i) => SIGNUP_TYPES.has(String(i.interest_type ?? "")));
    const performersAndInq = inqs.filter(
      (i) => i.interest_type !== "category_suggestion" && !SIGNUP_TYPES.has(String(i.interest_type ?? "")),
    );

    const uniqueEmails = new Set<string>();
    for (const p of partsRes.data ?? []) {
      if (p.email) uniqueEmails.add(String(p.email).trim().toLowerCase());
    }
    for (const i of inqs) {
      if (i.email) uniqueEmails.add(String(i.email).trim().toLowerCase());
    }

    categories = (catsRes.data ?? []).map((c) => ({ id: c.id as string, name: c.name as string }));
    counts = {
      submissions: nomsRes.count ?? 0,
      categories: categories.length,
      category_suggestions: suggestions.length,
      inquiries_performers: performersAndInq.length,
      signups_emails: signups.length,
      all_users: uniqueEmails.size,
    };
  }

  return <ReportsBuilderClient counts={counts} categories={categories} />;
}
