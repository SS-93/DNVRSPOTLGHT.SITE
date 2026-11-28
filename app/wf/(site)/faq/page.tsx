import type { Metadata } from "next";
import { WfBox, WfButton, WfNote, WfPageTitle, WfSection, WfSetting, WfSlot } from "@/components/wireframe";
import { ballotRule, categories, phase, season, verifyChannels } from "../../_data";

export const metadata: Metadata = { title: "W14 Frequently Asked Questions" };

const R = season.rules;

// Answers are CMS copy (B7); every count/date/rule inside them is a season
// setting (B4, L8) interpolated at render time.
const FAQ_GROUPS: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: "Nominations & Eligibility",
    items: [
      {
        q: "Is there an entry fee to nominate?",
        a: "No. Nominations are free. Denver Spotlight never charges artists to submit work, appear on ballots, or attend educational sessions.",
      },
      {
        q: "Who is eligible to nominate?",
        a: (
          <>
            <WfSetting k="rules.eligibility">{R.eligibility}</WfSetting> Your work must have been public in{" "}
            <WfSetting k="season.eligibilityYear">{season.eligibilityYear}</WfSetting>.
          </>
        ),
      },
      {
        q: "Can I nominate someone else?",
        a: R.selfNominationOnly
          ? "Not this season: nominations are submitted by the candidate (or a band's primary contact) so work samples and contact details are accurate."
          : "Yes. You'll need the candidate's contact details so we can verify them.",
      },
      {
        q: "How many categories can I enter?",
        a: (
          <>
            Up to <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination}</WfSetting> of the{" "}
            <WfSetting k="categories.count">{categories.length}</WfSetting> categories this season.
          </>
        ),
      },
    ],
  },
  {
    title: "Voting & Integrity",
    items: [
      {
        q: "Why do I need to verify before voting?",
        a: (
          <>
            Verifying <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting> makes sure each
            ballot belongs to one real person and stops bots and scripted voting.
          </>
        ),
      },
      {
        q: "How many votes do I get?",
        a: <WfSetting k="rules.votesPerCategory/frequency">{ballotRule()}</WfSetting>,
      },
      {
        q: "Do you sell or share voter phone numbers?",
        a: "Never. Phone numbers and email addresses are used only to send one-time codes and prevent duplicate ballots, and are never shared or sold.",
      },
      {
        q: "Can I change my vote after submitting?",
        a: "No. Once a ballot is submitted it can't be changed.",
      },
    ],
  },
  {
    title: "The Ceremony",
    items: [
      {
        q: `When and where is the ${season.year} ceremony?`,
        a: (
          <>
            <WfSetting k="season.ceremonyDate/venue">
              {season.ceremonyWeekday}, {season.ceremonyDate} at the {season.venue}, {season.city}
            </WfSetting>
            . Door and programme times are announced closer to the date.
          </>
        ),
      },
      {
        q: "Are ceremony tickets open to the general public?",
        a: (
          <>
            Ticket details are released after public voting closes on{" "}
            <WfSetting k="phases.voting.closes">{phase("voting").closes}</WfSetting>.
          </>
        ),
      },
    ],
  },
];

export default function W14Faq() {
  return (
    <>
      <WfSection narrow>
        <WfPageTitle
          eyebrow="Help &amp; Answers"
          title="Frequently Asked Questions"
          description="Everything you need to know about nominating, community voting, integrity, and the ceremony."
        />

        <div className="flex flex-col gap-8">
          {FAQ_GROUPS.map((group, gi) => (
            <div key={group.title}>
              <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">{group.title}</h2>
              <div className="space-y-4">
                {group.items.map((item, ii) => (
                  <WfSlot key={item.q} k={`faq.g${gi + 1}.q${ii + 1}`} type="richtext">
                    <WfBox>
                      <h3 className="font-heading text-title text-zinc-100">{item.q}</h3>
                      <p className="mt-2 text-body text-zinc-300">{item.a}</p>
                    </WfBox>
                  </WfSlot>
                ))}
              </div>
            </div>
          ))}
        </div>

        <WfNote kind="behaviour" className="mt-8">
          Final build renders each group as a native <code>&lt;details&gt;</code> accordion (keyboard + screen-reader
          friendly, no JS). Ceremony tickets: where do they live? (open question for the founder).
        </WfNote>

        <div className="mt-12 rounded-card border border-zinc-700 bg-zinc-950 p-6 text-center">
          <h2 className="font-heading text-title text-zinc-100">Still have questions?</h2>
          <p className="mt-2 text-caption text-zinc-400">
            Our team is available to assist with eligibility questions, accessibility requests, or technical issues.
          </p>
          <div className="mt-4">
            <WfButton href="/wf/contact" size="sm">
              Contact Support &rarr;
            </WfButton>
          </div>
        </div>
      </WfSection>
    </>
  );
}
