import { cn } from "@/lib/utils";

/**
 * Generic grayscale placeholder block with a mono label in the corner.
 * Use for any region whose final design is TBD (cards, carousels, maps…).
 */
export default function WfBox({
  label,
  children,
  className,
  dashed = false,
  as: As = "div",
}: {
  label?: string;
  children?: React.ReactNode;
  className?: string;
  dashed?: boolean;
  as?: "div" | "section" | "article" | "aside" | "li";
}) {
  return (
    <As
      className={cn(
        "relative rounded-card border bg-zinc-950 p-4 sm:p-5",
        dashed ? "border-dashed border-zinc-600" : "border-zinc-700",
        className,
      )}
    >
      {label && (
        <span className="mb-3 block font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500">
          {label}
        </span>
      )}
      {children}
    </As>
  );
}
