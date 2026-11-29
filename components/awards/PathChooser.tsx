import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The awards funnel's first fork, on the homepage hero:
 *   left  · Submit a Category  (suggest a category for the show)
 *   right · Nominate            (yourself or someone else, treated the same)
 *   below · Submit to Perform   (separate performer flow)
 *
 * Until the nomination backend ships (Phase 2.M), production cards point to
 * the "notify me" signup on the hero (#notify). In local dev, or on a preview
 * with NEXT_PUBLIC_FUNNEL_PREVIEW=1, they open the /wf wireframe flow so the
 * whole funnel can be clicked through. Production never links into /wf.
 */
const preview =
  process.env.NEXT_PUBLIC_FUNNEL_PREVIEW === "1" || process.env.NODE_ENV === "development";

const PATHS = [
  {
    key: "suggest",
    eyebrow: "01 · Categories",
    title: "Submit a Category",
    body: "Think the show is missing an award? Propose a category for the 4th Annual and tell us who it would honor.",
    cta: preview ? "Suggest a category" : "Get notified when it opens",
    href: preview ? "/wf/awards/suggest" : "#notify",
    soon: !preview,
  },
  {
    key: "nominate",
    eyebrow: "02 · Nominations",
    title: "Nominate",
    body: "Yourself, your band, your venue, or someone you admire. Every nomination is reviewed the same way.",
    cta: preview ? "Start a nomination" : "Get notified when it opens",
    href: preview ? "/wf/awards/nominate" : "#notify",
    soon: !preview,
  },
] as const;

const PERFORM = {
  eyebrow: "03 · On stage",
  title: "Submit to Perform",
  body: "Want to play the ceremony? Performers apply through a separate flow: your act, links and availability.",
  cta: "Apply to perform",
  href: preview ? "/wf/get-involved/perform" : "/get-involved/performers",
};

const card =
  "group relative flex flex-col rounded-card border border-[#fb923c]/25 bg-black/60 p-5 text-left backdrop-blur transition-colors hover:border-[#fb923c]/70 hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fb923c] sm:p-6";

export default function PathChooser({ className }: { className?: string }) {
  return (
    <nav aria-label="Take part in the Awards" className={cn("w-full", className)}>
      <div className="grid gap-4 sm:grid-cols-2">
        {PATHS.map((p) => (
          <Link key={p.key} href={p.href} className={card}>
            <span className="flex items-center justify-between gap-3 font-mono text-eyebrow uppercase text-[#fb923c]">
              {p.eyebrow}
              {p.soon && (
                <span className="rounded-pill border border-white/15 px-2 py-0.5 text-[10px] tracking-wider text-ink-muted">
                  Opens soon
                </span>
              )}
            </span>
            <span className="mt-3 font-heading text-title font-semibold text-ink">{p.title}</span>
            <span className="mt-2 flex-1 text-body text-ink-muted">{p.body}</span>
            <span className="mt-5 font-mono text-xs uppercase tracking-wider text-ink transition-colors group-hover:text-[#fb923c]">
              {p.cta} →
            </span>
          </Link>
        ))}

        <Link
          href={PERFORM.href}
          className={cn(card, "sm:col-span-2 sm:flex-row sm:items-center sm:gap-6")}
        >
          <span className="flex-1">
            <span className="block font-mono text-eyebrow uppercase text-[#fb923c]">{PERFORM.eyebrow}</span>
            <span className="mt-2 block font-heading text-title font-semibold text-ink">{PERFORM.title}</span>
            <span className="mt-1 block text-body text-ink-muted">{PERFORM.body}</span>
          </span>
          <span className="mt-4 shrink-0 font-mono text-xs uppercase tracking-wider text-ink transition-colors group-hover:text-[#fb923c] sm:mt-0">
            {PERFORM.cta} →
          </span>
        </Link>
      </div>
    </nav>
  );
}
