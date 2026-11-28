import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Facade from "@/components/home/Facade";
import SeasonBill from "@/components/home/SeasonBill";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import InquiryForm from "@/components/forms/InquiryForm";
import {
  spotlightConnectsBody,
  spotlightConnectsAudience,
  spotlightConnectsExpect,
} from "@/config/content";

export const metadata: Metadata = {
  title: "Spotlight Connects",
  description: spotlightConnectsBody,
};

/**
 * The full Spotlight Connects experience (AGENTS.awards L1): the former
 * homepage hero (Facade) and season bill, followed by the series body,
 * audience, what-to-expect and the RSVP form.
 *
 * The bill's "next show" is derived from the clock (lib/season.ts), so this
 * page revalidates hourly, same as the old homepage did.
 *
 * The standalone "Upcoming Dates" list that used to sit here is gone: the
 * SeasonBill renders the same `spotlightConnectsDates`, with played dates
 * struck through and the next show linking to #rsvp.
 */
export const revalidate = 3600;

/** Where the hero's Awards door points. Flip to "/" when the Awards home
 *  replaces the root page (L1). */
const AWARDS_DOOR_HREF = "/events/awards";

export default function SpotlightConnectsPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Facade connectsHref="#about-connects" awardsHref={AWARDS_DOOR_HREF} />

        <Section id="about-connects" size="narrow" className="scroll-mt-24">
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

        <SeasonBill />

        <Section id="rsvp" size="narrow" className="scroll-mt-24 pt-0">
          <PageHeader title="RSVP" description="Free to attend — RSVP is encouraged, not required." />
          <InquiryForm defaultInterest="contact" sourcePage="/events/spotlight-connects" />
        </Section>
      </main>
      <Footer />
    </>
  );
}
