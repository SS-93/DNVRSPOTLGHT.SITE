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
import SponsorsShowcaseClient from "@/components/sponsors/SponsorsShowcaseClient";
import { involvementTracks } from "@/config/content";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import {
  DEFAULT_SPONSORS_CMS,
  normalizeSponsorsCms,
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

  const hasDeckLink = Boolean(track.slug === "sponsors" && sponsorsCms.deckUrl);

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

          {hasDeckLink && sponsorsCms.deckUrl ? (
            <div className="mt-6">
              <a
                id="sponsor-deck-cta"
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

        {/* Live Sponsors Showcase with CustomCursor hover media preview (driven by Backstage Sponsors CRM) */}
        {track.slug === "sponsors" ? (
          <Section size="lg" className="pt-0">
            <SponsorsShowcaseClient
              sponsors={sponsorsCms.sponsors}
              hasDeckLink={hasDeckLink}
            />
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
