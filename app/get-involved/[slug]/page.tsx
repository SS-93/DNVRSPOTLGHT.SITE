import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import InquiryForm from "@/components/forms/InquiryForm";
import PerformerInterestForm from "@/components/forms/PerformerInterestForm";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import FormSection from "@/components/ui/FormSection";
import SilkWaves from "@/components/ui/silk-waves";
import { involvementTracks } from "@/config/content";

export function generateStaticParams() {
  return involvementTracks.map((t) => ({ slug: t.slug }));
}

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

  return (
    <>
      <SiteMenu />
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={3} />
        </div>
        <Section size="narrow">
          <PageHeader eyebrow="Get Involved" title={track.title} />
          <p className="text-body-lg text-ink-muted">{track.body}</p>
        </Section>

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
