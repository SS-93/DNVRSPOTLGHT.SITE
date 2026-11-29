import { cn } from "@/lib/utils";

/** Vertical rhythm primitive. Every page section wraps its content in this
 *  instead of ad-hoc `py-16`/`max-w-*` — one knob controls the whole site's
 *  spacing scale (see --spacing-section in globals.css). */
export default function Section({
  children,
  className,
  containerClassName,
  size = "default",
  as: As = "section",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  size?: "default" | "lg" | "narrow";
  as?: "section" | "div";
  id?: string;
}) {
  return (
    <As
      id={id}
      className={cn(
        "px-6 md:px-10",
        size === "lg" ? "py-section-lg" : "py-section",
        className
      )}
    >
      <div
        className={cn(
          "mx-auto",
          size === "narrow" ? "max-w-2xl" : "max-w-6xl",
          containerClassName
        )}
      >
        {children}
      </div>
    </As>
  );
}
