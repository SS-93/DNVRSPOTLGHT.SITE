import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import SilkWaves from "@/components/ui/silk-waves";

export const metadata: Metadata = {
  title: "Hall of Fame · Denver Spotlight Awards",
  description:
    "The Denver Spotlight Hall of Fame archive is currently under construction and launching soon.",
};

/**
 * Preserves the public "Under Construction" view while the Hall of Fame
 * inductee archive is being finalized in Backstage. The full interactive
 * experience (Bend Gallery intro + 3D Globe / Passage / Grid modes) is
 * staged at /awards/hall-of-fame/preview (HallOfFameExperience.tsx).
 */
export default function HallOfFamePage() {
  return (
    <div className="flex min-h-screen flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-24 md:px-10">
        {/* Ambient cosmic background */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <SilkWaves opacity={0.35} speed={0.55} scale={3} />
        </div>
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#a855f7]/15 blur-[140px]"
          aria-hidden="true"
        />

        <section className="relative mx-auto w-full max-w-2xl px-4 py-12 text-center sm:px-10 sm:py-16">
          {/* Infinity-edge ambient glass plane (no harsh box borders) */}
          <div
            className="pointer-events-none absolute -inset-8 -z-10 bg-black/50 backdrop-blur-xl [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_80%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_80%)]"
            aria-hidden="true"
          />

          {/* Top hairline light leak */}
          <div
            className="mx-auto mb-10 h-px w-full max-w-md bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
            aria-hidden="true"
          />

          {/* Under Construction badge */}
          <div className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-white/10 via-[#a855f7]/25 to-white/10 px-4 py-1.5 backdrop-blur-xl">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D50AE7] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D50AE7]" />
            </span>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-[#d8b4fe]">
              Under Construction · Launching Soon
            </span>
          </div>

          <p className="mt-8 font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
            Denver Spotlight Awards · Archival Pantheon
          </p>

          <h1 className="mt-3 bg-gradient-to-r from-white via-[#a855f7] to-white bg-clip-text text-4xl font-light tracking-tight text-transparent sm:text-5xl md:text-6xl">
            Hall of Fame
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base font-light leading-relaxed text-zinc-400 sm:text-lg">
            We are curating and finalizing the permanent Hall of Fame archive celebrating
            Denver&apos;s defining artists, creators, venues, and cultural leaders. Check back soon
            as we unveil the full collection of honorees.
          </p>

          {/* Hairline divider */}
          <div
            className="mx-auto my-10 h-px w-full max-w-sm bg-gradient-to-r from-transparent via-white/20 to-transparent"
            aria-hidden="true"
          />

          {/* Primary & secondary CTAs */}
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/events/awards"
              className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/40 to-white/15 px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_28px_rgba(213,10,231,0.45)] sm:w-auto"
            >
              <span
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                aria-hidden="true"
              />
              <Sparkles className="relative z-10 h-3.5 w-3.5 text-[#d8b4fe]" aria-hidden="true" />
              <span className="relative z-10">Explore the Awards</span>
              <ArrowRight
                className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/awards/nominate"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#d8b4fe] backdrop-blur-xl transition-all duration-300 hover:bg-[#9333ea]/25 hover:text-white sm:w-auto"
            >
              <span>Submit a Nomination</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
