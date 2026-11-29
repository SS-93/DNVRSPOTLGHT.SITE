import { cn } from "@/lib/utils";

/** The one card surface used across the site — hairline border, card
 *  background, hover lift. Deliberately no glow/shadow-of-primary; structure
 *  comes from the border, not light. */
export default function Card({
  children,
  className,
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-card border border-line bg-card p-6 md:p-8",
        interactive && "transition hover:-translate-y-1 hover:border-primary/60",
        className
      )}
    >
      {children}
    </div>
  );
}
