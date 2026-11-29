import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "solid" | "ghost" | "glass" | "glass-ghost";
type Size = "md" | "sm";

const base =
  "inline-flex items-center justify-center rounded-pill font-ui text-sm font-semibold uppercase tracking-wide transition disabled:opacity-60 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  solid: "bg-primary text-ink hover:brightness-110",
  ghost: "border border-line-strong text-ink hover:border-ink hover:bg-white/5",
  // Same glass family as the season card (border-white/15 + bg-white/8 +
  // backdrop-blur-xl) — "glass" carries a primary tint for the urgent CTA,
  // "glass-ghost" is the plain frosted version for the lower-urgency one.
  glass: "border border-primary/40 bg-primary/20 text-ink backdrop-blur-xl hover:bg-primary/30",
  "glass-ghost": "border border-white/15 bg-white/8 text-ink backdrop-blur-xl hover:bg-white/14",
};

const sizes: Record<Size, string> = {
  md: "px-8 py-3",
  sm: "px-5 py-2 text-xs",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
}

type ButtonAsLink = CommonProps & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className">;
type ButtonAsButton = CommonProps & { href?: undefined } & Omit<ComponentProps<"button">, "className">;

/** Single source of truth for every call-to-action on the site. Renders a
 *  `<Link>` when `href` is given, a real `<button>` otherwise (forms). */
export default function Button({ variant = "solid", size = "md", className, ...props }: ButtonAsLink | ButtonAsButton) {
  const cls = cn(base, variants[variant], sizes[size], className);
  if ("href" in props && props.href) {
    const { href, ...rest } = props;
    return <Link href={href} className={cls} {...rest} />;
  }
  const rest = props as ButtonAsButton;
  return <button className={cls} {...rest} />;
}
