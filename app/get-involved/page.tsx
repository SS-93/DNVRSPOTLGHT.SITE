import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import InquiryForm from "@/components/forms/InquiryForm";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import LinkCard from "@/components/ui/LinkCard";
import FormSection from "@/components/ui/FormSection";
import SilkWaves from "@/components/ui/silk-waves";
import { involvementTracks } from "@/config/content";
import { getPageCopy } from "@/lib/actions/page-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Get Involved",
  description: "Sponsor, vend, volunteer, shoot, or perform with Denver Spotlight.",
};

export default async function GetInvolvedPage() {
  const pageCopy = await getPageCopy("get_involved");
  return (
    <>
      <SiteMenu />
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.44} speed={0.7} scale={3} />
        </div>
        <Section size="narrow">
          <PageHeader
            eyebrow={pageCopy.eyebrow}
            title={pageCopy.title}
            description={pageCopy.description}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            {involvementTracks.map((t) => (
              <LinkCard key={t.slug} href={`/get-involved/${t.slug}`} title={t.title} body={t.body} />
            ))}
            <LinkCard
              href="/artist-fund"
              title="Artist Fund"
              body="Support or apply for support from Denver's creative community fund."
            />
          </div>
        </Section>

        <FormSection eyebrow="Something Else?">
          <InquiryForm sourcePage="/get-involved" />
        </FormSection>
      </main>
      <Footer />
    </>
  );
}
