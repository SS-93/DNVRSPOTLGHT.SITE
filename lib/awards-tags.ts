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
 * Groups categories by canonical tag order. Categories without a recognized
 * tag are placed at the end under "ADDITIONAL CATEGORIES" (only if any exist).
 */
export function groupCategoriesByTag<T extends { group_tag?: string | null }>(
  categories: T[],
): GroupedCategories<T>[] {
  const buckets = new Map<string, T[]>();
  const untagged: T[] = [];

  for (const tag of AWARD_GROUP_TAGS) {
    buckets.set(tag, []);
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
