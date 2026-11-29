import { cn } from "@/lib/utils";

export type WfSlotType = "text" | "richtext" | "image" | "video";

/**
 * Marks text or media the team must be able to edit from Backstage (B7).
 * Dashed outline + a tag reading `CMS: page.section.key · type`.
 *
 * Every `k` used across /wf is the content_slots inventory handed to the
 * Backend (grep `WfSlot k=`). Keys are `page.section.key`, lowercase,
 * dot-separated, stable — they become primary keys in `content_slots`.
 */
export default function WfSlot({
  k,
  type = "text",
  children,
  className,
  inline = false,
}: {
  k: string;
  type?: WfSlotType;
  children?: React.ReactNode;
  className?: string;
  inline?: boolean;
}) {
  const tag = (
    <span className="whitespace-nowrap rounded-sm bg-zinc-800 px-1.5 py-px font-mono text-[9px] font-medium normal-case not-italic tracking-normal text-zinc-300">
      CMS: {k} · {type}
    </span>
  );

  if (inline) {
    return (
      <span
        data-cms-slot={k}
        data-cms-type={type}
        className={cn("border-b border-dashed border-zinc-500", className)}
      >
        {children}
        <sup className="ml-1 align-super leading-none">{tag}</sup>
      </span>
    );
  }

  return (
    <div
      data-cms-slot={k}
      data-cms-type={type}
      className={cn("rounded-md border border-dashed border-zinc-600 p-2", className)}
    >
      <span className="mb-1.5 block leading-none">{tag}</span>
      {children}
    </div>
  );
}
