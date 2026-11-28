import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import InquiryForm from "@/components/forms/InquiryForm";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import LinkCard from "@/components/ui/LinkCard";
import FormSection from "@/components/ui/FormSection";
import { involvementTracks } from "@/config/content";

export const metadata: Metadata = {
  title: "Get Involved",
  description: "Sponsor, vend, volunteer, shoot, or perform with Denver Spotlight.",
};

export default function GetInvolvedPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader
            eyebrow="Community Opportunities"
            title="Get Involved"
            description="Sponsor, vend, volunteer, shoot, or perform — your stage is waiting."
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
