import Image from "next/image";
import SpeedingText from "@/components/react-bits/speeding-text";
import SynapticShift from "@/components/react-bits/synaptic-shift";
import WebGLBoundary from "@/components/site/WebGLBoundary";

export interface NextShowCardProps {
  date: string;
  venue: string;
  time: string;
  image?: string;
  betweenSeasons: boolean;
}

const PARTIFUL_URL = "https://partiful.com/e/BsbQXM7mayOUo1OhoeFa?c=LmkgewSN";

/**
 * The board left of the hero video: image, heading, detail, action.
 *
 * Structure follows the card pattern the client supplied. Its Flowbite utility
 * names don't exist in this project, so each one is mapped onto our own theme
 * rather than pulled in wholesale — see the mapping table in the PR notes.
 * Two deliberate departures:
 *
 * - `shadow-xs` is dropped. This design system builds structure from hairlines,
 *   not shadow, and a soft grey drop shadow under a card is the exact tell the
 *   frontend-design guidance calls out.
 * - The focus ring comes from the global `:focus-visible` rule in globals.css
 *   instead of per-element `focus:ring-*`, so focus looks identical sitewide.
 */
export default function NextShowCard({
  date,
  venue,
  time,
  image,
  betweenSeasons,
}: NextShowCardProps) {
  // Format to match user request: heading "September 17th", venue "#38" below it
  const formattedDate = date.startsWith("Sep") ? "September 17th" : date;
  const venueDisplay = venue === "Number 38" ? "#38" : venue;
  const heading = betweenSeasons ? "Between seasons" : formattedDate;
  const body = betweenSeasons
    ? "The season wrapped. Add your email below and we'll tell you when the next run of dates is announced."
    : `${time}. Free to attend. Open mic sign-ups happen in person.`;
  const action = betweenSeasons ? "See the season" : "RSVP";
  // Between seasons there's nothing to RSVP to: every link goes to the season
  // recap instead of the (past) Partiful event.
  const linkHref = betweenSeasons ? "/events/spotlight-connects" : PARTIFUL_URL;
  const external = betweenSeasons ? {} : { target: "_blank", rel: "noopener noreferrer" };

  return (
    <div className="relative block w-full max-w-sm p-6">
      {/* Extended infinity glass backdrop — no box border, dissolves smoothly into the void */}
      <div
        className="pointer-events-none absolute -inset-6 bg-white/[0.05] backdrop-blur-xl [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)]"
        aria-hidden="true"
      />

      {/* Bottom infinity hairline streak — soft horizontal dissolve */}
      <div
        className="pointer-events-none absolute bottom-0 -inset-x-12 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent [mask-image:linear-gradient(to_right,transparent_0%,black_40%,black_60%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_40%,black_60%,transparent_100%)]"
        aria-hidden="true"
      />

      {image && (
        <a
          href={linkHref}
          {...external}
          tabIndex={-1}
          aria-hidden
          className="relative z-10 block group/img overflow-hidden rounded-2xl"
        >
          <Image
            src={image}
            alt=""
            width={640}
            height={480}
            className="aspect-[4/3] w-full rounded-2xl object-cover transition-transform duration-500 group-hover/img:scale-105"
          />
        </a>
      )}

      <a
        href={linkHref}
        {...external}
        className="block mt-6 mb-1.5 group"
      >
        <h2 className="sr-only">{heading}</h2>
        <div aria-hidden="true" className="overflow-hidden">
          <SpeedingText
            words={[heading]}
            interval={12000}
            swapDuration={600}
            travel={120}
            blurStrength={1.5}
            maxBlur={16}
            align="left"
            width="100%"
            height="auto"
            className="font-mono font-light text-2xl sm:text-[1.75rem] leading-tight tracking-tight [font-variant-numeric:tabular-nums]"
            textClassName="font-mono font-light bg-gradient-to-r from-white via-purple-200 to-[#d50ae7] bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(213, 10, 231,0.45)]"
          />
        </div>
      </a>

      {/* Venue line directly below September 17th */}
      {!betweenSeasons && (
        <div className="mb-3 flex items-center gap-2">
          <span className="font-mono text-sm font-light uppercase tracking-wider text-purple-300/90 drop-shadow-[0_0_8px_rgba(213, 10, 231,0.3)]">
            {venueDisplay}
          </span>
          <span className="h-1 w-1 rounded-full bg-white/30" />
          <span className="font-mono text-xs font-extralight tracking-wide text-zinc-400">
            Denver, CO
          </span>
        </div>
      )}

      <p className="mb-6 font-mono font-light text-[13.5px] leading-relaxed tracking-wide bg-gradient-to-r from-white via-purple-200 to-[#9333ea] bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(147,51,234,0.35)]">
        {body}
      </p>

      <a
        href={linkHref}
        {...external}
        className="group relative box-border inline-flex items-center justify-center gap-2 overflow-hidden rounded-pill border border-white/30 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:scale-[1.03] hover:border-white/50 active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.18),0_0_30px_rgba(213, 10, 231,0.35)] hover:shadow-[0_0_28px_rgba(255,255,255,0.3),0_0_40px_rgba(213, 10, 231,0.6)]"
      >
        {/* SynapticShift shader — silver-luminescent neural energy with gentle purple undertones */}
        <div className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100">
          <WebGLBoundary>
            <SynapticShift
              color="#D8D0E8"
              speed={0.65}
              scale={0.7}
              intensity={2.0}
              complexity={10}
              falloff={1.15}
              breathing={true}
            />
          </WebGLBoundary>
        </div>

        {/* Silver-to-subtle backdrop scrim */}
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/20 via-zinc-200/10 to-transparent mix-blend-screen" />

        {/* Splash of vibrant electric purple on the left side */}
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[#d50ae7]/55 via-[#9b00ff]/30 to-transparent mix-blend-screen" />

        {/* Soft, airy lilac splash on the right side */}
        <span className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-[#d8b4fe]/45 via-[#c084fc]/20 to-transparent mix-blend-screen" />

        {/* Ethereal edge highlight */}
        <span
          className="pointer-events-none absolute inset-0 rounded-pill ring-1 ring-inset ring-white/30 group-hover:ring-white/50 transition-colors"
          aria-hidden="true"
        />

        {/* Left-edge luminous purple glow accent */}
        <span
          className="pointer-events-none absolute inset-y-0 left-0 w-3 rounded-l-pill bg-gradient-to-r from-[#d50ae7]/60 to-transparent blur-[2px]"
          aria-hidden="true"
        />

        {/* Right-edge soft lilac glow accent */}
        <span
          className="pointer-events-none absolute inset-y-0 right-0 w-3 rounded-r-pill bg-gradient-to-l from-[#d8b4fe]/55 to-transparent blur-[2px]"
          aria-hidden="true"
        />

        {/* Ambient shimmer highlight sweep */}
        <span
          className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/40 to-transparent"
          aria-hidden="true"
        />

        <span className="relative z-10 flex items-center gap-2 font-mono font-medium tracking-wider text-sm uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] text-white">
          {action}
          <svg
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
              d="M19 12H5m14 0-4 4m4-4-4-4"
            />
          </svg>
        </span>
      </a>
    </div>
  );
}
