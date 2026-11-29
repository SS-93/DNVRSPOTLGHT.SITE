import Link from "next/link";
import Card from "@/components/ui/Card";
import { cn } from "@/lib/utils";

/** The "title + body, links somewhere" card used across every grid on the
 *  site (What We Do, Events index, Get Involved hub). One place to change
 *  the hover/title treatment instead of four copies of the same JSX. */
export default function LinkCard({
  href,
  title,
  body,
  index,
  cta,
  className,
}: {
  href: string;
  title: string;
  body: string;
  /** Numbered eyebrow, e.g. "01" — used by the numbered editorial rows. */
  index?: string;
  /** Trailing affordance text, e.g. "Learn more →". */
  cta?: string;
  className?: string;
}) {
  return (
    <Link href={href} className="group">
      <Card interactive className={cn("h-full", className)}>
        {index && <span className="font-heading text-eyebrow text-primary">{index}</span>}
        <h3 className={cn("font-heading text-title text-ink group-hover:text-primary", index && "mt-3")}>
          {title}
        </h3>
        <p className="mt-2 text-body text-ink-muted">{body}</p>
        {cta && (
          <span className="mt-4 inline-block text-xs font-semibold uppercase tracking-wider text-primary">
            {cta}
          </span>
        )}
      </Card>
    </Link>
  );
}
