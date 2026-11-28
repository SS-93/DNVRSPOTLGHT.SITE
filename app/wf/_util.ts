/** Read a single string from a Next searchParams value. */
export function one(v: string | string[] | undefined, fallback = ""): string {
  return (Array.isArray(v) ? v[0] : v) ?? fallback;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
