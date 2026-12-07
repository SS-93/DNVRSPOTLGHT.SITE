import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HelpCircle, Sparkles, Users } from "lucide-react";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import FaqAccordion from "@/components/ui/FaqAccordion";
import { org } from "@/config/organization";
import { aboutBody } from "@/config/content";
import { getAboutCmsData } from "@/lib/actions/about-cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description: aboutBody,
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export default async function AboutPage() {
  const { about, teamMembers, faqItems } = await getAboutCmsData();
  const previewTeam = teamMembers.slice(0, 4);
  const hasStory = Boolean(about.story.trim());
  const hasMission = Boolean(about.mission.trim());

  return (
    <div className="flex min-h-[100dvh] flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />

      <main className="relative flex-1 overflow-hidden">
        {/* Ambient cosmic backdrop glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[#a855f7]/12 blur-[150px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-[40%] -z-10 h-[420px] w-[420px] rounded-full bg-[#D50AE7]/10 blur-[150px]"
          aria-hidden="true"
        />

        {/* ── Hero Section ── */}
        <section className="px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-20 md:px-10 md:pt-28">
          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-white/10 via-[#a855f7]/25 to-white/10 px-4 py-1.5 backdrop-blur-xl">
              <Sparkles className="h-3.5 w-3.5 text-[#d8b4fe]" aria-hidden="true" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-[#d8b4fe]">
                {about.eyebrow || org.tagline}
              </span>
            </div>

            <h1 className="mt-6 bg-gradient-to-r from-white via-[#a855f7] to-white bg-clip-text text-4xl font-light tracking-tight text-transparent sm:text-5xl md:text-6xl">
              {about.title}
            </h1>

            <p className="mx-auto mt-7 max-w-3xl text-lg font-light leading-relaxed text-zinc-300 sm:text-xl whitespace-pre-line">
              {about.lead}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/events"
                className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/40 to-white/15 px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_28px_rgba(213,10,231,0.45)] sm:w-auto"
              >
                <span
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  aria-hidden="true"
                />
                <span className="relative z-10">Explore Events</span>
                <ArrowRight
                  className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/get-involved"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#d8b4fe] backdrop-blur-xl transition-all duration-300 hover:bg-[#9333ea]/25 hover:text-white sm:w-auto"
              >
                <span>Get Involved</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>

        {/* ── Story & Mission Editorial Cards ── */}
        {(hasStory || hasMission) && (
          <section className="px-4 py-10 sm:px-6 sm:py-12 md:px-10">
            <div className="mx-auto max-w-5xl">
              <div
                className="mb-10 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent sm:mb-12"
                aria-hidden="true"
              />

              <div className={`grid gap-6 sm:gap-8 ${hasStory && hasMission ? "md:grid-cols-2" : "max-w-3xl mx-auto"}`}>
                {hasStory && (
                  <article className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.05] via-black/40 to-transparent p-6 backdrop-blur-xl sm:p-8">
                    <div
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/60 to-transparent"
                      aria-hidden="true"
                    />
                    <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                      Our Story
                    </p>
                    <h2 className="mt-2 text-2xl font-light tracking-tight text-white">
                      Built for Denver&apos;s Creative Pulse
                    </h2>
                    <p className="mt-4 text-sm font-light leading-relaxed text-zinc-400 sm:text-base whitespace-pre-line">
                      {about.story}
                    </p>
                  </article>
                )}

                {hasMission && (
                  <article className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#9333ea]/[0.12] via-black/40 to-transparent p-6 backdrop-blur-xl sm:p-8">
                    <div
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D50AE7]/60 to-transparent"
                      aria-hidden="true"
                    />
                    <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                      Our Mission
                    </p>
                    <h2 className="mt-2 text-2xl font-light tracking-tight text-white">
                      Recognition, Culture &amp; Connection
                    </h2>
                    <p className="mt-4 text-sm font-light leading-relaxed text-zinc-400 sm:text-base whitespace-pre-line">
                      {about.mission}
                    </p>
                  </article>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ── Meet the Team Preview Strip ── */}
        <section className="px-6 py-16 md:px-10">
          <div className="mx-auto max-w-6xl">
            <div
              className="mb-14 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
              aria-hidden="true"
            />

            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                  <Users className="h-3.5 w-3.5 text-[#a855f7]" aria-hidden="true" />
                  The People Behind the Spotlight
                </p>
                <h2 className="mt-2 bg-gradient-to-r from-white via-[#d8b4fe] to-white bg-clip-text text-3xl font-light tracking-tight text-transparent sm:text-4xl">
                  Meet the Team
                </h2>
              </div>

              <Link
                href="/about/team"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/35 to-white/15 px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_24px_rgba(168,85,247,0.4)]"
              >
                <span
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  aria-hidden="true"
                />
                <span className="relative z-10">
                  {teamMembers.length > 4
                    ? `View All ${teamMembers.length} Team Members`
                    : "Meet the Full Team"}
                </span>
                <ArrowRight
                  className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {previewTeam.length > 0 ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {previewTeam.map((member) => (
                  <Link
                    key={member.id}
                    href="/about/team"
                    className="group relative flex flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.05] via-black/50 to-transparent p-5 backdrop-blur-xl transition-all duration-300 hover:from-[#a855f7]/15"
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/45 to-transparent opacity-70 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#9333ea]/30 via-[#0e0717] to-[#D50AE7]/20">
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="bg-gradient-to-br from-white via-[#d8b4fe] to-[#a855f7] bg-clip-text font-mono text-3xl font-light tracking-widest text-transparent">
                            {initialsOf(member.name)}
                          </span>
                        </div>
                      )}
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="mt-4 flex flex-1 flex-col">
                      <h3 className="text-lg font-normal tracking-tight text-white">
                        {member.name}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#d8b4fe]">
                        {member.role}
                      </p>
                      {member.bio && (
                        <p className="mt-3 line-clamp-3 text-xs font-light leading-relaxed text-zinc-400">
                          {member.bio}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="relative mt-10 overflow-hidden rounded-2xl bg-gradient-to-r from-white/[0.04] via-[#9333ea]/12 to-white/[0.04] p-8 backdrop-blur-xl sm:p-10">
                <div
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
                  aria-hidden="true"
                />
                <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                  <div className="max-w-2xl space-y-2">
                    <h3 className="text-xl font-light text-white">
                      Driven by Denver Creators, Organizers &amp; Cultural Builders
                    </h3>
                    <p className="text-sm font-light leading-relaxed text-zinc-400">
                      {org.name} is powered by local producers, curators, photographers, and community
                      volunteers who bring every show and awards season to life.
                    </p>
                  </div>
                  <Link
                    href="/about/team"
                    className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/[0.08] px-5 py-2.5 font-mono text-xs uppercase tracking-[0.18em] text-[#d8b4fe] transition hover:bg-[#9333ea]/30 hover:text-white"
                  >
                    <span>Explore Team Page</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Frequently Asked Questions Section ── */}
        {about.showFaq && faqItems.length > 0 && (
          <section className="px-6 py-16 md:px-10">
            <div className="mx-auto max-w-4xl">
              <div
                className="mb-14 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
                aria-hidden="true"
              />

              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end mb-8">
                <div>
                  <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                    <HelpCircle className="h-3.5 w-3.5 text-[#a855f7]" aria-hidden="true" />
                    Answers &amp; Details
                  </p>
                  <h2 className="mt-2 bg-gradient-to-r from-white via-[#a855f7] to-white bg-clip-text text-3xl font-light tracking-tight text-transparent sm:text-4xl">
                    Frequently Asked Questions
                  </h2>
                </div>

                <Link
                  href="/faq"
                  className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.2em] text-[#d8b4fe] transition hover:text-white"
                >
                  <span>Dedicated FAQ Page</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="relative rounded-2xl bg-black/40 p-6 backdrop-blur-xl sm:p-8">
                <div
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
                  aria-hidden="true"
                />
                <FaqAccordion
                  items={faqItems.map((item) => ({ q: item.question, a: item.answer }))}
                />
              </div>
            </div>
          </section>
        )}

        {/* ── Bottom Closing CTA Band ── */}
        <section className="px-6 pb-24 pt-8 md:px-10">
          <div className="mx-auto max-w-4xl text-center">
            <div
              className="mx-auto mb-12 h-px w-full max-w-lg bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
              aria-hidden="true"
            />
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-zinc-400">
              Join the Movement
            </p>
            <h2 className="mt-3 text-2xl font-light tracking-tight text-white sm:text-3xl">
              Step into the Spotlight with Denver&apos;s Creative Community
            </h2>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/events"
                className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/40 to-white/15 px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_28px_rgba(213,10,231,0.45)] sm:w-auto"
              >
                <span className="relative z-10">Explore Events</span>
                <ArrowRight className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                href="/get-involved"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#d8b4fe] backdrop-blur-xl transition-all duration-300 hover:bg-[#9333ea]/25 hover:text-white sm:w-auto"
              >
                <span>Get Involved</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
