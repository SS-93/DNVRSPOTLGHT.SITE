import { cn } from "@/lib/utils";

/** Small tracked label used above headlines and section titles — the
 *  editorial-nightlife system's structural signature (Baloo 2, wide tracking,
 *  no glow). Optionally prefixed with a numbered index ("01"). */
export default function Eyebrow({
  children,
  index,
  className,
}: {
  children: React.ReactNode;
  index?: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "font-mono text-eyebrow uppercase tracking-[0.3em] font-medium text-ink-faint",
        className
      )}
    >
      {index ? <span className="text-primary">{index} / </span> : null}
      {children}
    </p>
  );
}
