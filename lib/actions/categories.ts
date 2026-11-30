"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseUser } from "@/lib/server/supabase-user";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getFingerprint } from "@/lib/server/request";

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
