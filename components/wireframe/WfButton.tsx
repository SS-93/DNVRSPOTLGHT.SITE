import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Wireframe button. With `href` it's a real link (so flows are clickable);
 * without, a plain button. Primary = filled white (the "one filled action per
 * screen" rule from globals.css), secondary = outline, ghost = underlined text.
 */
export default function WfButton({
  children,
  href,
  variant = "primary",
  size = "md",
  disabled = false,
  className,
  type = "button",
}: {
  children: React.ReactNode;
  href?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const cls = cn(
    "inline-flex items-center justify-center gap-2 rounded-pill font-mono font-semibold uppercase tracking-wider transition-colors",
    size === "sm" ? "px-3 py-1.5 text-[11px]" : "px-5 py-2.5 text-xs",
    variant === "primary" && "bg-zinc-100 text-zinc-950 hover:bg-white",
    variant === "secondary" && "border border-zinc-500 text-zinc-100 hover:border-zinc-200",
    variant === "danger" && "border border-dashed border-zinc-300 text-zinc-100 hover:bg-zinc-800",
    variant === "ghost" && "px-0 text-zinc-300 underline underline-offset-4 hover:text-white",
    disabled && "pointer-events-none opacity-40",
    className,
  );
  if (href && !disabled) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} disabled={disabled} className={cls}>
      {children}
    </button>
  );
}
