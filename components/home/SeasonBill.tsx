import Link from "next/link";
import { seasonLabel } from "@/config/content";
import { getSeasonState } from "@/lib/season";
import Section from "@/components/ui/Section";
import SubscribeForm from "@/components/forms/SubscribeForm";
import { cn } from "@/lib/utils";

/**
 * The season, set as a bill of shows.
 *
 * Played dates stay on the page struck through rather than being filtered out —
 * a tour poster with dates crossed off reads as a real season with history, and
 * it makes the one remaining night look as scarce as it actually is.
 */
export default function SeasonBill() {
  const { rows, betweenSeasons } = getSeasonState();

  return (
    <Section>
      <h2 className="font-heading text-headline text-ink">{seasonLabel}</h2>

      <div className="mt-8 border-t border-line">
        {rows.map((row) => {
          const content = (
            <div
              className={cn(
                "flex flex-col gap-1 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6",
                row.played && "opacity-40",
              )}
            >
              <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-8">
                <span
                  className={cn(
                    "font-impact text-display-sm uppercase leading-none [font-variant-numeric:tabular-nums]",
                    row.played ? "text-ink line-through" : "text-ink",
                  )}
                >
                  {row.numeric}
                </span>
                <span
                  className={cn(
                    "font-impact text-display-sm uppercase leading-none",
                    row.played && "line-through",
                  )}
                >
                  {row.venue}
                </span>
              </div>

              <span className="text-caption text-ink-faint sm:text-right">
                {row.played ? "played" : `${row.time} · Free`}
              </span>
            </div>
          );

          // Only the next show is actionable. Past rows are a record, not a
          // target, so they get no link and no hover affordance.
          return row.isNext ? (
            <Link
              key={row.startsAt}
              href="/events/spotlight-connects#rsvp"
              className="group relative block border-b border-line px-4 -mx-4 transition-all duration-300 overflow-hidden"
            >
              {/* Frosted glass backdrop with infinity edge fade */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent backdrop-blur-md opacity-0 transition-opacity duration-300 group-hover:opacity-100 [mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_80%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_80%,transparent_100%)]"
                aria-hidden="true"
              />

              {/* Atmospheric lilac glow that dissolves into infinity on both edges */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#d8b4fe]/25 to-transparent opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
                aria-hidden="true"
              />

              {/* Infinity-fade top hairline border on hover */}
              <div
                className="pointer-events-none absolute top-0 -inset-x-8 h-px bg-gradient-to-r from-transparent via-[#d8b4fe]/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                aria-hidden="true"
              />

              {/* Infinity-fade bottom hairline border on hover */}
              <div
                className="pointer-events-none absolute bottom-0 -inset-x-8 h-px bg-gradient-to-r from-transparent via-[#d8b4fe]/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                aria-hidden="true"
              />

              <div className="relative z-10 transition-colors duration-300 group-hover:text-white">
                {content}
              </div>
            </Link>
          ) : (
            <div key={row.startsAt} className="border-b border-line px-4 -mx-4">
              {content}
            </div>
          );
        })}
      </div>

      <div className="mt-12 max-w-xl">
        <p className="font-heading text-title font-semibold bg-gradient-to-r from-white via-[#fb923c] to-white bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(249,115,22,0.35)]">
          {betweenSeasons
            ? "Next season announced soon."
            : "More announcements to come."}
        </p>
        <p className="mt-2 text-body text-ink-muted">
          Stay up to date with news from Denver Spotlight.
        </p>
        <SubscribeForm className="mt-5" />
      </div>
    </Section>
  );
}
