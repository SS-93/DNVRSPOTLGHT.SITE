import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSetting,
  WfSlot,
  WfPhaseBadge,
} from "@/components/wireframe";
import { ballotRule, categories, phase, phaseWindow, season, verifyChannels } from "../../_data";

export const metadata: Metadata = { title: "W2 Awards Hub" };

const R = season.rules;

const COMMITTEE = [
  { name: "Elena Rostova", role: "Chair · Curator & Producer", bio: "Former artistic director at RedLine Arts, championing emerging Denver contemporary artists for 12 years." },
  { name: "Marcus Vance", role: "Music Director · Resident DJ", bio: "Host of Mile High Beats on CPR, resident selector at Larimer Lounge and Club Vinyl." },
  { name: "Sora Kim", role: "Community Liaison · Cultural Organizer", bio: "Co-founder of Five Points Creative Guild and advocate for independent venues." },
  { name: "David O'Connor", role: "Visual Arts Lead · Muralist", bio: "RiNo Art District advisory board member and public muralist across Colorado." },
];

export default function W2AwardsHub() {
  return (
    <>
      <WfSection>
        <WfPageTitle
          eyebrow={season.name}
          title="The Awards Hub"
          description="Recognizing the artists, performers, creators, and venues shaping Denver's cultural pulse. One transparent, community-driven recognition season."
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <WfBox label="Current phase">
            <div className="flex items-center gap-2">
              <WfPhaseBadge phase="nominations" />
            </div>
            <p className="mt-2 text-caption text-zinc-400">
              <WfSetting k="phases.nominations">{phaseWindow("nominations")}</WfSetting>
            </p>
          </WfBox>
          <WfBox label="Categories">
            <p className="font-heading text-title text-zinc-100">
              <WfSetting k="categories.count">{categories.length} honors</WfSetting>
            </p>
            <p className="mt-1 text-caption text-zinc-400">Music, visual art, venues, culture</p>
          </WfBox>
          <WfBox label="Verification">
            <p className="font-heading text-title capitalize text-zinc-100">
              <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting>
            </p>
            <p className="mt-1 text-caption text-zinc-400">{ballotRule()}</p>
          </WfBox>
          <WfBox label="Ceremony">
            <p className="font-heading text-title text-zinc-100">
              <WfSetting k="season.ceremonyDate">{season.ceremonyDate}</WfSetting>
            </p>
            <p className="mt-1 text-caption text-zinc-400">
              {season.venue} · {season.city}
            </p>
          </WfBox>
        </div>
      </WfSection>

      {/* THE STORY */}
      <WfSection eyebrow="Our Mission" title="The Story Behind the Spotlight">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-4 text-body text-zinc-300">
            <WfSlot k="awards.hub.story_p1" type="text">
              <p>
                Denver&rsquo;s creative ecosystem is fueled by relentless grit, subterranean clubs, vibrant
                warehouse galleries, and community roots. Yet, for too long, recognition has been fragmented,
                behind closed doors, or gatekept by corporate sponsors.
              </p>
            </WfSlot>
            <WfSlot k="awards.hub.story_p2" type="text">
              <p>
                The Denver Spotlight Awards are built on a new model: public self-nominations, committee review
                for eligibility and curation, and verified community voting. No pay-to-play, no bought votes, and
                no hollow trophies.
              </p>
            </WfSlot>
            <div className="mt-2 flex flex-wrap gap-3">
              <WfButton href="/wf/awards/nominate">Nominate yourself</WfButton>
              <WfButton href="/wf/awards/categories" variant="secondary">Browse categories</WfButton>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <WfSlot k="awards.hub.story_media" type="image">
              <WfImage label={`Ceremony still · ${season.year - 1} stage wash`} ratio="16/9" />
            </WfSlot>
            <WfNote kind="cms">
              Managed in Backstage (B7). Supports rich text formatting and video embed overrides.
            </WfNote>
          </div>
        </div>
      </WfSection>

      {/* SEASON TIMELINE */}
      <WfSection eyebrow="Timeline" title={`Season ${season.year} Milestones`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {season.phases.map((p, idx) => (
            <WfBox key={p.key} className="flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-zinc-500">Phase 0{idx + 1}</span>
                <h3 className="mt-2 font-heading text-title text-zinc-100">{p.label}</h3>
                <p className="mt-1 font-mono text-caption text-zinc-400">
                  <WfSetting k={`phases.${p.key}`}>{phaseWindow(p.key)}</WfSetting>
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-800">
                <span className="text-[11px] text-zinc-400">
                  {p.key === "nominations" && "Artists and venues submit nominations with portfolio samples."}
                  {p.key === "review" && "Committee evaluates submissions against transparent category criteria."}
                  {p.key === "voting" && "Denver residents cast verified ballots. Real-time bot deterrence."}
                  {p.key === "results" && "Winners announced live on stage and archived in the Hall of Fame."}
                </span>
              </div>
            </WfBox>
          ))}
        </div>
      </WfSection>

      {/* RULES SUMMARY */}
      <WfSection eyebrow="Integrity & Standards" title="Rules Summary">
        <div className="grid gap-6 md:grid-cols-3">
          <WfBox label="Eligibility">
            <h3 className="font-heading text-title text-zinc-100">
              {R.selfNominationOnly ? "Self-nomination only" : "Open nominations"}
            </h3>
            <p className="mt-2 text-caption text-zinc-400">
              <WfSetting k="rules.eligibility">{R.eligibility}</WfSetting> Candidates can enter up to{" "}
              <WfSetting k="rules.maxCategoriesPerNomination">{R.maxCategoriesPerNomination} categories</WfSetting>{" "}
              per season.
            </p>
          </WfBox>
          <WfBox label="Verification">
            <h3 className="font-heading text-title text-zinc-100">One verified person, one ballot</h3>
            <p className="mt-2 text-caption text-zinc-400">
              Every voter verifies <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting>, then
              votes <WfSetting k="rules.votesPerCategory/frequency">{ballotRule()}</WfSetting>. Suspicious clusters
              are reviewed by the committee before results are certified.
            </p>
          </WfBox>
          <WfBox label="Curation">
            <h3 className="font-heading text-title text-zinc-100">Community Committee</h3>
            <p className="mt-2 text-caption text-zinc-400">
              The committee checks that nominees meet the eligibility and category criteria before voting opens.
              Winners are decided by the public vote.
            </p>
          </WfBox>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <p className="text-caption text-zinc-400">
            Read the full rules, dispute guidelines, and anti-fraud policies.
          </p>
          <Link
            href="/wf/legal/voting-rules"
            className="font-mono text-xs uppercase tracking-wider text-zinc-200 underline hover:no-underline"
          >
            Official Voting Rules &rarr;
          </Link>
        </div>
      </WfSection>

      {/* THE COMMITTEE */}
      <WfSection eyebrow="Governance" title={`The ${season.year} Review Committee`}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {COMMITTEE.map((m) => (
            <WfBox key={m.name} className="flex flex-col">
              <WfImage label={`Portrait · ${m.name}`} ratio="1/1" className="mb-4" />
              <h3 className="font-heading text-title text-zinc-100">{m.name}</h3>
              <p className="font-mono text-[11px] text-zinc-400">{m.role}</p>
              <p className="mt-2 text-caption text-zinc-400">{m.bio}</p>
            </WfBox>
          ))}
        </div>
        <div className="mt-8">
          <WfNote kind="cms">
            Committee roster is stored in Backstage and configurable per season. Includes bios, social links,
            and declared conflicts of interest.
          </WfNote>
        </div>
      </WfSection>

      {/* BOTTOM CTA */}
      <WfSection narrow className="text-center">
        <h2 className="font-impact text-display-sm uppercase text-zinc-100">
          Make Your Voice Heard
        </h2>
        <p className="mt-3 text-body text-zinc-400">
          Nominations are open for the {season.year} season until{" "}
          <WfSetting k="phases.nominations.closes">{phase("nominations").closes}</WfSetting>. Submit your work or
          explore this year&rsquo;s categories.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <WfButton href="/wf/awards/nominate">Submit a nomination</WfButton>
          <WfButton href="/wf/awards/categories" variant="secondary">Browse all categories</WfButton>
        </div>
      </WfSection>
    </>
  );
}
