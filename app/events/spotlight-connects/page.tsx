import type { Metadata } from "next";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Eyebrow from "@/components/ui/Eyebrow";
import Button from "@/components/ui/Button";
import InquiryForm from "@/components/forms/InquiryForm";
import {
  spotlightConnectsBody,
  spotlightConnectsAudience,
  spotlightConnectsExpect,
  spotlightConnectsDates,
} from "@/config/content";

export const metadata: Metadata = {
  title: "Spotlight Connects",
  description: spotlightConnectsBody,
};

export default function SpotlightConnectsPage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader eyebrow="Summer Series" title="Spotlight Connects" />
          <p className="text-body-lg text-ink-muted">{spotlightConnectsBody}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {spotlightConnectsAudience.map((who) => (
              <span
                key={who}
                className="rounded-pill border border-line bg-card px-3 py-1 text-xs text-ink-muted"
              >
                {who}
              </span>
            ))}
          </div>

          <ul className="mt-8 grid gap-2 sm:grid-cols-2">
            {spotlightConnectsExpect.map((item) => (
              <li key={item} className="flex items-center gap-2 text-body text-ink-muted">
                <span className="text-primary">—</span>
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex justify-center">
            <Button href="#rsvp">Spotlight Connects RSVP</Button>
          </div>
        </Section>

        <Section size="narrow" className="pt-0">
          <Eyebrow className="mb-4 justify-center">Upcoming Dates</Eyebrow>
          <div className="divide-y divide-line border-y border-line">
            {spotlightConnectsDates.map((d) => (
              <div
                key={d.date}
                className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-heading text-title text-primary">{d.date}</span>
                  <span className="text-body text-ink">{d.venue}</span>
                </div>
                <span className="text-caption text-ink-faint">{d.time}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section id="rsvp" size="narrow" className="pt-0">
          <PageHeader title="RSVP" description="Free to attend — RSVP is encouraged, not required." />
          <InquiryForm defaultInterest="contact" sourcePage="/events/spotlight-connects" />
        </Section>
      </main>
      <Footer />
    </>
  );
}
