import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Eyebrow from "@/components/ui/Eyebrow";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import InquiryForm from "@/components/forms/InquiryForm";
import FormSection from "@/components/ui/FormSection";
import { artistFund } from "@/config/content";

export const metadata: Metadata = {
  title: "Artist Fund",
  description: artistFund.body,
};

export default function ArtistFundPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader eyebrow="Support Local Artists" title="The Artist Fund" />
          <p className="text-body-lg text-ink-muted">{artistFund.body}</p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <Card>
              <h3 className="font-heading text-title text-ink">Donate</h3>
              <p className="mt-2 text-body text-ink-muted">
                Online giving is launching soon. Leave your info below and we&rsquo;ll follow up when
                it&rsquo;s live.
              </p>
              <Button href="#apply" variant="ghost" size="sm" className="mt-4">
                Notify Me
              </Button>
            </Card>
            <Card>
              <h3 className="font-heading text-title text-ink">Apply for Funds</h3>
              <p className="mt-2 text-body text-ink-muted">
                A local creative with a project or opportunity in mind? Tell us about it.
              </p>
              <Button href="#apply" size="sm" className="mt-4">
                Apply Now
              </Button>
            </Card>
          </div>
        </Section>

        <FormSection id="apply" eyebrow="Get Started">
          <InquiryForm defaultInterest="artist-fund" sourcePage="/artist-fund" />
        </FormSection>

        <Section size="narrow" className="pt-0">
          <Eyebrow className="mb-4 justify-center">Fund Policies</Eyebrow>
          <Card>
            <p className="text-body text-ink-muted">{artistFund.policy}</p>
          </Card>
        </Section>
      </main>
      <Footer />
    </>
  );
}
