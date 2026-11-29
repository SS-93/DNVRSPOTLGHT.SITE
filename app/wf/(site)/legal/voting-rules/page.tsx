import type { Metadata } from "next";
import Link from "next/link";
import { WfBox, WfNote, WfPageTitle, WfSection, WfSetting } from "@/components/wireframe";
import { ballotRule, categories, phase, season, verifyChannels } from "../../../_data";

export const metadata: Metadata = { title: "W15 Official Voting Rules" };

const R = season.rules;

/**
 * Rendered from season settings (L8): every number, date and toggle below is
 * `seasons.rules` / `seasons` phase dates, edited in Backstage B4. The prose
 * around them is a CMS slot (B7) for the founder/legal review.
 */
export default function W15VotingRules() {
  return (
    <>
      <WfSection narrow>
        <WfPageTitle
          eyebrow="Integrity &amp; Governance"
          title={`Official Voting Rules · ${season.year} Season`}
          description={`Governing the ${season.name} nominations and public vote. These rules apply to all candidates, voters, and committee members.`}
        />

        <div className="flex flex-col gap-6 text-body text-zinc-300">
          <WfBox label="Rule 01 · Who can vote">
            <h2 className="font-heading text-title text-zinc-100">One verified person, one ballot</h2>
            <p className="mt-2">
              <WfSetting k="rules.voterEligibility">{R.voterEligibility}</WfSetting>
            </p>
            <p className="mt-2 text-caption text-zinc-400">
              Each voter gets <WfSetting k="rules.votesPerCategory/frequency">{ballotRule()}</WfSetting> across{" "}
              <WfSetting k="categories.count">{categories.length} categories</WfSetting>, during the voting window (
              <WfSetting k="phases.voting">
                {phase("voting").opens} – {phase("voting").closes}
              </WfSetting>
              ).
            </p>
          </WfBox>

          <WfBox label="Rule 02 · Verification">
            <h2 className="font-heading text-title text-zinc-100">Identity verification</h2>
            <p className="mt-2">
              Every voter verifies <WfSetting k="rules.requireEmail/requireSms">{verifyChannels()}</WfSetting> with a
              one-time code before voting:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-caption text-zinc-300">
              {R.requireEmail && <li>A personal email address you can receive a code at.</li>}
              {R.requireSms && <li>A mobile number that can receive SMS codes.</li>}
              <li>Location and network are recorded as soft signals only; they never block a vote on their own (L9).</li>
            </ul>
          </WfBox>

          <WfBox label="Rule 03 · Candidates & self-voting">
            <h2 className="font-heading text-title text-zinc-100">Fair play</h2>
            <p className="mt-2">
              Candidates may share their nomination and ask for support.{" "}
              <WfSetting k="rules.allowSelfVote">
                {R.allowSelfVote
                  ? "Nominees may vote, including in their own category, under the same one-ballot rule."
                  : "Nominees may vote, but not for themselves."}
              </WfSetting>{" "}
              The following lead to disqualification and voided ballots:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-caption text-zinc-300">
              <li>Buying votes or offering incentives for votes.</li>
              <li>Using bots, scripts, or automated submissions.</li>
              <li>Voting on behalf of other people.</li>
            </ul>
          </WfBox>

          <WfBox label="Rule 04 · Review & certification">
            <h2 className="font-heading text-title text-zinc-100">Integrity &amp; recounts</h2>
            <p className="mt-2">
              After voting closes, the committee reviews flagged clusters (duplicate identities, velocity spikes,
              shared networks) before certifying results at the ceremony (
              <WfSetting k="season.ceremonyDate">{season.ceremonyDate}</WfSetting>).
            </p>
            <p className="mt-2 text-caption text-zinc-400">
              Voided ballots are recorded with a reason in the internal audit log.
            </p>
          </WfBox>

          <div className="flex items-center justify-between pt-4 font-mono text-caption text-zinc-500">
            <span>Rules version: last saved in B4 (shown from <code>seasons.updated_at</code>)</span>
            <Link href="/wf/legal/privacy" className="text-zinc-300 underline">
              View Privacy Policy &rarr;
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <WfNote kind="data">
            Rule parameters come from <code>seasons.rules</code> (jsonb, 0008) and the season phase dates; editable by
            the owner in Backstage B4. Every change is written to <code>audit_log</code>.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
