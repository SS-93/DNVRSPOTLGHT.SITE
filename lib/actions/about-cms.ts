"use server";

import { revalidatePath } from "next/cache";
import { org } from "@/config/organization";
import { aboutBody, faq as defaultFaqList } from "@/config/content";
import { assertStaff } from "@/lib/server/auth";
import { getOrgId } from "@/lib/server/org";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getFingerprint } from "@/lib/server/request";

export interface AboutCmsContent {
  eyebrow: string;
  title: string;
  lead: string;
  story: string;
  mission: string;
  showFaq: boolean;
  updatedAt?: string;
}

export interface TeamMemberItem {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
  instagram?: string;
  linkedin?: string;
  sortOrder: number;
}

export interface FaqCmsItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  sortOrder: number;
}

export interface AboutCmsData {
  about: AboutCmsContent;
  teamMembers: TeamMemberItem[];
  faqItems: FaqCmsItem[];
}

export interface AboutActionState {
  error?: string;
  message?: string;
}

export interface TeamPhotoSignedUploadResult {
  signedUrl?: string;
  path?: string;
  publicUrl?: string;
  error?: string;
}

export interface SaveTeamMemberInput {
  id?: string;
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
  instagram?: string;
  linkedin?: string;
}

export interface SaveTeamMemberResult {
  error?: string;
  message?: string;
  member?: TeamMemberItem;
}

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

function defaultAboutContent(): AboutCmsContent {
  return {
    eyebrow: org.tagline,
    title: `About ${org.name}`,
    lead: aboutBody,
    story: "",
    mission: "",
    showFaq: true,
  };
}

function defaultFaqItems(): FaqCmsItem[] {
  return defaultFaqList.map((item, idx) => ({
    id: `00000000-0000-4000-8000-${String(idx + 1).padStart(12, "0")}`,
    question: item.q,
    answer: item.a,
    sortOrder: idx + 1,
  }));
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

function resolveSafeExt(filename: string, contentType: string): string {
  const rawExt = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  if (rawExt && EXT_TO_MIME[rawExt]) return rawExt;
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  if (contentType === "image/avif") return "avif";
  return "jpg";
}

function normalizeAboutContent(raw: unknown): AboutCmsContent {
  const defaults = defaultAboutContent();
  if (!raw || typeof raw !== "object") return defaults;
  const obj = raw as Record<string, unknown>;
  const eyebrow = typeof obj.eyebrow === "string" ? obj.eyebrow.trim() : "";
  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  const lead = typeof obj.lead === "string" ? obj.lead.trim() : "";
  const story = typeof obj.story === "string" ? obj.story.trim() : "";
  const mission = typeof obj.mission === "string" ? obj.mission.trim() : "";
  const showFaq = typeof obj.showFaq === "boolean" ? obj.showFaq : defaults.showFaq;
  const updatedAt = typeof obj.updatedAt === "string" ? obj.updatedAt : undefined;

  return {
    eyebrow: eyebrow || defaults.eyebrow,
    title: title || defaults.title,
    lead: lead || defaults.lead,
    story,
    mission,
    showFaq,
    updatedAt,
  };
}

function normalizeTeamMembers(raw: unknown): TeamMemberItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, idx) => {
      const sortOrder =
        typeof item.sortOrder === "number" && Number.isFinite(item.sortOrder)
          ? item.sortOrder
          : idx + 1;
      return {
        id: String(item.id ?? `member-${idx + 1}`),
        name: String(item.name ?? "").trim(),
        role: String(item.role ?? "").trim(),
        bio: String(item.bio ?? "").trim(),
        photoUrl: typeof item.photoUrl === "string" && item.photoUrl.trim() ? item.photoUrl.trim() : undefined,
        instagram: typeof item.instagram === "string" && item.instagram.trim() ? item.instagram.trim() : undefined,
        linkedin: typeof item.linkedin === "string" && item.linkedin.trim() ? item.linkedin.trim() : undefined,
        sortOrder,
      };
    })
    .filter((m) => Boolean(m.id && m.name))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function normalizeFaqItems(raw: unknown): FaqCmsItem[] {
  if (!Array.isArray(raw)) return defaultFaqItems();
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, idx) => {
      const sortOrder =
        typeof item.sortOrder === "number" && Number.isFinite(item.sortOrder)
          ? item.sortOrder
          : idx + 1;
      const category =
        typeof item.category === "string" && item.category.trim() ? item.category.trim() : undefined;
      return {
        id: String(item.id ?? `faq-${idx + 1}`),
        question: String(item.question ?? "").trim(),
        answer: String(item.answer ?? "").trim(),
        category,
        sortOrder,
      };
    })
    .filter((item) => Boolean(item.id && item.question && item.answer))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function revalidateAboutRoutes() {
  revalidatePath("/about");
  revalidatePath("/about/team");
  revalidatePath("/faq");
  revalidatePath("/backstage/about");
}

/** Public + Backstage server helper — reads `organizations.config_overrides` with graceful fallbacks. */
export async function getAboutCmsData(): Promise<AboutCmsData> {
  const admin = getSupabaseAdmin();
  const orgId = await getOrgId();

  if (!admin || !orgId) {
    return {
      about: defaultAboutContent(),
      teamMembers: [],
      faqItems: defaultFaqItems(),
    };
  }

  try {
    const { data, error } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", orgId)
      .maybeSingle();

    if (error) {
      console.error("[about-cms] fetch org config_overrides error:", error.message);
      return {
        about: defaultAboutContent(),
        teamMembers: [],
        faqItems: defaultFaqItems(),
      };
    }

    const overrides = (data?.config_overrides as Record<string, unknown>) ?? {};

    return {
      about: normalizeAboutContent(overrides.about_cms),
      teamMembers: normalizeTeamMembers(overrides.team_members),
      faqItems: normalizeFaqItems(overrides.faq_items),
    };
  } catch (err) {
    console.error("[about-cms] unexpected read error:", err);
    return {
      about: defaultAboutContent(),
      teamMembers: [],
      faqItems: defaultFaqItems(),
    };
  }
}

/** Staff action: Save About page copy & FAQ visibility toggle. */
export async function saveAboutContentAction(
  _prev: AboutActionState,
  fd: FormData,
): Promise<AboutActionState> {
  const staff = await assertStaff("content");

  const eyebrow = String(fd.get("eyebrow") ?? "").trim();
  const title = String(fd.get("title") ?? "").trim();
  const lead = String(fd.get("lead") ?? "").trim();
  const story = String(fd.get("story") ?? "").trim();
  const mission = String(fd.get("mission") ?? "").trim();
  const showFaqRaw = fd.get("show_faq") ?? fd.get("showFaq");
  const showFaq = showFaqRaw === "on" || showFaqRaw === "true" || showFaqRaw === "1";

  if (!title) return { error: "Please enter a headline for the About page." };
  if (!lead) return { error: "Please enter a lead paragraph for the About page." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  try {
    const { data: orgData, error: fetchErr } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    if (fetchErr) {
      return { error: "Failed to load current About content: " + fetchErr.message };
    }

    const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    const prevAbout = normalizeAboutContent(currentOverrides.about_cms);

    const nextAbout: AboutCmsContent = {
      eyebrow: eyebrow || org.tagline,
      title,
      lead,
      story,
      mission,
      showFaq,
      updatedAt: new Date().toISOString(),
    };

    const { error: updateErr } = await admin
      .from("organizations")
      .update({
        config_overrides: { ...currentOverrides, about_cms: nextAbout },
      })
      .eq("id", staff.orgId);

    if (updateErr) {
      return { error: "Failed to save About content: " + updateErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: "about.updated",
      p_entity: "about_cms",
      p_entity_id: staff.orgId,
      p_before: { title: prevAbout.title, showFaq: prevAbout.showFaq },
      p_after: { title: nextAbout.title, showFaq: nextAbout.showFaq, hasStory: Boolean(story), hasMission: Boolean(mission) },
      p_ip_hash: fp.ipHash,
    });

    revalidateAboutRoutes();
    return { message: "About page content saved and published live." };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("[about-cms] saveAboutContentAction error:", err);
    return { error: "Unexpected error: " + msg };
  }
}

/** Staff action: Create a direct-to-Supabase signed upload URL for a team portrait. */
export async function createTeamPhotoSignedUploadAction(input: {
  memberId: string;
  filename: string;
  contentType: string;
}): Promise<TeamPhotoSignedUploadResult> {
  const staff = await assertStaff("content");

  const safeMemberId = sanitizeId(String(input.memberId ?? "").trim());
  if (!safeMemberId) {
    return { error: "Invalid team member identifier." };
  }

  const filename = String(input.filename ?? "").trim();
  const rawExt = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  const contentType = String(input.contentType ?? "").trim().toLowerCase() || EXT_TO_MIME[rawExt] || "";

  if (!IMAGE_MIME_TYPES.has(contentType)) {
    return { error: "Portrait photo must be a JPEG, PNG, WEBP, or AVIF image." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const stamp = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const ext = resolveSafeExt(filename, contentType);
  const safeName = `portrait_${stamp}.${ext}`;
  const storagePath = `${staff.orgId}/team/${safeMemberId}/${safeName}`;

  const { data, error } = await admin.storage
    .from("media-public")
    .createSignedUploadUrl(storagePath, { upsert: true });

  if (error || !data?.signedUrl) {
    console.error("[about-cms] team photo signed upload error:", error?.message);
    return { error: "Could not initialize photo upload: " + (error?.message ?? "Unknown error") };
  }

  const publicUrl = admin.storage.from("media-public").getPublicUrl(storagePath).data.publicUrl;

  return {
    signedUrl: data.signedUrl,
    path: data.path,
    publicUrl,
  };
}

/** Staff action: Create or update a team member. */
export async function saveTeamMemberAction(
  payload: SaveTeamMemberInput,
): Promise<SaveTeamMemberResult> {
  const staff = await assertStaff("content");

  const name = String(payload.name ?? "").trim();
  const role = String(payload.role ?? "").trim();
  const bio = String(payload.bio ?? "").trim();
  const photoUrl = String(payload.photoUrl ?? "").trim() || undefined;
  const instagram = String(payload.instagram ?? "").trim() || undefined;
  const linkedin = String(payload.linkedin ?? "").trim() || undefined;

  if (!name) return { error: "Please enter the team member's name." };
  if (!role) return { error: "Please enter the team member's role or title." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  try {
    const { data: orgData, error: fetchErr } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    if (fetchErr) {
      return { error: "Failed to load team roster: " + fetchErr.message };
    }

    const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    const existingMembers = normalizeTeamMembers(currentOverrides.team_members);

    const requestedId = payload.id ? sanitizeId(String(payload.id).trim()) : "";
    const existingIndex = requestedId
      ? existingMembers.findIndex((m) => m.id === requestedId)
      : -1;
    const isUpdate = existingIndex !== -1;

    let savedMember: TeamMemberItem;
    let updatedMembers: TeamMemberItem[];
    let beforeSnapshot: Record<string, unknown> | null = null;

    if (isUpdate) {
      const prev = existingMembers[existingIndex];
      beforeSnapshot = { name: prev.name, role: prev.role, sortOrder: prev.sortOrder };
      savedMember = {
        id: prev.id,
        name,
        role,
        bio,
        photoUrl,
        instagram,
        linkedin,
        sortOrder: prev.sortOrder,
      };
      updatedMembers = existingMembers.map((m, idx) => (idx === existingIndex ? savedMember : m));
    } else {
      const maxOrder = existingMembers.reduce((max, m) => Math.max(max, m.sortOrder), 0);
      savedMember = {
        id: requestedId || crypto.randomUUID(),
        name,
        role,
        bio,
        photoUrl,
        instagram,
        linkedin,
        sortOrder: maxOrder + 1,
      };
      updatedMembers = [...existingMembers, savedMember];
    }

    const { error: updateErr } = await admin
      .from("organizations")
      .update({
        config_overrides: { ...currentOverrides, team_members: updatedMembers },
      })
      .eq("id", staff.orgId);

    if (updateErr) {
      return { error: "Failed to save team member: " + updateErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: isUpdate ? "team_member.updated" : "team_member.created",
      p_entity: "team_members",
      p_entity_id: savedMember.id,
      p_before: beforeSnapshot,
      p_after: { name: savedMember.name, role: savedMember.role, hasPhoto: Boolean(photoUrl) },
      p_ip_hash: fp.ipHash,
    });

    revalidatePath("/about");
    revalidatePath("/about/team");
    revalidatePath("/backstage/about");

    return {
      member: savedMember,
      message: isUpdate
        ? `Updated ${savedMember.name}.`
        : `Added ${savedMember.name} to the team.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("[about-cms] saveTeamMemberAction error:", err);
    return { error: "Unexpected error: " + msg };
  }
}

/** Staff action: Delete a team member by ID. */
export async function deleteTeamMemberAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingMembers = normalizeTeamMembers(currentOverrides.team_members);
  const target = existingMembers.find((m) => m.id === id);
  if (!target) return;

  const updatedMembers = existingMembers
    .filter((m) => m.id !== id)
    .map((m, idx) => ({ ...m, sortOrder: idx + 1 }));

  await admin
    .from("organizations")
    .update({
      config_overrides: { ...currentOverrides, team_members: updatedMembers },
    })
    .eq("id", staff.orgId);

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "team_member.deleted",
    p_entity: "team_members",
    p_entity_id: target.id,
    p_before: { name: target.name, role: target.role },
    p_after: null,
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/about");
  revalidatePath("/about/team");
  revalidatePath("/backstage/about");
}

/** Staff action: Reorder team members to match orderedIds (sortOrder 1..N). */
export async function reorderTeamMembersAction(orderedIds: string[]): Promise<AboutActionState> {
  const staff = await assertStaff("content");
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { error: "No team order provided." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData, error: fetchErr } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  if (fetchErr) return { error: "Failed to load team roster: " + fetchErr.message };

  const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingMembers = normalizeTeamMembers(currentOverrides.team_members);
  const byId = new Map(existingMembers.map((m) => [m.id, m]));

  const reordered: TeamMemberItem[] = [];
  const seen = new Set<string>();
  for (const id of orderedIds) {
    const found = byId.get(id);
    if (found && !seen.has(id)) {
      reordered.push(found);
      seen.add(id);
    }
  }
  for (const member of existingMembers) {
    if (!seen.has(member.id)) {
      reordered.push(member);
    }
  }

  const normalized = reordered.map((m, idx) => ({ ...m, sortOrder: idx + 1 }));

  const { error: updateErr } = await admin
    .from("organizations")
    .update({
      config_overrides: { ...currentOverrides, team_members: normalized },
    })
    .eq("id", staff.orgId);

  if (updateErr) return { error: "Failed to save team order: " + updateErr.message };

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "team_member.reordered",
    p_entity: "team_members",
    p_entity_id: staff.orgId,
    p_before: { order: existingMembers.map((m) => m.id) },
    p_after: { order: normalized.map((m) => m.id) },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/about");
  revalidatePath("/about/team");
  revalidatePath("/backstage/about");

  return { message: "Team order updated." };
}

/** Staff action: Create or update an FAQ item. */
export async function saveFaqItemAction(
  _prev: AboutActionState,
  fd: FormData,
): Promise<AboutActionState> {
  const staff = await assertStaff("content");

  const rawId = String(fd.get("id") ?? "").trim();
  const question = String(fd.get("question") ?? "").trim();
  const answer = String(fd.get("answer") ?? "").trim();
  const category = String(fd.get("category") ?? "").trim() || undefined;

  if (!question) return { error: "Please enter a question." };
  if (!answer) return { error: "Please enter an answer." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  try {
    const { data: orgData, error: fetchErr } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    if (fetchErr) {
      return { error: "Failed to load FAQ items: " + fetchErr.message };
    }

    const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    const existingFaqs = normalizeFaqItems(currentOverrides.faq_items);

    const existingIndex = rawId ? existingFaqs.findIndex((item) => item.id === rawId) : -1;
    const isUpdate = existingIndex !== -1;

    let savedFaq: FaqCmsItem;
    let updatedFaqs: FaqCmsItem[];
    let beforeSnapshot: Record<string, unknown> | null = null;

    if (isUpdate) {
      const prev = existingFaqs[existingIndex];
      beforeSnapshot = { question: prev.question, category: prev.category ?? null };
      savedFaq = {
        id: prev.id,
        question,
        answer,
        category,
        sortOrder: prev.sortOrder,
      };
      updatedFaqs = existingFaqs.map((item, idx) => (idx === existingIndex ? savedFaq : item));
    } else {
      const maxOrder = existingFaqs.reduce((max, item) => Math.max(max, item.sortOrder), 0);
      savedFaq = {
        id: crypto.randomUUID(),
        question,
        answer,
        category,
        sortOrder: maxOrder + 1,
      };
      updatedFaqs = [...existingFaqs, savedFaq];
    }

    const { error: updateErr } = await admin
      .from("organizations")
      .update({
        config_overrides: { ...currentOverrides, faq_items: updatedFaqs },
      })
      .eq("id", staff.orgId);

    if (updateErr) {
      return { error: "Failed to save FAQ item: " + updateErr.message };
    }

    const fp = await getFingerprint();
    await admin.rpc("write_audit", {
      p_org: staff.orgId,
      p_actor_type: "staff",
      p_actor_id: staff.userId,
      p_action: isUpdate ? "faq.updated" : "faq.created",
      p_entity: "faq_items",
      p_entity_id: savedFaq.id,
      p_before: beforeSnapshot,
      p_after: { question: savedFaq.question, category: savedFaq.category ?? null },
      p_ip_hash: fp.ipHash,
    });

    revalidatePath("/about");
    revalidatePath("/faq");
    revalidatePath("/backstage/about");

    return {
      message: isUpdate ? "FAQ item updated." : "FAQ item added.",
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("[about-cms] saveFaqItemAction error:", err);
    return { error: "Unexpected error: " + msg };
  }
}

/** Staff action: Delete an FAQ item by ID. */
export async function deleteFaqItemAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingFaqs = normalizeFaqItems(currentOverrides.faq_items);
  const target = existingFaqs.find((item) => item.id === id);
  if (!target) return;

  const updatedFaqs = existingFaqs
    .filter((item) => item.id !== id)
    .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));

  await admin
    .from("organizations")
    .update({
      config_overrides: { ...currentOverrides, faq_items: updatedFaqs },
    })
    .eq("id", staff.orgId);

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "faq.deleted",
    p_entity: "faq_items",
    p_entity_id: target.id,
    p_before: { question: target.question, category: target.category ?? null },
    p_after: null,
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/about");
  revalidatePath("/faq");
  revalidatePath("/backstage/about");
}

/** Staff action: Reorder FAQ items to match orderedIds (sortOrder 1..N). */
export async function reorderFaqItemsAction(orderedIds: string[]): Promise<AboutActionState> {
  const staff = await assertStaff("content");
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { error: "No FAQ order provided." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData, error: fetchErr } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  if (fetchErr) return { error: "Failed to load FAQ items: " + fetchErr.message };

  const currentOverrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingFaqs = normalizeFaqItems(currentOverrides.faq_items);
  const byId = new Map(existingFaqs.map((item) => [item.id, item]));

  const reordered: FaqCmsItem[] = [];
  const seen = new Set<string>();
  for (const id of orderedIds) {
    const found = byId.get(id);
    if (found && !seen.has(id)) {
      reordered.push(found);
      seen.add(id);
    }
  }
  for (const item of existingFaqs) {
    if (!seen.has(item.id)) {
      reordered.push(item);
    }
  }

  const normalized = reordered.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));

  const { error: updateErr } = await admin
    .from("organizations")
    .update({
      config_overrides: { ...currentOverrides, faq_items: normalized },
    })
    .eq("id", staff.orgId);

  if (updateErr) return { error: "Failed to save FAQ order: " + updateErr.message };

  const fp = await getFingerprint();
  await admin.rpc("write_audit", {
    p_org: staff.orgId,
    p_actor_type: "staff",
    p_actor_id: staff.userId,
    p_action: "faq.reordered",
    p_entity: "faq_items",
    p_entity_id: staff.orgId,
    p_before: { order: existingFaqs.map((f) => f.id) },
    p_after: { order: normalized.map((f) => f.id) },
    p_ip_hash: fp.ipHash,
  });

  revalidatePath("/about");
  revalidatePath("/faq");
  revalidatePath("/backstage/about");

  return { message: "FAQ order updated." };
}
