import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink, Sparkles, Users } from "lucide-react";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import { org } from "@/config/organization";
import { getAboutCmsData } from "@/lib/actions/about-cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Meet the Team · ${org.name}`,
  description: `Meet the creators, organizers, and community leaders behind ${org.name}.`,
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function formatInstagramUrl(raw?: string): { href: string; label: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return { href: trimmed, label: "Instagram" };
  }
  const handle = trimmed.replace(/^@+/, "").replace(/[^a-zA-Z0-9._]/g, "");
  if (!handle) return null;
  return { href: `https://instagram.com/${handle}`, label: `@${handle}` };
}

function formatLinkedinUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?linkedin\.com\//i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

export default async function TeamPage() {
  const { teamMembers } = await getAboutCmsData();

  return (
    <div className="flex min-h-screen flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />

      <main className="relative flex-1 overflow-hidden">
        {/* Ambient cosmic backdrop glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[500px] w-[780px] -translate-x-1/2 rounded-full bg-[#a855f7]/14 blur-[150px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-10 right-0 -z-10 h-[380px] w-[380px] rounded-full bg-[#9333ea]/12 blur-[140px]"
          aria-hidden="true"
        />

        {/* Breadcrumb + Header */}
        <section className="px-6 pb-12 pt-16 md:px-10 md:pt-24">
          <div className="mx-auto max-w-6xl">
            <nav aria-label="Breadcrumb" className="mb-8">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-zinc-400 transition hover:text-[#d8b4fe]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to About</span>
              </Link>
            </nav>

            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-white/10 via-[#a855f7]/25 to-white/10 px-4 py-1.5 backdrop-blur-xl">
                <Sparkles className="h-3.5 w-3.5 text-[#d8b4fe]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-[#d8b4fe]">
                  About · {org.name}
                </span>
              </div>

              <h1 className="mt-5 bg-gradient-to-r from-white via-[#a855f7] to-white bg-clip-text text-4xl font-light tracking-tight text-transparent sm:text-5xl md:text-6xl">
                Meet the Team
              </h1>

              <p className="mt-5 text-base font-light leading-relaxed text-zinc-400 sm:text-lg">
                The founders, curators, producers, and cultural stewards illuminating Denver&apos;s
                creative community year-round.
              </p>
            </div>

            <div
              className="mt-12 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
              aria-hidden="true"
            />
          </div>
        </section>

        {/* Team Grid or Clean Empty State */}
        <section className="px-6 pb-20 md:px-10">
          <div className="mx-auto max-w-6xl">
            {teamMembers.length === 0 ? (
              <div className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.05] via-black/60 to-transparent px-8 py-16 text-center backdrop-blur-xl">
                <div
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
                  aria-hidden="true"
                />
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#9333ea]/30 to-[#D50AE7]/20 text-[#d8b4fe]">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-6 text-2xl font-light tracking-tight text-white">
                  Team Roster Coming Soon
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm font-light leading-relaxed text-zinc-400">
                  We&apos;re putting the finishing touches on our team profiles and portraits. Check
                  back soon—or step into the Spotlight by getting involved with our community crew.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/get-involved"
                    className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/40 to-white/15 px-7 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_24px_rgba(213,10,231,0.4)]"
                  >
                    <span>Get Involved</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-6 py-3 font-mono text-xs uppercase tracking-[0.18em] text-[#d8b4fe] transition hover:bg-[#9333ea]/25 hover:text-white"
                  >
                    <span>About {org.name}</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {teamMembers.map((member) => {
                  const ig = formatInstagramUrl(member.instagram);
                  const li = formatLinkedinUrl(member.linkedin);

                  return (
                    <article
                      key={member.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.05] via-black/50 to-transparent p-6 backdrop-blur-xl transition-all duration-300 hover:from-[#a855f7]/[0.14]"
                    >
                      <div
                        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/55 to-transparent opacity-70 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />

                      {/* Portrait or Stylized Purple Monogram */}
                      <div className="relative aspect-[4/4] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#9333ea]/30 via-[#0d0616] to-[#D50AE7]/20">
                        {member.photoUrl ? (
                          <img
                            src={member.photoUrl}
                            alt={member.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="relative flex h-full w-full items-center justify-center">
                            <div
                              className="h-28 w-28 rounded-full bg-[#a855f7]/20 blur-2xl"
                              aria-hidden="true"
                            />
                            <span className="absolute bg-gradient-to-br from-white via-[#d8b4fe] to-[#a855f7] bg-clip-text font-mono text-4xl font-light tracking-widest text-transparent">
                              {initialsOf(member.name)}
                            </span>
                          </div>
                        )}
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 to-transparent"
                          aria-hidden="true"
                        />
                      </div>

                      {/* Identity & Bio */}
                      <div className="mt-5 flex flex-1 flex-col">
                        <span className="inline-flex w-fit items-center rounded-full bg-[#9333ea]/20 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#d8b4fe]">
                          {member.role}
                        </span>

                        <h2 className="mt-3 text-2xl font-light tracking-tight text-white">
                          {member.name}
                        </h2>

                        {member.bio && (
                          <p className="mt-3 flex-1 text-sm font-light leading-relaxed text-zinc-400 whitespace-pre-line">
                            {member.bio}
                          </p>
                        )}

                        {(ig || li) && (
                          <div className="mt-5 pt-4">
                            <div
                              className="mb-4 h-px w-full bg-gradient-to-r from-white/15 via-[#a855f7]/30 to-transparent"
                              aria-hidden="true"
                            />
                            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#d8b4fe]">
                              {ig && (
                                <a
                                  href={ig.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 transition hover:text-white"
                                >
                                  <span>{ig.label}</span>
                                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                                </a>
                              )}
                              {li && (
                                <a
                                  href={li}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 transition hover:text-white"
                                >
                                  <span>LinkedIn</span>
                                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Join / Get Involved CTA */}
            <div className="mt-20 text-center">
              <div
                className="mx-auto mb-12 h-px w-full max-w-lg bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
                aria-hidden="true"
              />
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                Build With Us
              </p>
              <h2 className="mt-2 text-2xl font-light tracking-tight text-white sm:text-3xl">
                Want to Collaborate, Volunteer, or Join the Media Crew?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm font-light leading-relaxed text-zinc-400">
                From event production and photography to sponsorships and live performances, there
                is a place for you inside the {org.name} community.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/get-involved"
                  className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/40 to-white/15 px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_28px_rgba(213,10,231,0.45)] sm:w-auto"
                >
                  <span
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">Get Involved</span>
                  <ArrowRight className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#d8b4fe] backdrop-blur-xl transition-all duration-300 hover:bg-[#9333ea]/25 hover:text-white sm:w-auto"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to About</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
