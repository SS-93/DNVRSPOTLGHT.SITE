import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { org } from "@/config/organization";
import { season } from "../../_data";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "W14 Contact" };

export default async function W14Contact({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const isSubmitted = one(sp.submitted) === "true";

  return (
    <>
      <WfSection narrow>
        <WfPageTitle
          eyebrow="Get In Touch"
          title="Contact Denver Spotlight"
          description={`Questions about the ${season.year} awards season, event partnerships, venue bookings, or press coverage? We'd love to connect.`}
        />

        {!isSubmitted ? (
          <div className="flex flex-col gap-6">
            <WfBox label="Public Inquiry Form">
              <div className="grid gap-4 sm:grid-cols-2">
                <WfField label="Your Name" name="name" placeholder="Full name" required />
                <WfField label="Email Address" name="email" type="email" placeholder="you@example.com" required />
                <WfField label="Phone (Optional)" name="phone" type="tel" placeholder="+1 (303) 555-0199" />
                <WfField label="Organization / Band (Optional)" name="organization" placeholder="e.g. Skyline Records" />
              </div>

              <div className="mt-4">
                <WfField
                  as="select"
                  label="Area of Inquiry"
                  name="interest_type"
                  options={[
                    { value: "contact", label: "General Inquiry" },
                    { value: "sponsor", label: "Sponsorship & Cultural Partnerships" },
                    { value: "vendor", label: "Food & Beverage / Market Vendor" },
                    { value: "volunteer", label: "Volunteer Crew" },
                    { value: "paparazzi", label: "Media & Press Credentials" },
                    { value: "performer", label: "Spotlight Connects Performer" },
                    { value: "artist-fund", label: "Denver Artist Fund Support" },
                  ]}
                  required
                />
              </div>

              <div className="mt-4">
                <WfField
                  as="textarea"
                  label="Your Message"
                  name="message"
                  placeholder="How can we collaborate or assist you?"
                  required
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <WfButton href="/wf/contact?submitted=true">
                  Send Inquiry &rarr;
                </WfButton>
                <span className="text-caption text-zinc-500">
                  Or email directly: <span className="text-zinc-300 font-mono">{org.publicEmail}</span>
                </span>
              </div>
            </WfBox>

            <WfNote kind="security">
              Submissions to <code>/api/inquiries</code> are protected with Cloudflare Turnstile, honeypot{" "}
              <code>company_website</code>, and IP rate limits (<code>LIMITS.inquiryPerIp</code>).
              Inquiries land in Backstage Inbox (B6).
            </WfNote>
          </div>
        ) : (
          <WfBox label="Inquiry Received" className="text-center py-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-xl text-zinc-100">
              ✓
            </div>
            <h3 className="mt-4 font-heading text-title text-zinc-100">Thank You For Reaching Out</h3>
            <p className="mx-auto mt-2 max-w-md text-body text-zinc-400">
              Your inquiry has been routed to the {org.name} team. We typically respond within 1&ndash;2 business days.
            </p>
            <div className="mt-6">
              <WfButton href="/wf/contact" variant="secondary" size="sm">
                Send another message
              </WfButton>
            </div>
          </WfBox>
        )}
      </WfSection>
    </>
  );
}
