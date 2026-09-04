import { cn } from "@/lib/utils";

/** Shared input chrome for every form on the site (InquiryForm today,
 *  future forms tomorrow) — one place to change border/focus treatment. */
export const fieldClassName =
  "w-full rounded-xl border border-line-strong bg-black/40 px-4 py-3 text-sm text-ink placeholder-ink-faint outline-none transition focus:border-primary/60";

export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("text-xs uppercase tracking-wider text-ink-faint", className)}>{children}</span>;
}
