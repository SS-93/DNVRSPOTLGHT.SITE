import { cn } from "@/lib/utils";

/** Small tracked label used above headlines and section titles — the
 *  editorial-nightlife system's structural signature (Cinzel, wide tracking,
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
        "font-heading text-eyebrow uppercase tracking-[0.3em] text-ink-faint",
        className
      )}
    >
      {index ? <span className="text-primary">{index} / </span> : null}
      {children}
    </p>
  );
}
