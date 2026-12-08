import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import LinkCard from "@/components/ui/LinkCard";
import { pillars } from "@/config/content";
import { getPageCopy } from "@/lib/actions/page-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events",
  description: "Denver Spotlight Awards and Spotlight Connects — see what's coming up.",
};

const eventPillars = pillars.filter((p) => p.href.startsWith("/events/"));

export default async function EventsPage() {
  const pageCopy = await getPageCopy("events");
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader
            eyebrow={pageCopy.eyebrow}
            title={pageCopy.title}
            description={pageCopy.description}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {eventPillars.map((p) => (
              <LinkCard key={p.href} {...p} cta="Learn more →" />
            ))}
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
