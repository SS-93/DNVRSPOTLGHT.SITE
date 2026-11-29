import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Eyebrow from "@/components/ui/Eyebrow";
import Button from "@/components/ui/Button";
import {
  spotlightConnectsBody,
  spotlightConnectsAudience,
  spotlightConnectsExpect,
  spotlightConnectsDates,
  seasonLabel,
} from "@/config/content";

export const metadata: Metadata = {
  title: "Spotlight Connects",
  description: spotlightConnectsBody,
};

/**
 * The 2026 summer series, now complete — written as a record of the season,
 * not an invitation. RSVP was removed once the last date passed.
 */
export default function SpotlightConnectsPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader eyebrow="Summer Series 2026" title="Spotlight Connects" />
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

          <Eyebrow className="mb-4 mt-10 justify-center">What the series featured</Eyebrow>
          <ul className="grid gap-2 sm:grid-cols-2">
            {spotlightConnectsExpect.map((item) => (
              <li key={item} className="flex items-center gap-2 text-body text-ink-muted">
                <span className="text-primary">—</span>
                {item}
              </li>
            ))}
          </ul>
        </Section>

        <Section size="narrow" className="pt-0">
          <Eyebrow className="mb-4 justify-center">{seasonLabel}</Eyebrow>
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
                <span className="text-caption text-ink-faint">Past event</span>
              </div>
            ))}
          </div>

          <div className="mt-9 flex flex-col items-center gap-3 text-center">
            <p className="text-body text-ink-muted">
              Want to hear when the next season is announced, or get involved?
            </p>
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
