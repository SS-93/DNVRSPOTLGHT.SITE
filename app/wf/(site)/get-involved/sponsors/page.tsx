import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { season, sponsorTiers } from "../../../_data";

export const metadata: Metadata = { title: "W11 Sponsors & Packages" };

export default function W11Sponsors() {
  return (
    <>
      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Partnership &amp; Support"
            title="Sponsors &amp; Cultural Partners"
            description="Empower Denver's independent creative community. Align your brand with high-integrity local arts recognition."
          />
          <div className="shrink-0">
            <WfButton href="#apply">Apply as a Sponsor &darr;</WfButton>
          </div>
        </div>

        {/* LOGO WALL */}
        <div className="mt-6 mb-12">
          <WfBox label={`${season.year - 1}–${season.year} Community & Corporate Partners`}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6 items-center">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="flex h-16 items-center justify-center rounded border border-zinc-800 bg-zinc-900/50 p-2 text-center"
                >
                  <span className="font-mono text-xs uppercase text-zinc-500">
                    Partner Logo 0{i + 1}
                  </span>
                </div>
              ))}
            </div>
          </WfBox>
        </div>

        {/* SPONSORSHIP TIERS */}
        <h2 className="mb-6 font-heading text-headline text-zinc-100">
          {season.year} Partnership Packages
        </h2>

        <div className="grid gap-6 md:grid-cols-3">
          {sponsorTiers.map((tier) => (
            <WfBox key={tier.name} label={`Tier · ${tier.name}`} className="flex flex-col justify-between">
              <div>
                <h3 className="font-heading text-title text-zinc-100">{tier.name} Partner</h3>
                <p className="mt-2 font-mono text-2xl font-light text-zinc-100">{tier.price}</p>
                <ul className="mt-6 space-y-2 text-caption text-zinc-300">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-center gap-2">
                      <span className="text-zinc-500">✓</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-zinc-800">
                <WfButton href="#apply" variant="secondary" size="sm" className="w-full justify-center">
                  Inquire for {tier.name} &rarr;
                </WfButton>
              </div>
            </WfBox>
          ))}
        </div>
      </WfSection>

      {/* APPLICATION FORM */}
      <WfSection id="apply" narrow>
        <WfPageTitle
          eyebrow="Direct Inquiry"
          title="Sponsor Application"
          description={`Interested in backing the ${season.year} season? Tell us about your organization and community objectives.`}
        />

        <WfBox label="Partnership Inquiry Form">
          <div className="grid gap-4 sm:grid-cols-2">
            <WfField
              label="Organization / Company Name"
              name="organization"
              placeholder="e.g. Ratio Beerworks"
              required
            />
            <WfField
              label="Contact Name"
              name="contact_name"
              placeholder="Your full name"
              required
            />
            <WfField
              label="Work Email"
              name="email"
              type="email"
              placeholder="contact@company.com"
              required
            />
            <WfField
              label="Phone Number"
              name="phone"
              type="tel"
              placeholder="+1 (303) 555-0100"
            />
          </div>

          <div className="mt-4">
            <WfField
              as="select"
              label="Desired Sponsorship Tier"
              name="tier"
              options={[
                ...sponsorTiers.map((t) => ({ value: t.key, label: `${t.name} Partner (${t.price})` })),
                { value: "custom", label: "Custom / In-Kind Activation" },
              ]}
              required
            />
          </div>

          <div className="mt-4">
            <WfField
              as="textarea"
              label="Activation Goals &amp; Message"
              name="message"
              placeholder="Tell us about how your brand wants to support local artists, event activations, or custom category naming."
            />
          </div>

          <div className="mt-6 flex items-center justify-between">
            <WfButton href="/wf/get-involved/sponsors?submitted=true">
              Submit Sponsor Inquiry &rarr;
            </WfButton>
            <p className="text-caption text-zinc-500">
              No immediate payment required. Our partnership director will reply within 48 hours.
            </p>
          </div>
        </WfBox>

        <div className="mt-8">
          <WfNote kind="behaviour">
            Per locked decision L11: Sponsorships are application and relationship driven.
            We do not collect online payments or store card numbers. Applications are routed to Backstage Inbox (B6)
            and managed in B9.
          </WfNote>
          <WfNote kind="cms" className="mt-3">
            Package names, prices and perks (cards above <b>and</b> this dropdown) come from{" "}
            <code>sponsor_packages</code>, edited in B9. Nothing here is hardcoded.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
