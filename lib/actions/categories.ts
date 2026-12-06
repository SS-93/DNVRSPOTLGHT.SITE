"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getFingerprint } from "@/lib/server/request";
import { sendEmail, teamInboxAddress } from "@/lib/server/mailer";
import { categorySuggestionTeamEmail, categorySuggestionReceiptEmail } from "@/lib/server/email-templates";
import { siteOrigin } from "@/lib/server/staff";

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "category"
  );
}

export interface CategoryFormState {
  error?: string;
  message?: string;
  suggestionId?: string;
}

/**
 * Public action: Suggest a new award category.
 * Writes to inquiries (type: 'category_suggestion') and audit log.
 */
export async function submitCategorySuggestionAction(
  _prev: CategoryFormState,
  fd: FormData
): Promise<CategoryFormState> {
  const name = String(fd.get("name") ?? "").trim();
  const discipline = String(fd.get("discipline") ?? "").trim();
  const why = String(fd.get("why") ?? "").trim();
  const example = String(fd.get("example") ?? "").trim();
  const suggestorName = String(fd.get("suggestor_name") ?? "").trim();
  const suggestorEmail = String(fd.get("suggestor_email") ?? "").trim();

  if (!name) return { error: "Please enter a category title." };
  if (!why) return { error: "Please tell us what makes this category important for Denver." };
  if (!suggestorEmail || !suggestorEmail.includes("@")) {
    return { error: "Please enter a valid email for confirmation." };
  }

  const admin = getSupabaseAdmin();
  const orgId = await getOrgId();
  if (!admin) {
    return { error: "Submission service temporarily unavailable (Database client not initialized). Please check environment configuration." };
  }

  const message = `[CATEGORY SUGGESTION]
Title: ${name}
Discipline: ${discipline || "General"}
Rationale: ${why}
Example Nominee: ${example || "None provided"}
Suggested By: ${suggestorName || "Anonymous"} (${suggestorEmail})`;

  const { error: inqErr } = await admin.from("inquiries").insert({
    name: suggestorName || name,
    email: suggestorEmail,
    interest_type: "category_suggestion",
    message,
    source_page: "/awards/suggest",
    status: "new",
    consent_to_contact: true,
  });

  if (inqErr) {
    console.error("[categories] suggestion insert error:", inqErr.message);
    return { error: "Could not record category suggestion: " + inqErr.message };
  }

  // Send team notification and submitter confirmation receipt
  try {
    const origin = await siteOrigin();
    const reviewUrl = `${origin}/backstage/categories`;

    // Team notification
    try {
      const teamMail = categorySuggestionTeamEmail({
        title: name,
        discipline,
        why,
        example,
        suggestorName,
        suggestorEmail,
        reviewUrl,
      });
      await sendEmail({
        to: teamInboxAddress(),
        ...teamMail,
        replyTo: suggestorEmail,
      });
    } catch (teamErr) {
      console.error("[categories] team notification email error:", teamErr);
    }

    // Submitter receipt
    try {
      const receiptMail = categorySuggestionReceiptEmail({
        title: name,
        discipline,
        why,
        example,
        suggestorName,
        siteUrl: `${origin}/awards`,
      });
      await sendEmail({
        to: suggestorEmail,
        ...receiptMail,
        replyTo: teamInboxAddress(),
      });
    } catch (recErr) {
      console.error("[categories] submitter receipt email error:", recErr);
    }
  } catch (outerErr) {
    console.error("[categories] email orchestration error:", outerErr);
  }

  const fp = await getFingerprint();
  if (orgId) {
    await admin.rpc("write_audit", {
      p_org: orgId,
      p_actor_type: "participant",
      p_actor_id: null,
      p_action: "category.suggested",
      p_entity: "inquiries",
      p_entity_id: null,
      p_before: null,
      p_after: { name, discipline, suggestorEmail },
      p_ip_hash: fp.ipHash,
    });
  }

  const suggestionId = crypto.randomUUID();
  revalidatePath("/backstage/categories");
  return {
    message: `Thank you! Your category suggestion "${name}" has been submitted to the awards committee for review.`,
    suggestionId,
  };
}

export async function createCategoryAction(_prev: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const eligibility = String(fd.get("eligibility") ?? "").trim();
  const sortOrder = parseInt(String(fd.get("sort_order") ?? "0"), 10) || 0;
  const rawSlug = String(fd.get("slug") ?? "").trim();
  const slug = slugify(rawSlug || name);

  if (!name) return { error: "Category name is required." };

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database connection unavailable." };

  // Get current season
  const { data: season } = await supabase
    .from("seasons")
    .select("id")
    .eq("org_id", staff.orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!season) return { error: "No active season found to attach categories to." };

  const { error } = await supabase.from("award_categories").insert({
    org_id: staff.orgId,
    season_id: season.id,
    name,
    slug,
    description: description || null,
    eligibility: eligibility || null,
    sort_order: sortOrder,
    is_open: true,
  });

  if (error) {
    console.error("[categories] create failed:", error.message);
    if (error.message.includes("unique")) return { error: "A category with this name or slug already exists." };
    return { error: "Could not create category: " + error.message };
  }

  const fp = await getFingerprint();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.created",
      p_entity: "award_categories",
      p_entity_id: null,
      p_before: null,
      p_after: { name, slug, sortOrder },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/backstage");
  return { message: `Category "${name}" created successfully!` };
}

export async function updateCategoryAction(_prev: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const eligibility = String(fd.get("eligibility") ?? "").trim();
  const sortOrder = parseInt(String(fd.get("sort_order") ?? "0"), 10) || 0;
  const isOpen = fd.get("is_open") === "true" || fd.get("is_open") === "on";

  if (!id || !name) return { error: "Category ID and name are required." };

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database connection unavailable." };

  const { error } = await supabase
    .from("award_categories")
    .update({
      name,
      description: description || null,
      eligibility: eligibility || null,
      sort_order: sortOrder,
      is_open: isOpen,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("org_id", staff.orgId);

  if (error) {
    console.error("[categories] update failed:", error.message);
    return { error: "Failed to update category: " + error.message };
  }

  const fp = await getFingerprint();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.updated",
      p_entity: "award_categories",
      p_entity_id: id,
      p_before: null,
      p_after: { name, isOpen, sortOrder },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/backstage");
  return { message: `Category updated successfully!` };
}

export async function deleteCategoryAction(_prev: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  if (!id) return { error: "Category ID is required." };

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database connection unavailable." };

  const { error } = await supabase
    .from("award_categories")
    .delete()
    .eq("id", id)
    .eq("org_id", staff.orgId);

  if (error) {
    console.error("[categories] delete failed:", error.message);
    return { error: "Cannot delete category (it may already have nominees or finalists): " + error.message };
  }

  const fp = await getFingerprint();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.deleted",
      p_entity: "award_categories",
      p_entity_id: id,
      p_before: null,
      p_after: null,
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/backstage");
  return { message: "Category deleted." };
}

export async function archiveSuggestionAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  await admin
    .from("inquiries")
    .update({ status: "archived", reviewed_by: staff.userId, reviewed_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/backstage/categories");
}

const STANDARD_CATEGORIES = [
  { name: "Artist of the Year", slug: "artist-of-the-year", description: "A Denver artist whose work defined the year.", eligibility: "7-county Denver Metro area creatives with active releases or public work in the season." },
  { name: "Best Live Performance", slug: "best-live-performance", description: "One night on a Denver stage people still talk about.", eligibility: "Live stage performance, headline, or residency hosted in Denver Metro." },
  { name: "Breakout Act", slug: "breakout-act", description: "First full year of real momentum.", eligibility: "Emerging artist or group within their first 1-2 years of headline momentum." },
  { name: "DJ of the Year", slug: "dj-of-the-year", description: "Selector, producer or resident shaping the city's dance floors.", eligibility: "Denver-based resident, touring, or club DJ." },
  { name: "Venue of the Year", slug: "venue-of-the-year", description: "The room that showed up for local creatives.", eligibility: "Independent or community-centered venue located in Denver." },
  { name: "Visual Artist", slug: "visual-artist", description: "Painting, murals, photography, mixed media.", eligibility: "Visual creator with public murals, gallery showcases, or published works in Denver." },
  { name: "Creative Entrepreneur", slug: "creative-entrepreneur", description: "A business built on and for Denver's creative scene.", eligibility: "Founder, agency, or studio contributing directly to Denver's cultural ecosystem." },
  { name: "Community Champion", slug: "community-champion", description: "Someone lifting others up, on or off stage.", eligibility: "Organizer, educator, mentor, or advocate in the Denver creative community." },
];

export async function loadStandardCategoriesAction(): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database connection unavailable." };

  const { data: season } = await supabase
    .from("seasons")
    .select("id")
    .eq("org_id", staff.orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!season) return { error: "No active season found to attach categories to." };

  const { data: existing } = await supabase
    .from("award_categories")
    .select("slug")
    .eq("season_id", season.id)
    .eq("org_id", staff.orgId);

  const existingSlugs = new Set((existing ?? []).map((e: any) => e.slug));
  const toInsert = STANDARD_CATEGORIES.filter((c) => !existingSlugs.has(c.slug)).map((c, i) => ({
    org_id: staff.orgId,
    season_id: season.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    eligibility: c.eligibility,
    sort_order: (existing?.length ?? 0) + i + 1,
    is_open: true,
  }));

  if (toInsert.length === 0) {
    return { message: "All standard season categories already exist." };
  }

  const { error } = await supabase.from("award_categories").insert(toInsert);
  if (error) {
    console.error("[categories] standard insert error:", error.message);
    return { error: "Failed to load standard categories: " + error.message };
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/awards/nominate");
  return { message: `Successfully loaded ${toInsert.length} standard season categories!` };
}

export async function bulkCreateCategoriesAction(_prev: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const rawText = String(fd.get("raw_names") ?? "").trim();
  if (!rawText) return { error: "Enter at least one category name." };

  const lines = rawText
    .split(/[\r\n,]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return { error: "No valid category names parsed." };

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database connection unavailable." };

  const { data: season } = await supabase
    .from("seasons")
    .select("id")
    .eq("org_id", staff.orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!season) return { error: "No active season found." };

  const { data: existing } = await supabase
    .from("award_categories")
    .select("slug, sort_order")
    .eq("season_id", season.id)
    .eq("org_id", staff.orgId)
    .order("sort_order", { ascending: false });

  const existingSlugs = new Set((existing ?? []).map((e: any) => e.slug));
  let currentSort = existing?.[0]?.sort_order ?? 0;

  const toInsert: Array<{
    org_id: string;
    season_id: string;
    name: string;
    slug: string;
    description: string | null;
    eligibility: string | null;
    sort_order: number;
    is_open: boolean;
  }> = [];

  for (const name of lines) {
    let slug = slugify(name);
    if (existingSlugs.has(slug)) {
      slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
    }
    existingSlugs.add(slug);
    currentSort += 1;
    toInsert.push({
      org_id: staff.orgId,
      season_id: season.id,
      name,
      slug,
      description: null,
      eligibility: null,
      sort_order: currentSort,
      is_open: true,
    });
  }

  const { error } = await supabase.from("award_categories").insert(toInsert);
  if (error) {
    console.error("[categories] bulk insert error:", error.message);
    return { error: "Failed to create categories: " + error.message };
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/awards/nominate");
  return { message: `Successfully created ${toInsert.length} categories!` };
}
