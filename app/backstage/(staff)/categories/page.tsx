import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { normalizeAwardGroupTags } from "@/lib/awards-tags";
import CategoryManager, { type CategoryItem, type CategorySuggestionItem } from "./CategoryManager";

export const metadata: Metadata = {
  title: "Categories · Denver Spotlight Backstage",
};

export default async function BackstageCategoriesPage() {
  const staff = await requireStaff("season");
  const supabase = await getSupabaseUser();

  if (!supabase) {
    return <div className="text-neutral-400">Database unavailable.</div>;
  }

  // Get current season (including rules JSONB for category_submissions_enabled)
  const { data: season } = await supabase
    .from("seasons")
    .select("id, name, year, rules")
    .eq("org_id", staff.orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const seasonName = season?.name ?? "2027 Season";
  const seasonId = season?.id;

  const rules =
    season?.rules && typeof season.rules === "object" && !Array.isArray(season.rules)
      ? (season.rules as Record<string, unknown>)
      : {};
  const categorySubmissionsEnabled =
    typeof rules.category_submissions_enabled === "boolean" ? rules.category_submissions_enabled : true;
  const groupTags = normalizeAwardGroupTags(rules.award_group_tags);

  let categories: CategoryItem[] = [];

  if (seasonId) {
    const { data: catRows } = await supabase
      .from("award_categories")
      .select("id, name, slug, description, eligibility, group_tag, sort_order, is_open")
      .eq("season_id", seasonId)
      .eq("org_id", staff.orgId)
      .order("sort_order", { ascending: true });

    if (catRows) {
      categories = catRows.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        eligibility: c.eligibility,
        group_tag: c.group_tag ?? null,
        sort_order: c.sort_order,
        is_open: c.is_open,
      }));
    }
  }

  // Fetch community category suggestions from inquiries
  const inqClient = getSupabaseAdmin() ?? supabase;
  const { data: inqRows } = await inqClient
    .from("inquiries")
    .select("id, name, email, message, created_at, status")
    .eq("interest_type", "category_suggestion")
    .order("created_at", { ascending: false });

  const suggestions: CategorySuggestionItem[] = (inqRows ?? []).map((inq) => {
    const msg = inq.message || "";
    const titleMatch = msg.match(/Title:\s*(.+)/);
    const discMatch = msg.match(/Discipline:\s*(.+)/);
    const whyMatch = msg.match(/Rationale:\s*([\s\S]+?)(?=\nExample Nominee:|$)/);
    const exMatch = msg.match(/Example Nominee:\s*(.+)/);

    return {
      id: inq.id,
      name: inq.name || "Anonymous",
      email: inq.email || "",
      message: msg,
      createdAt: inq.created_at,
      status: inq.status || "pending",
      title: titleMatch ? titleMatch[1].trim() : inq.name,
      discipline: discMatch ? discMatch[1].trim() : "General",
      why: whyMatch ? whyMatch[1].trim() : msg,
      example: exMatch ? exMatch[1].trim() : "None provided",
    };
  });

  return (
    <CategoryManager
      seasonName={seasonName}
      categories={categories}
      suggestions={suggestions}
      categorySubmissionsEnabled={categorySubmissionsEnabled}
      groupTags={groupTags}
    />
  );
}
