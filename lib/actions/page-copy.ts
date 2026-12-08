"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import {
  EDITABLE_PAGE_MAP,
  normalizePageCopyMap,
  type EditablePageKey,
  type PageCopyEntry,
} from "@/lib/page-copy";

export interface PageCopyActionState {
  error?: string;
  message?: string;
  savedKey?: string;
}

export async function getAllPageCopy(): Promise<Record<EditablePageKey, PageCopyEntry>> {
  const admin = getSupabaseAdmin();
  if (!admin) return normalizePageCopyMap(null);

  try {
    const { data } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();
    const overrides = (data?.config_overrides as Record<string, unknown>) ?? {};
    return normalizePageCopyMap(overrides.page_copy);
  } catch {
    return normalizePageCopyMap(null);
  }
}

export async function getPageCopy(key: EditablePageKey): Promise<PageCopyEntry> {
  const all = await getAllPageCopy();
  return all[key];
}

export async function savePageCopyAction(
  _prev: PageCopyActionState,
  fd: FormData,
): Promise<PageCopyActionState> {
  const staff = await assertStaff("content");
  const key = String(fd.get("page_key") ?? "").trim() as EditablePageKey;
  const def = EDITABLE_PAGE_MAP[key];
  if (!def) return { error: "Unknown page selected." };

  const eyebrow = String(fd.get("eyebrow") ?? "").trim();
  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();

  if (!title) return { error: "Page title cannot be blank." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database unavailable." };

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingMap =
    overrides.page_copy && typeof overrides.page_copy === "object"
      ? (overrides.page_copy as Record<string, unknown>)
      : {};

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        page_copy: {
          ...existingMap,
          [key]: {
            eyebrow: eyebrow || def.defaults.eyebrow,
            title,
            description: description || def.defaults.description,
          },
        },
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Could not save page copy: " + error.message };

  revalidatePath(def.route);
  revalidatePath("/backstage/pages");
  return {
    message: `Updated "${def.label}" (${def.route}) live!`,
    savedKey: key,
  };
}

export async function resetPageCopyAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("content");
  const key = String(fd.get("page_key") ?? "").trim() as EditablePageKey;
  const def = EDITABLE_PAGE_MAP[key];
  if (!def) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existingMap =
    overrides.page_copy && typeof overrides.page_copy === "object"
      ? { ...(overrides.page_copy as Record<string, unknown>) }
      : {};
  delete existingMap[key];

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        page_copy: existingMap,
      },
    })
    .eq("id", staff.orgId);

  revalidatePath(def.route);
  revalidatePath("/backstage/pages");
}
