import Link from "next/link";
import { pillars } from "@/config/content";
import Section from "@/components/ui/Section";
import Eyebrow from "@/components/ui/Eyebrow";
import LinkCard from "@/components/ui/LinkCard";

const QUICK_LINKS = [
  { label: "About", href: "/about" },
  { label: "Artist Fund", href: "/artist-fund" },
  { label: "Contact", href: "/contact" },
];

/** "What We Do" — the three pillars from the client brief, as numbered
 *  editorial rows (no icons/emoji — structure comes from the index + hairline
 *  rule, per the design system). */
export default function OpportunitiesGrid() {
  return (
    <Section>
      <Eyebrow className="mb-8">What We Do</Eyebrow>

      <div className="grid gap-4 md:grid-cols-3">
        {pillars.map((p, i) => (
          <LinkCard key={p.href} {...p} index={String(i + 1).padStart(2, "0")} />
        ))}
      </div>

      <nav className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-6">
        {QUICK_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-xs uppercase tracking-wider text-ink-faint transition-colors hover:text-primary"
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </Section>
  );
}
