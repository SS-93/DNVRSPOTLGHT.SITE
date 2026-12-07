import type { Metadata } from "next";
import Link from "next/link";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import SuggestForm from "./SuggestForm";
import SilkWaves from "@/components/ui/silk-waves";
import { getCategorySubmissionsEnabled } from "@/lib/actions/categories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Submit a Category · Denver Spotlight Awards 2027",
  description: "Propose a new category for the 4th Annual Denver Spotlight Awards.",
};

export default async function SuggestPage() {
  const submissionsEnabled = await getCategorySubmissionsEnabled();

  return (
    <>
      <SiteMenu />
      <main className="relative min-h-[100dvh] overflow-hidden bg-black px-4 py-10 text-white sm:px-6 sm:py-16 lg:px-16">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.8} scale={2.5} distortion={1.1} />
        </div>
        <div className="mx-auto max-w-2xl">
          <div className="mb-10 text-center">
            <span className="font-mono text-xs uppercase tracking-widest text-[#a855f7]">
              4th Annual Denver Spotlight Awards
            </span>
            <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Submit a Category
            </h1>
            <p className="mt-4 text-base text-zinc-400">
              {submissionsEnabled
                ? "Think our awards are missing an important discipline or community distinction? Propose a category and tell us why Denver needs it."
                : "Community category proposals are currently paused while our committee finalizes the official awards ballot."}
            </p>
          </div>

          {submissionsEnabled ? (
            <SuggestForm />
          ) : (
            <div className="relative overflow-hidden rounded-card border border-[#a855f7]/25 bg-black/75 p-8 text-center backdrop-blur-xl sm:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/70 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-[#9333ea]/20 blur-3xl"
              />

              <div className="relative z-10 mx-auto max-w-md space-y-5">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#a855f7]/35 bg-[#9333ea]/15 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#d8b4fe]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#a855f7]" />
                  Submissions Paused
                </span>

                <h2 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Category Submissions Temporarily Closed
                </h2>

                <p className="text-sm leading-relaxed text-zinc-400">
                  We are not accepting new category proposals right now. You can still submit nominations across our
                  official award categories or explore the full 4th Annual Awards lineup.
                </p>

                <div className="h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

                <div className="flex flex-col justify-center gap-3 pt-1 sm:flex-row">
                  <Link
                    href="/awards/nominate"
                    className="inline-flex items-center justify-center rounded-button border border-[#a855f7] bg-[#a855f7] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(168,85,247,0.35)] transition hover:bg-[#d8b4fe]"
                  >
                    Nominate Now →
                  </Link>
                  <Link
                    href="/events/awards"
                    className="inline-flex items-center justify-center rounded-button border border-white/15 bg-white/5 px-6 py-3 font-mono text-xs font-medium uppercase tracking-wider text-white backdrop-blur-md transition hover:border-[#a855f7]/60 hover:bg-white/10"
                  >
                    Explore Official Awards
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
