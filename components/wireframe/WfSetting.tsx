import { cn } from "@/lib/utils";

/**
 * Marks a value that comes from Backstage SETTINGS, not copy (AGENTS.awards
 * L8): season dates, voting rules, category counts. Dotted underline + a
 * `⚙ B4: <key>` tag so reviewers can see it's configurable, never hardcoded.
 *
 * Different from <WfSlot> (B7 content_slots, editorial copy): settings live in
 * `seasons` / `seasons.rules jsonb` / `award_categories` and are edited in
 * Backstage → Season & rules (B4). Grep `WfSetting k=` for the inventory.
 */
export default function WfSetting({
  k,
  children,
  className,
}: {
  /** Settings path, e.g. `rules.maxCategoriesPerNomination`, `phases.voting`, `categories.count`. */
  k: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      data-setting={k}
      className={cn("border-b border-dotted border-zinc-400", className)}
      title={`Set in Backstage → Season & rules (B4): ${k}`}
    >
      {children}
      <sup className="ml-1 align-super leading-none">
        <span className="whitespace-nowrap rounded-sm border border-zinc-600 px-1 py-px font-mono text-[9px] font-medium normal-case not-italic tracking-normal text-zinc-400">
          ⚙ B4: {k}
        </span>
      </sup>
    </span>
  );
}
