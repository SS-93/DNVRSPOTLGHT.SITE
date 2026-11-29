import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { org } from "@/config/organization";
import { aboutBody } from "@/config/content";

export const metadata: Metadata = {
  title: "About",
  description: aboutBody,
};

export default function AboutPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader eyebrow={org.tagline} title={`About ${org.name}`} />
          <p className="text-body-lg text-ink-muted">{aboutBody}</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button href="/events">Explore Events</Button>
            <Button href="/get-involved" variant="ghost">
              Get Involved
            </Button>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
