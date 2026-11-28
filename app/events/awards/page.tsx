import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { org } from "@/config/organization";
import { awardsBody } from "@/config/content";

export const metadata: Metadata = {
  title: "Denver Spotlight Awards",
  description: awardsBody,
};

export default function AwardsPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader eyebrow="Annual Awards Show" title="Denver Spotlight Awards" />
          <p className="text-body-lg text-ink-muted">{awardsBody}</p>

          {!org.buckets.concierto && (
            <Card className="mt-8">
              <p className="text-body text-ink-muted">
                Nominations and community voting launch in a future season — check back, or{" "}
                <a href="#stay-informed" className="text-primary hover:underline">
                  get involved
                </a>{" "}
                to be first to know.
              </p>
            </Card>
          )}

          <div id="stay-informed" className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button href="/get-involved/performers">Perform at the Awards</Button>
            <Button href="/get-involved/sponsors" variant="ghost">
              Sponsor the Awards
            </Button>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
