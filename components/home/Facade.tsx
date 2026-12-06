import Link from "next/link";
import { org } from "@/config/organization";
import { getSeasonState } from "@/lib/season";
import BladeSign from "@/components/home/BladeSign";
import BackgroundVideo from "@/components/home/BackgroundVideo";
import NextShowCard from "@/components/home/NextShowCard";
import ThreeDLetterSwap from "@/components/react-bits/3d-letter-swap";

/**
 * The hero, built as a venue facade: a blade sign on the left that never
 * changes, a lit window on the right showing what's on, and a glass board
 * floating in the dark between them with the next show.
 *
 * The org is the constant; the programming rotates. That's the whole point of
 * the layout — Denver Spotlight is an organization that runs two event series,
 * not an awards site, so both programs sit side by side as equal doors below.
 *
 * The doors' targets are props so the same facade can live on the Connects
 * page itself (L1): there the Connects door scrolls to the page body and the
 * Awards door points back out to the Awards experience.
 */
export default function Facade({
  connectsHref = "/events/spotlight-connects",
  awardsHref = "/events/awards",
}: {
  connectsHref?: string;
  awardsHref?: string;
} = {}) {
  const { next, betweenSeasons } = getSeasonState();

  return (
    <section className="relative min-h-[85dvh] overflow-hidden">
      {/* The window. Full bleed on mobile — the 9:16 source is native phone
          aspect, so small screens are its best presentation, not a fallback.
          On desktop it inhabits the right column and stops short of the bottom
          to leave the two program doors their own air. Its left edge dissolves
          rather than cutting, so the glass board reads as floating in the same
          darkness the video fades into. */}
      {org.media.heroVideo && (
        <BackgroundVideo
          src={org.media.heroVideo}
          poster={org.media.heroPoster}
          className={[
            "absolute inset-0",
            "lg:inset-auto lg:right-0 lg:top-0 lg:h-[calc(100%-9rem)] lg:w-[58%]",
            "lg:[mask-image:linear-gradient(to_right,transparent_0%,black_22%)]",
            "lg:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_22%)]",
          ].join(" ")}
        />
      )}

      {/* Legibility scrim. This, not the blur, is what keeps text at AA. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/35 to-black/90" />

      <div className="relative z-10 grid min-h-[85dvh] grid-cols-1 gap-8 px-6 py-10 lg:grid-cols-[auto_20rem_1fr] lg:gap-12 lg:px-12">
        <div className="hidden lg:flex items-center justify-center">
          <BladeSign />
        </div>

        {/* The board. Vertical on desktop, pinned to the bottom on mobile. */}
        <div className="flex items-end lg:items-center">
          <NextShowCard
            date={next?.date ?? ""}
            venue={next?.venue ?? ""}
            time={next?.time ?? ""}
            image={next?.image}
            betweenSeasons={betweenSeasons || !next}
          />
        </div>

        {/* The two programs, as doors. Primary-tinted glass for the series
            that's currently running, plain glass for the annual show — same
            weight of information, different urgency. */}
        <div className="flex flex-col justify-end gap-3 sm:flex-row sm:items-end lg:gap-4">
          <Link
            href={connectsHref}
            className="group relative inline-flex items-center justify-center py-3.5 px-4 sm:flex-1 text-center outline-none select-none"
          >
            <ThreeDLetterSwap
              loop={true}
              loopInterval={2200}
              holdDuration={1000}
              initialDelay={500}
              staggerInterval={0.025}
              staggerOrigin="first"
              flipDirection="top"
              frontFaceClassName="font-impact uppercase tracking-wider text-[11px] sm:text-xs md:text-sm bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent"
              backFaceClassName="font-impact uppercase tracking-wider text-[11px] sm:text-xs md:text-sm bg-gradient-to-r from-white via-purple-300 to-[#d50ae7] bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(213, 10, 231,0.6)]"
              className="relative z-10 flex items-center justify-center text-center"
            >
              LEARN MORE ABOUT SPOTLIGHT CONNECTS
            </ThreeDLetterSwap>
          </Link>

          <Link
            href={awardsHref}
            className="group relative inline-flex items-center justify-center py-3.5 px-6 sm:flex-1 text-center outline-none select-none"
          >
            {/* Extended infinity glass beam — whisper-light transparency, dissolves effortlessly into infinity */}
            <div
              className="pointer-events-none absolute inset-y-0 -inset-x-12 bg-white/[0.035] backdrop-blur-[6px] [mask-image:linear-gradient(to_right,transparent_0%,black_35%,black_65%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_35%,black_65%,transparent_100%)] transition-opacity duration-500 group-hover:opacity-90 opacity-60"
              aria-hidden="true"
            />

            {/* Subtle horizontal hairline light streak that tapers off into infinity */}
            <div
              className="pointer-events-none absolute top-0 -inset-x-16 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent [mask-image:linear-gradient(to_right,transparent,black_40%,black_60%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_40%,black_60%,transparent)]"
              aria-hidden="true"
            />

            {/* Deep ethereal copper horizon atmospheric glow */}
            <div
              className="pointer-events-none absolute inset-y-[-8px] -inset-x-20 bg-gradient-to-r from-transparent via-[#9333ea]/18 to-transparent blur-2xl opacity-40 transition-opacity duration-500 group-hover:opacity-80"
              aria-hidden="true"
            />

            <ThreeDLetterSwap
              loop={true}
              loopInterval={2200}
              holdDuration={1000}
              initialDelay={1400}
              staggerInterval={0.025}
              staggerOrigin="first"
              flipDirection="top"
              frontFaceClassName="font-impact uppercase tracking-wider text-[11px] sm:text-xs md:text-sm bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent"
              backFaceClassName="font-impact uppercase tracking-wider text-[11px] sm:text-xs md:text-sm bg-gradient-to-r from-white via-[#a855f7] to-[#9333ea] bg-clip-text text-transparent drop-shadow-[0_0_14px_rgba(168, 85, 247,0.9)] drop-shadow-[0_0_24px_rgba(147, 51, 234,0.6)]"
              className="relative z-10 flex items-center justify-center text-center"
            >
              LEARN MORE ABOUT SPOTLIGHT AWARDS
            </ThreeDLetterSwap>
          </Link>
        </div>
      </div>
    </section>
  );
}
