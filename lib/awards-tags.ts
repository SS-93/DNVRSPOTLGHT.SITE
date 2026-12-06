/**
 * Canonical Award Category Group Tags (DEV.2026-12-06 Task 4).
 * Shared across Backstage category management, /events/awards, and /awards/nominate.
 */
export const AWARD_GROUP_TAGS = [
  "MEDIA, JOURNALISM, & CONTENT",
  "WRITING & SCREEN PERFORMANCE",
  "CREATIVE & VISUAL MEDIA",
  "BEAUTY, FASHION & MODELING",
  "DANCE",
  "EVENTS",
  "COMMUNITY & ORGANIZATIONS",
  "MUSIC INDUSTRY & BUSINESS",
  "MUSIC ARTISTS & CREATORS",
] as const;

export type AwardGroupTag = (typeof AWARD_GROUP_TAGS)[number];

export interface GroupedCategories<T extends { group_tag?: string | null }> {
  tag: string;
  items: T[];
}

/**
 * Cleans and deduplicates (case-insensitively) a custom tag list read from
 * season rules JSONB, falling back to the canonical `AWARD_GROUP_TAGS` when
 * missing or empty.
 */
export function normalizeAwardGroupTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...AWARD_GROUP_TAGS];
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }

  return cleaned.length > 0 ? cleaned : [...AWARD_GROUP_TAGS];
}

/**
 * Groups categories by custom tag order (defaulting to canonical `AWARD_GROUP_TAGS`
 * when `orderedTags` is omitted or empty). Any unrecognized non-empty tags appear
 * after the ordered list, and untagged items appear last under "ADDITIONAL CATEGORIES"
 * (only if any exist).
 */
export function groupCategoriesByTag<T extends { group_tag?: string | null }>(
  categories: T[],
  orderedTags?: readonly string[],
): GroupedCategories<T>[] {
  const customOrder = orderedTags
    ? orderedTags.map((t) => t.trim()).filter((t) => t.length > 0)
    : [];
  const tagOrder = customOrder.length > 0 ? customOrder : AWARD_GROUP_TAGS;

  const buckets = new Map<string, T[]>();
  const untagged: T[] = [];

  for (const tag of tagOrder) {
    if (!buckets.has(tag)) {
      buckets.set(tag, []);
    }
  }

  for (const cat of categories) {
    const tag = cat.group_tag?.trim();
    if (tag && buckets.has(tag)) {
      buckets.get(tag)!.push(cat);
    } else if (tag) {
      const existing = buckets.get(tag) ?? [];
      existing.push(cat);
      buckets.set(tag, existing);
    } else {
      untagged.push(cat);
    }
  }

  const result: GroupedCategories<T>[] = [];
  for (const [tag, items] of buckets.entries()) {
    if (items.length > 0) {
      result.push({ tag, items });
    }
  }
  if (untagged.length > 0) {
    result.push({ tag: "ADDITIONAL CATEGORIES", items: untagged });
  }
  return result;
}
