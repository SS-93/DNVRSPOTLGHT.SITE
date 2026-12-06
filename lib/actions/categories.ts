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
import { AWARD_GROUP_TAGS, normalizeAwardGroupTags } from "@/lib/awards-tags";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function normalizeGroupTag(raw: FormDataEntryValue | null): string | null {
  const trimmed = String(raw ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface CategoryFormState {
  error?: string;
  message?: string;
  suggestionId?: string;
}

/**
 * Reads the active season's custom award group tags from `seasons.rules.award_group_tags`.
 * Falls back to the canonical `AWARD_GROUP_TAGS` when unset, empty, or DB unavailable.
 */
export async function getAwardGroupTags(): Promise<string[]> {
  try {
    const admin = getSupabaseAdmin();
    const orgId = await getOrgId();
    if (!admin || !orgId) return [...AWARD_GROUP_TAGS];

    const { data: season, error } = await admin
      .from("seasons")
      .select("rules")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !season) return [...AWARD_GROUP_TAGS];

    const rules =
      season.rules && typeof season.rules === "object" && !Array.isArray(season.rules)
        ? (season.rules as Record<string, unknown>)
        : {};

    return normalizeAwardGroupTags(rules.award_group_tags);
  } catch (err) {
    console.error("[categories] getAwardGroupTags error:", err);
    return [...AWARD_GROUP_TAGS];
  }
}

async function loadActiveSeasonRulesForTags(orgId: string) {
  const admin = getSupabaseAdmin();
  const client = admin ?? (await getSupabaseUser());
  if (!client) {
    return {
      client: null,
      admin,
      season: null,
      existingRules: {} as Record<string, unknown>,
      currentTags: [...AWARD_GROUP_TAGS],
    };
  }

  const { data: season } = await client
    .from("seasons")
    .select("id, rules")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const existingRules =
    season?.rules && typeof season.rules === "object" && !Array.isArray(season.rules)
      ? (season.rules as Record<string, unknown>)
      : {};

  return {
    client,
    admin,
    season,
    existingRules,
    currentTags: normalizeAwardGroupTags(existingRules.award_group_tags),
  };
}

async function persistAwardGroupTags(params: {
  orgId: string;
  seasonId: string;
  existingRules: Record<string, unknown>;
  nextTags: string[];
}): Promise<{ error?: string }> {
  const admin = getSupabaseAdmin();
  const client = admin ?? (await getSupabaseUser());
  if (!client) return { error: "Database connection unavailable." };

  const nextRules = {
    ...params.existingRules,
    award_group_tags: params.nextTags,
  };

  const { error } = await client
    .from("seasons")
    .update({ rules: nextRules })
    .eq("id", params.seasonId)
    .eq("org_id", params.orgId);

  if (error) {
    console.error("[categories] persist award_group_tags failed:", error.message);
    return { error: "Could not save group tags: " + error.message };
  }

  return {};
}

function revalidateTagConsumers() {
  revalidatePath("/backstage/categories");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
}

/**
 * Staff action: Append a new award category group tag to the active season.
 */
export async function addAwardGroupTagAction(
  _prev: CategoryFormState,
  fd: FormData,
): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const tagName = String(fd.get("tag_name") ?? "").trim();

  if (!tagName) return { error: "Enter a tag name." };
  if (tagName.length > 100) return { error: "Tag name must be 100 characters or fewer." };

  const { admin, season, existingRules, currentTags } = await loadActiveSeasonRulesForTags(staff.orgId);
  if (!season) return { error: "No active season found to save tags to." };

  const duplicate = currentTags.find((t) => t.toLowerCase() === tagName.toLowerCase());
  if (duplicate) {
    return { error: `A group tag named "${duplicate}" already exists.` };
  }

  const nextTags = [...currentTags, tagName];
  const saved = await persistAwardGroupTags({
    orgId: staff.orgId,
    seasonId: season.id,
    existingRules,
    nextTags,
  });
  if (saved.error) return { error: saved.error };

  const fp = await getFingerprint();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.tag_added",
      p_entity: "seasons",
      p_entity_id: season.id,
      p_before: { award_group_tags: currentTags },
      p_after: { added: tagName, award_group_tags: nextTags },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidateTagConsumers();
  return { message: `Added group tag "${tagName}".` };
}

/**
 * Staff action: Rename an existing group tag in season rules and cascade the
 * rename across all matching `award_categories` rows for this org.
 */
export async function renameAwardGroupTagAction(
  _prev: CategoryFormState,
  fd: FormData,
): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const oldName = String(fd.get("old_name") ?? "").trim();
  const newName = String(fd.get("new_name") ?? "").trim();

  if (!oldName) return { error: "Original tag name is required." };
  if (!newName) return { error: "New tag name cannot be empty." };
  if (newName.length > 100) return { error: "Tag name must be 100 characters or fewer." };
  if (oldName === newName) return { error: "Enter a different name to rename this tag." };

  const { admin, season, existingRules, currentTags } = await loadActiveSeasonRulesForTags(staff.orgId);
  if (!season) return { error: "No active season found to update tags." };

  const tagIndex = currentTags.findIndex((t) => t === oldName);
  if (tagIndex === -1) {
    return { error: `Group tag "${oldName}" was not found.` };
  }

  const collision = currentTags.find(
    (t, idx) => idx !== tagIndex && t.toLowerCase() === newName.toLowerCase(),
  );
  if (collision) {
    return { error: `Another group tag named "${collision}" already exists.` };
  }

  const nextTags = [...currentTags];
  nextTags[tagIndex] = newName;

  const saved = await persistAwardGroupTags({
    orgId: staff.orgId,
    seasonId: season.id,
    existingRules,
    nextTags,
  });
  if (saved.error) return { error: saved.error };

  const cascadeClient = admin ?? (await getSupabaseUser());
  if (!cascadeClient) {
    return { error: "Tag list updated, but database client was unavailable to update categories." };
  }

  const { error: cascadeErr } = await cascadeClient
    .from("award_categories")
    .update({ group_tag: newName, updated_at: new Date().toISOString() })
    .eq("org_id", staff.orgId)
    .eq("group_tag", oldName);

  if (cascadeErr) {
    console.error("[categories] rename tag cascade failed:", cascadeErr.message);
    return { error: "Tag renamed in season list, but updating categories failed: " + cascadeErr.message };
  }

  const fp = await getFingerprint();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.tag_renamed",
      p_entity: "seasons",
      p_entity_id: season.id,
      p_before: { oldName, award_group_tags: currentTags },
      p_after: { oldName, newName, award_group_tags: nextTags },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidateTagConsumers();
  return { message: `Renamed "${oldName}" to "${newName}" across all categories.` };
}

/**
 * Staff action: Delete a group tag from the active season and either untag or
 * reassign any matching `award_categories` rows.
 */
export async function deleteAwardGroupTagAction(
  _prev: CategoryFormState,
  fd: FormData,
): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const tagName = String(fd.get("tag_name") ?? "").trim();
  const rawReassignTo = String(fd.get("reassign_to") ?? "").trim();
  const reassignTo = rawReassignTo.length > 0 ? rawReassignTo : null;

  if (!tagName) return { error: "Tag name is required." };

  const { admin, season, existingRules, currentTags } = await loadActiveSeasonRulesForTags(staff.orgId);
  if (!season) return { error: "No active season found to update tags." };

  if (!currentTags.includes(tagName)) {
    return { error: `Group tag "${tagName}" was not found.` };
  }
  if (currentTags.length <= 1) {
    return { error: "At least one group tag must remain. Rename it or add another tag first." };
  }

  const nextTags = currentTags.filter((t) => t !== tagName);
  if (reassignTo && !nextTags.includes(reassignTo)) {
    return { error: "Selected reassignment tag is not valid." };
  }

  const updateClient = admin ?? (await getSupabaseUser());
  if (!updateClient) {
    return { error: "Database connection unavailable." };
  }

  const { error: catErr } = await updateClient
    .from("award_categories")
    .update({ group_tag: reassignTo, updated_at: new Date().toISOString() })
    .eq("org_id", staff.orgId)
    .eq("group_tag", tagName);

  if (catErr) {
    console.error("[categories] delete tag reassign failed:", catErr.message);
    return { error: "Could not update categories for deleted tag: " + catErr.message };
  }

  const saved = await persistAwardGroupTags({
    orgId: staff.orgId,
    seasonId: season.id,
    existingRules,
    nextTags,
  });
  if (saved.error) return { error: saved.error };

  const fp = await getFingerprint();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.tag_deleted",
      p_entity: "seasons",
      p_entity_id: season.id,
      p_before: { tagName, award_group_tags: currentTags },
      p_after: { deleted: tagName, reassignTo, award_group_tags: nextTags },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidateTagConsumers();
  return {
    message: reassignTo
      ? `Deleted "${tagName}" and reassigned its awards to "${reassignTo}".`
      : `Deleted "${tagName}".`,
  };
}

/**
 * Staff action: Persist a reordered list of award group tags on the active season.
 */
export async function reorderAwardGroupTagsAction(
  orderedTags: string[],
): Promise<{ error?: string; ok?: boolean }> {
  const staff = await assertStaff("season");

  if (!Array.isArray(orderedTags) || orderedTags.length === 0) {
    return { error: "No tag order provided." };
  }

  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of orderedTags) {
    if (typeof raw !== "string") return { error: "Invalid tag entry in reorder payload." };
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }

  if (cleaned.length === 0) {
    return { error: "At least one valid group tag is required." };
  }

  const { admin, season, existingRules, currentTags } = await loadActiveSeasonRulesForTags(staff.orgId);
  if (!season) return { error: "No active season found to save tag order." };

  const saved = await persistAwardGroupTags({
    orgId: staff.orgId,
    seasonId: season.id,
    existingRules,
    nextTags: cleaned,
  });
  if (saved.error) return { error: saved.error };

  const fp = await getFingerprint();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.tags_reordered",
      p_entity: "seasons",
      p_entity_id: season.id,
      p_before: { award_group_tags: currentTags },
      p_after: { award_group_tags: cleaned },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidateTagConsumers();
  return { ok: true };
}

/**
 * Reads latest season's `rules->>'category_submissions_enabled'`.
 * Defaults to `true` if unset or DB unavailable.
 */
export async function getCategorySubmissionsEnabled(): Promise<boolean> {
  try {
    const admin = getSupabaseAdmin();
    const orgId = await getOrgId();
    if (!admin || !orgId) return true;

    const { data: season, error } = await admin
      .from("seasons")
      .select("rules")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !season) return true;

    const rules =
      season.rules && typeof season.rules === "object" && !Array.isArray(season.rules)
        ? (season.rules as Record<string, unknown>)
        : {};

    if (typeof rules.category_submissions_enabled === "boolean") {
      return rules.category_submissions_enabled;
    }

    return true;
  } catch (err) {
    console.error("[categories] getCategorySubmissionsEnabled error:", err);
    return true;
  }
}

/**
 * Staff action: Enable or disable public category submissions on the active season.
 */
export async function toggleCategorySubmissionsAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const rawEnabled = fd.get("enabled");
  const enabled = rawEnabled === "true" || rawEnabled === "on" || rawEnabled === "1";

  const admin = getSupabaseAdmin();
  const client = admin ?? (await getSupabaseUser());
  if (!client) return;

  const { data: season } = await client
    .from("seasons")
    .select("id, rules")
    .eq("org_id", staff.orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!season) return;

  const existingRules =
    season.rules && typeof season.rules === "object" && !Array.isArray(season.rules)
      ? (season.rules as Record<string, unknown>)
      : {};

  const prevEnabled =
    typeof existingRules.category_submissions_enabled === "boolean"
      ? existingRules.category_submissions_enabled
      : true;

  const nextRules = {
    ...existingRules,
    category_submissions_enabled: enabled,
  };

  const { error } = await client
    .from("seasons")
    .update({ rules: nextRules })
    .eq("id", season.id)
    .eq("org_id", staff.orgId);

  if (error) {
    console.error("[categories] toggle submissions failed:", error.message);
    return;
  }

  const fp = await getFingerprint();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "season.category_submissions_toggled",
      p_entity: "seasons",
      p_entity_id: season.id,
      p_before: { category_submissions_enabled: prevEnabled },
      p_after: { category_submissions_enabled: enabled },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/");
  revalidatePath("/awards/suggest");
  revalidatePath("/events/awards");
  revalidatePath("/backstage/categories");
}

/**
 * Public action: Suggest a new award category.
 * NEVER inserts into award_categories — only inserts into inquiries
 * (`interest_type: "category_suggestion"`, `status: "pending"`) for staff approval.
 */
export async function submitCategorySuggestionAction(
  _prev: CategoryFormState,
  fd: FormData
): Promise<CategoryFormState> {
  const submissionsEnabled = await getCategorySubmissionsEnabled();
  if (!submissionsEnabled) {
    return { error: "Category submissions are currently closed." };
  }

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
    return {
      error:
        "Submission service temporarily unavailable (Database client not initialized). Please check environment configuration.",
    };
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
    status: "pending",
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
  const groupTag = normalizeGroupTag(fd.get("group_tag"));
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
    group_tag: groupTag,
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
      p_after: { name, slug, groupTag, sortOrder },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/backstage");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
  return { message: `Category "${name}" created successfully!` };
}

export async function updateCategoryAction(_prev: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const eligibility = String(fd.get("eligibility") ?? "").trim();
  const groupTag = normalizeGroupTag(fd.get("group_tag"));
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
      group_tag: groupTag,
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
      p_after: { name, groupTag, isOpen, sortOrder },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/backstage");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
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
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
  return { message: "Category deleted." };
}

/**
 * Staff action: Approve a community category suggestion, creating an official
 * award category and marking the inquiry row as "approved".
 */
export async function approveSuggestionAction(
  _prev: CategoryFormState,
  fd: FormData
): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const suggestionId = String(fd.get("suggestion_id") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const eligibility = String(fd.get("eligibility") ?? "").trim();
  const groupTag = normalizeGroupTag(fd.get("group_tag"));
  const rawIsOpen = fd.get("is_open");
  const isOpen = rawIsOpen === null ? true : rawIsOpen === "true" || rawIsOpen === "on";

  if (!UUID_RE.test(suggestionId)) {
    return { error: "Invalid suggestion ID." };
  }
  if (!name) {
    return { error: "Category title is required to approve." };
  }

  const supabase = await getSupabaseUser();
  const admin = getSupabaseAdmin();
  if (!supabase || !admin) {
    return { error: "Database connection unavailable." };
  }

  const { data: season } = await supabase
    .from("seasons")
    .select("id")
    .eq("org_id", staff.orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!season) {
    return { error: "No active season found to attach categories to." };
  }

  const { data: existing } = await supabase
    .from("award_categories")
    .select("slug, sort_order")
    .eq("season_id", season.id)
    .eq("org_id", staff.orgId)
    .order("sort_order", { ascending: false });

  const existingSlugs = new Set((existing ?? []).map((e) => e.slug as string));
  const nextSortOrder = (existing?.[0]?.sort_order ?? 0) + 1;

  let slug = slugify(name);
  if (existingSlugs.has(slug)) {
    slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("award_categories")
    .insert({
      org_id: staff.orgId,
      season_id: season.id,
      name,
      slug,
      description: description || null,
      eligibility: eligibility || null,
      group_tag: groupTag,
      sort_order: nextSortOrder,
      is_open: isOpen,
    })
    .select("id")
    .single();

  if (insertErr) {
    console.error("[categories] approve suggestion insert failed:", insertErr.message);
    if (insertErr.message.includes("unique")) {
      return { error: "A category with this name or slug already exists." };
    }
    return { error: "Could not create category: " + insertErr.message };
  }

  const { error: inqErr } = await admin
    .from("inquiries")
    .update({ status: "approved" })
    .eq("id", suggestionId);

  if (inqErr) {
    console.error("[categories] mark suggestion approved failed:", inqErr.message);
  }

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "category.suggestion_approved",
    p_entity: "award_categories",
    p_entity_id: inserted?.id ?? null,
    p_before: { suggestionId, status: "pending" },
    p_after: { suggestionId, name, slug, groupTag, isOpen, sortOrder: nextSortOrder },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/backstage/categories");
  revalidatePath("/backstage");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");

  return {
    message: `Approved "${name}" and added to official awards!`,
    suggestionId,
  };
}

/**
 * Staff action: Reject a community category suggestion.
 */
export async function rejectSuggestionAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  if (!UUID_RE.test(id)) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { error } = await admin.from("inquiries").update({ status: "rejected" }).eq("id", id);
  if (error) {
    console.error("[categories] reject suggestion failed:", error.message);
    return;
  }

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "category.suggestion_rejected",
    p_entity: "inquiries",
    p_entity_id: id,
    p_before: null,
    p_after: { status: "rejected" },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/backstage/categories");
}

/**
 * Staff action: Archive a community category suggestion.
 * Note: `inquiries` has no `reviewed_by` or `reviewed_at` columns — update `status` only.
 */
export async function archiveSuggestionAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  if (!UUID_RE.test(id)) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { error } = await admin.from("inquiries").update({ status: "archived" }).eq("id", id);
  if (error) {
    console.error("[categories] archive suggestion failed:", error.message);
    return;
  }

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "category.suggestion_archived",
    p_entity: "inquiries",
    p_entity_id: id,
    p_before: null,
    p_after: { status: "archived" },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/backstage/categories");
}

/**
 * Staff action: Permanently delete a community category suggestion from inquiries.
 */
export async function deleteSuggestionAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("season");
  const id = String(fd.get("id") ?? "").trim();
  if (!UUID_RE.test(id)) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { error } = await admin
    .from("inquiries")
    .delete()
    .eq("id", id)
    .eq("interest_type", "category_suggestion");

  if (error) {
    console.error("[categories] delete suggestion failed:", error.message);
    return;
  }

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "category.suggestion_deleted",
    p_entity: "inquiries",
    p_entity_id: id,
    p_before: null,
    p_after: { deleted: true },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/backstage/categories");
}

/**
 * Staff action: Persist drag-and-drop category sort order (`sort_order` = 1..N).
 */
export async function reorderCategoriesAction(
  orderedIds: string[]
): Promise<{ error?: string; ok?: boolean }> {
  const staff = await assertStaff("season");

  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { error: "No category order provided." };
  }

  const valid = orderedIds.every((id) => typeof id === "string" && UUID_RE.test(id));
  if (!valid) {
    return { error: "Invalid category ID in reorder payload." };
  }

  const supabase = await getSupabaseUser();
  if (!supabase) return { error: "Database connection unavailable." };

  const now = new Date().toISOString();
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("award_categories")
        .update({ sort_order: index + 1, updated_at: now })
        .eq("id", id)
        .eq("org_id", staff.orgId)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    console.error("[categories] reorder failed:", failed.error.message);
    return { error: "Failed to save category order: " + failed.error.message };
  }

  const fp = await getFingerprint();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "category.reordered",
      p_entity: "award_categories",
      p_entity_id: null,
      p_before: null,
      p_after: { count: orderedIds.length, orderedIds },
      p_ip_hash: fp.ipHash,
    });
  }

  revalidatePath("/backstage/categories");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
  return { ok: true };
}

const STANDARD_CATEGORIES = [
  {
    name: "Artist of the Year",
    slug: "artist-of-the-year",
    group_tag: "MUSIC ARTISTS & CREATORS",
    description: "A Denver artist whose work defined the year.",
    eligibility: "7-county Denver Metro area creatives with active releases or public work in the season.",
  },
  {
    name: "Best Live Performance",
    slug: "best-live-performance",
    group_tag: "MUSIC ARTISTS & CREATORS",
    description: "One night on a Denver stage people still talk about.",
    eligibility: "Live stage performance, headline, or residency hosted in Denver Metro.",
  },
  {
    name: "Breakout Act",
    slug: "breakout-act",
    group_tag: "MUSIC ARTISTS & CREATORS",
    description: "First full year of real momentum.",
    eligibility: "Emerging artist or group within their first 1-2 years of headline momentum.",
  },
  {
    name: "DJ of the Year",
    slug: "dj-of-the-year",
    group_tag: "MUSIC ARTISTS & CREATORS",
    description: "Selector, producer or resident shaping the city's dance floors.",
    eligibility: "Denver-based resident, touring, or club DJ.",
  },
  {
    name: "Venue of the Year",
    slug: "venue-of-the-year",
    group_tag: "MUSIC INDUSTRY & BUSINESS",
    description: "The room that showed up for local creatives.",
    eligibility: "Independent or community-centered venue located in Denver.",
  },
  {
    name: "Visual Artist",
    slug: "visual-artist",
    group_tag: "CREATIVE & VISUAL MEDIA",
    description: "Painting, murals, photography, mixed media.",
    eligibility: "Visual creator with public murals, gallery showcases, or published works in Denver.",
  },
  {
    name: "Creative Entrepreneur",
    slug: "creative-entrepreneur",
    group_tag: "MUSIC INDUSTRY & BUSINESS",
    description: "A business built on and for Denver's creative scene.",
    eligibility: "Founder, agency, or studio contributing directly to Denver's cultural ecosystem.",
  },
  {
    name: "Community Champion",
    slug: "community-champion",
    group_tag: "COMMUNITY & ORGANIZATIONS",
    description: "Someone lifting others up, on or off stage.",
    eligibility: "Organizer, educator, mentor, or advocate in the Denver creative community.",
  },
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

  const existingSlugs = new Set((existing ?? []).map((e) => e.slug as string));
  const toInsert = STANDARD_CATEGORIES.filter((c) => !existingSlugs.has(c.slug)).map((c, i) => ({
    org_id: staff.orgId,
    season_id: season.id,
    name: c.name,
    slug: c.slug,
    group_tag: c.group_tag,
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
  revalidatePath("/backstage");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
  return { message: `Successfully loaded ${toInsert.length} standard season categories!` };
}

export async function bulkCreateCategoriesAction(_prev: CategoryFormState, fd: FormData): Promise<CategoryFormState> {
  const staff = await assertStaff("season");
  const rawText = String(fd.get("raw_names") ?? "").trim();
  const groupTag = normalizeGroupTag(fd.get("group_tag"));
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

  const existingSlugs = new Set((existing ?? []).map((e) => e.slug as string));
  let currentSort = existing?.[0]?.sort_order ?? 0;

  const toInsert: Array<{
    org_id: string;
    season_id: string;
    name: string;
    slug: string;
    description: string | null;
    eligibility: string | null;
    group_tag: string | null;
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
      group_tag: groupTag,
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
  revalidatePath("/backstage");
  revalidatePath("/events/awards");
  revalidatePath("/awards/nominate");
  return { message: `Successfully created ${toInsert.length} categories!` };
}
