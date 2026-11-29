import { cn } from "@/lib/utils";

/** Greeked text lines — for copy whose wording isn't decided yet. */
export default function WfText({
  lines = 3,
  className,
  size = "md",
}: {
  lines?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const h = size === "sm" ? "h-2" : size === "lg" ? "h-4" : "h-2.5";
  const widths = ["w-full", "w-11/12", "w-10/12", "w-full", "w-9/12"];
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span
          key={i}
          className={cn(
            "block rounded-full bg-zinc-800",
            h,
            i === lines - 1 && lines > 1 ? "w-7/12" : widths[i % widths.length],
          )}
        />
      ))}
    </div>
  );
}
