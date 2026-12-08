import Image from "next/image";
import Link from "next/link";
import PathChooser from "@/components/awards/PathChooser";
import SubscribeForm from "@/components/forms/SubscribeForm";
import LuminousType from "@/components/ui/luminous-type";
import { awardsBody, awardsSeason } from "@/config/content";
import { org } from "@/config/organization";
import { getCategorySubmissionsEnabled } from "@/lib/actions/categories";
import { getPageCopy } from "@/lib/actions/page-copy";

/**
 * Homepage hero for awards season — a stage, not a slideshow.
 *
 * A single violet spotlight beam falls on the title; the title catches one
 * glint and rests. Everything else simply rises into place. No WebGL, no
 * loops (RCC "ceremony over spectacle"); under reduced motion it all renders
 * in its final state. All copy comes from `awardsSeason` in config/content.ts,
 * so confirming the date/venue is a one-line edit there.
 */
export default async function AwardsHero() {
  const { edition, title, when, venue, city } = awardsSeason;
  const place = venue ? `${venue} · ${city}` : `${city} · Venue announced soon`;
  const [categorySubmissionsEnabled, pageCopy] = await Promise.all([
    getCategorySubmissionsEnabled(),
    getPageCopy("home"),
  ]);

  return (
    <section className="relative isolate overflow-hidden px-4 pb-16 pt-12 sm:px-6 sm:pt-20 md:pb-28">
      {/* The beam: a soft cone of violet light from above the title. */}
      <div
        aria-hidden="true"
        className="ds-beam pointer-events-none absolute left-1/2 top-0 -z-10 h-[78%] w-[min(900px,140vw)] bg-[radial-gradient(ellipse_at_top,rgba(168,85,247,0.30)_0%,rgba(147,51,234,0.10)_38%,transparent_70%)] [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)]"
      />
      {/* Stage floor glow + vignette so text stays at AA contrast. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[radial-gradient(ellipse_at_bottom,rgba(147,51,234,0.12),transparent_65%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-black/70" />

      <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
        <Image
          src={org.logos.primary}
          alt={org.name}
          width={220}
          height={120}
          priority
          className="ds-rise h-14 w-auto object-contain sm:h-16"
          style={{ animationDelay: "0ms" }}
        />

        <p
          className="ds-rise mt-6 font-mono text-eyebrow uppercase text-ink-muted"
          style={{ animationDelay: "150ms" }}
        >
          {pageCopy.eyebrow}
        </p>

        <p
          className="ds-rise mt-6 font-heading text-headline font-semibold text-[#a855f7]"
          style={{ animationDelay: "300ms" }}
        >
          The {edition}
        </p>

        <div className="ds-rise mt-2 w-full" style={{ animationDelay: "420ms" }}>
          <LuminousType
            as="h1"
            text={pageCopy.title}
            className="font-impact uppercase"
            fontSize="clamp(2.75rem, 10vw, 6.5rem)"
            fontWeight={400}
            letterSpacing="0.01em"
            lineHeight={0.94}
            align="center"
            maxWidth=""
            color="#ffffff"
            tint="#d50ae7"
            baseOpacity={0.28}
            radius={2.6}
            softness={0.65}
            trail={0.72}
            follow={0.55}
            idle="sweep-rtl"
            driftSpeed={1}
            clickToReveal
            interactive
          />
        </div>

        <div
          className="ds-rise mt-7 flex flex-col items-center gap-2 sm:flex-row sm:gap-4"
          style={{ animationDelay: "650ms" }}
        >
          <span className="font-heading text-title font-semibold text-ink">{when}</span>
          <span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-[#a855f7] sm:block" />
          <span className="text-body text-ink-muted">{place}</span>
        </div>

        <p
          className="ds-rise mt-8 max-w-2xl text-body-lg text-ink-muted"
          style={{ animationDelay: "800ms" }}
        >
          {pageCopy.description || awardsBody}
        </p>

        <div className="ds-rise mt-10 w-full max-w-3xl" style={{ animationDelay: "950ms" }}>
          <PathChooser categorySubmissionsEnabled={categorySubmissionsEnabled} />
        </div>

        <div
          id="notify"
          className="ds-rise mt-6 w-full max-w-xl scroll-mt-24 rounded-card border border-[#a855f7]/30 bg-black/60 p-5 text-left backdrop-blur sm:p-6"
          style={{ animationDelay: "1100ms" }}
        >
          <p className="flex items-center gap-2 font-mono text-eyebrow uppercase text-[#a855f7]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#a855f7]" />
            Voting &amp; Show Alerts
          </p>
          <p className="mt-2 text-body text-ink">
            Get an email the moment Voting opens for the {edition} {title} — and be first to hear
            when the award show date, venue, and tickets are announced.
          </p>
          <SubscribeForm
            className="mt-4"
            buttonLabel="Notify me"
            successMessage="You’re on the list! We’ll email you the moment voting opens and the show is announced."
          />
        </div>

        <nav
          aria-label="More from Denver Spotlight"
          className="ds-rise mt-10 flex flex-wrap justify-center gap-x-5 gap-y-1 font-mono text-xs uppercase tracking-wider text-ink-faint sm:mt-12 sm:gap-x-6"
          style={{ animationDelay: "1250ms" }}
        >
          <Link href="/events/awards" className="inline-block py-1.5 transition-colors hover:text-[#a855f7]">
            About the Awards →
          </Link>
          <Link href="/get-involved/sponsors" className="inline-block py-1.5 transition-colors hover:text-[#a855f7]">
            Sponsor the Awards →
          </Link>
          <Link href="/connects" className="inline-block py-1.5 transition-colors hover:text-[#a855f7]">
            Spotlight Connects 2026 →
          </Link>
          <Link href="/get-involved" className="inline-block py-1.5 transition-colors hover:text-[#a855f7]">
            Get Involved →
          </Link>
        </nav>
      </div>
    </section>
  );
}
