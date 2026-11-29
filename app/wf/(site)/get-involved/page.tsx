import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { categories, season } from "../../_data";

export const metadata: Metadata = { title: "W14 Get Involved" };

const TRACKS = [
  {
    title: "Sponsors & Brand Partners",
    slug: "sponsors",
    href: "/wf/get-involved/sponsors",
    desc: "Presenting, Gold, and Community tiers. High-visibility presence across ceremonies, web, and monthly showcases.",
    action: "View Packages & Apply",
  },
  {
    title: "Nominate (Yourself or Someone Else)",
    slug: "nominate",
    href: "/wf/awards/nominate",
    desc: `Free ${season.rules.selfNominationOnly ? "self-" : ""}nomination across ${categories.length} categories for artists, producers, venues, and cultural leaders.`,
    action: "Start Nomination",
  },
  {
    title: "Live Performers & Bands",
    slug: "performer",
    href: "/wf/get-involved/perform",
    desc: `Apply to perform at the ${season.name} ceremony. Open to all genres: bands, DJs, dance, spoken word.`,
    action: "Submit to Perform",
  },
  {
    title: "Paparazzi & Event Media",
    slug: "paparazzi",
    href: "/wf/contact?track=paparazzi",
    desc: "Official photo and video passes for stage access, red carpet coverage, and artist portrait sessions.",
    action: "Media Pass Request",
  },
  {
    title: "Food, Drink & Merch Vendors",
    slug: "vendor",
    href: "/wf/contact?track=vendor",
    desc: "Pop-up market stalls and food activations at monthly showcases and the annual Gala ceremony.",
    action: "Apply as Vendor",
  },
  {
    title: "Volunteer Event Crew",
    slug: "volunteer",
    href: "/wf/contact?track=volunteer",
    desc: "Help run guest check-in, stage management, crowd greeting, and voter verification out in the community.",
    action: "Join Volunteer Crew",
  },
];

export default function W14GetInvolved() {
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow="Community Engagement"
          title="Get Involved With Denver Spotlight"
          description="Whether you're an artist seeking the stage, a business looking to partner, or a volunteer ready to support Denver culture, there is a place for you."
        />

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TRACKS.map((t) => (
            <WfBox key={t.slug} label={t.title} className="flex flex-col justify-between">
              <div>
                <h3 className="font-heading text-title text-zinc-100">{t.title}</h3>
                <p className="mt-2 text-body text-zinc-300">{t.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800">
                <WfButton href={t.href} variant="secondary" size="sm" className="w-full justify-center">
                  {t.action} &rarr;
                </WfButton>
              </div>
            </WfBox>
          ))}
        </div>
      </WfSection>
    </>
  );
}
