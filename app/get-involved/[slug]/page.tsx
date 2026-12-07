import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import InquiryForm from "@/components/forms/InquiryForm";
import PerformerInterestForm from "@/components/forms/PerformerInterestForm";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import FormSection from "@/components/ui/FormSection";
import SilkWaves from "@/components/ui/silk-waves";
import { involvementTracks } from "@/config/content";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import {
  DEFAULT_SPONSORS_CMS,
  normalizeSponsorsCms,
  SPONSOR_TIER_LABELS,
  SPONSOR_TIER_ORDER,
} from "@/lib/sponsors-config";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

function getTrack(slug: string) {
  return involvementTracks.find((t) => t.slug === slug);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const track = getTrack(slug);
  if (!track) return {};
  return { title: track.title, description: track.body };
}

export default async function InvolvementTrackPage({ params }: Params) {
  const { slug } = await params;
  const track = getTrack(slug);
  if (!track) notFound();

  let sponsorsCms = DEFAULT_SPONSORS_CMS;
  if (track.slug === "sponsors") {
    const admin = getSupabaseAdmin();
    if (admin) {
      const { data: orgData } = await admin
        .from("organizations")
        .select("config_overrides")
        .limit(1)
        .maybeSingle();
      const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
      sponsorsCms = normalizeSponsorsCms(overrides.sponsors_cms);
    }
  }

  const activeSponsors = sponsorsCms.sponsors.filter((s) => s.active);
  const groupedSponsors = SPONSOR_TIER_ORDER.map((tier) => ({
    tier,
    label: SPONSOR_TIER_LABELS[tier],
    items: activeSponsors.filter((s) => s.tier === tier),
  })).filter((g) => g.items.length > 0);

  return (
    <>
      <SiteMenu />
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={3} />
        </div>
        <Section size="narrow">
          <PageHeader
            eyebrow="Get Involved"
            title={track.slug === "sponsors" && sponsorsCms.headline ? sponsorsCms.headline : track.title}
          />
          <p className="text-body-lg text-ink-muted">
            {track.slug === "sponsors" && sponsorsCms.intro ? sponsorsCms.intro : track.body}
          </p>

          {track.slug === "sponsors" && sponsorsCms.deckUrl ? (
            <div className="mt-6">
              <a
                href={sponsorsCms.deckUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#D50AE7]/60 bg-[#9333ea]/25 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#D50AE7]/40"
              >
                View Sponsorship Deck
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : null}
        </Section>

        {/* Live Sponsors Showcase (editable in Backstage -> Sponsors with logo & banner uploads) */}
        {track.slug === "sponsors" && groupedSponsors.length > 0 ? (
          <Section size="lg" className="pt-0">
            <div className="space-y-10">
              {groupedSponsors.map((group) => (
                <div key={group.tier} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#d8b4fe]">
                      {group.label}s
                    </h2>
                    <div className="h-px flex-1 bg-gradient-to-r from-[#a855f7]/40 via-white/10 to-transparent" />
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((sp) => {
                      const cardInner = (
                        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-950/85 backdrop-blur-xl transition hover:border-[#D50AE7]/60 hover:shadow-[0_0_24px_rgba(213,10,231,0.18)]">
                          {sp.bannerUrl ? (
                            <div className="aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-black">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sp.bannerUrl}
                                alt={sp.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : null}
                          <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                            <div className="flex items-center gap-3">
                              {sp.logoUrl ? (
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black p-2">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={sp.logoUrl}
                                    alt={`${sp.name} logo`}
                                    className="h-full w-full object-contain"
                                  />
                                </div>
                              ) : null}
                              <div>
                                <h3 className="font-heading text-lg font-bold text-white">
                                  {sp.name}
                                </h3>
                                <span className="font-mono text-[10px] uppercase tracking-wider text-[#a855f7]">
                                  {group.label}
                                </span>
                              </div>
                            </div>
                            {sp.description ? (
                              <p className="text-xs leading-relaxed text-neutral-400">
                                {sp.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      );

                      return sp.websiteUrl ? (
                        <a
                          key={sp.id}
                          href={sp.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block"
                        >
                          {cardInner}
                        </a>
                      ) : (
                        <div key={sp.id}>{cardInner}</div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        ) : null}

        <FormSection eyebrow={track.cta}>
          {track.slug === "performers" ? (
            <PerformerInterestForm sourcePage="/get-involved/performers" />
          ) : (
            <InquiryForm defaultInterest={track.form} sourcePage={`/get-involved/${track.slug}`} />
          )}
        </FormSection>
      </main>
      <Footer />
    </>
  );
}
