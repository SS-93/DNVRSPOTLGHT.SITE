import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfNote,
  WfPageTitle,
  WfSection,
} from "@/components/wireframe";
import { categories, nominees, phase, season, sponsorTiers } from "../../../../_data";

export const metadata: Metadata = { title: "W9 Vote Confirmation" };

export default function W9VoteConfirmation() {
  return (
    <>
      <WfSection narrow>
        <div className="text-center py-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-zinc-400 bg-zinc-900 text-2xl text-zinc-100">
            ✓
          </div>
          <WfPageTitle
            className="mt-4"
            eyebrow="Ballot received"
            title="Thank You for Voting"
            description={`Your verified ballot for the ${season.name} has been recorded.`}
          />
        </div>

        <div className="flex flex-col gap-6">
          {/* RECEIPT BOX */}
          <WfBox label="Ballot reference">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] uppercase text-zinc-500">Reference (for support requests)</span>
                <p className="font-mono text-sm font-medium text-zinc-200">bl_77a1-893c-e4f0</p>
                <p className="text-caption text-zinc-400">Submitted {phase("voting").opens} · 19:42 MST (sample)</p>
              </div>
              <button
                type="button"
                className="self-start rounded border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-300 hover:border-zinc-500"
              >
                Copy reference
              </button>
            </div>
          </WfBox>

          {/* SUMMARY OF PICKS */}
          <WfBox label="Your Ballot Summary">
            <div className="divide-y divide-zinc-800">
              {categories.slice(0, 4).map((c, i) => (
                <div key={c.slug} className="py-2.5 flex items-center justify-between">
                  <span className="text-caption text-zinc-400">{c.name}</span>
                  <span className="font-medium text-zinc-200">{nominees[i % nominees.length].name}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center font-mono text-[11px] text-zinc-500">
              + {categories.length - 4} more categories recorded
            </p>
          </WfBox>

          {/* WHAT'S NEXT */}
          <WfBox label="What Happens Next">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="border border-zinc-800 rounded p-4">
                <span className="font-mono text-xs text-zinc-400">The Ceremony</span>
                <h3 className="mt-1 font-heading text-title text-zinc-100">Live at {season.venue}</h3>
                <p className="mt-1 text-caption text-zinc-400">
                  {season.ceremonyWeekday}, {season.ceremonyDate}. Winners announced live with performances by
                  nominated artists.
                </p>
                <div className="mt-3">
                  <Link href="/wf/awards" className="font-mono text-xs text-zinc-200 underline">
                    Ceremony details &rarr;
                  </Link>
                </div>
              </div>

              <div className="border border-zinc-800 rounded p-4">
                <span className="font-mono text-xs text-zinc-400">Monthly Series</span>
                <h3 className="mt-1 font-heading text-title text-zinc-100">Spotlight Connects</h3>
                <p className="mt-1 text-caption text-zinc-400">
                  Join our monthly live showcases and creative open mic sessions throughout the year.
                </p>
                <div className="mt-3">
                  <Link
                    href="/wf/events/spotlight-connects"
                    className="font-mono text-xs text-zinc-200 underline"
                  >
                    Explore Connects Series &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </WfBox>

          {/* SHARE */}
          <div className="rounded-card border border-zinc-700 bg-zinc-950 p-6 text-center">
            <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
              Spread the Word
            </span>
            <h3 className="mt-2 font-heading text-title text-zinc-100">
              &ldquo;I just voted in the {season.name}!&rdquo;
            </h3>
            <p className="mt-2 text-caption text-zinc-400">
              Encourage friends, artists, and neighbors to participate in Denver&rsquo;s community awards.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <WfButton href="https://instagram.com" size="sm">
                Share to Instagram Story
              </WfButton>
              <WfButton href="https://twitter.com" variant="secondary" size="sm">
                Post to X / Twitter
              </WfButton>
            </div>
          </div>

          <div className="flex justify-center gap-4">
            <WfButton href="/wf/awards" variant="secondary">Return to Awards Hub</WfButton>
            <WfButton href="/wf/awards/nominees">Browse Nominees Directory</WfButton>
          </div>

          {/* SPONSOR THANKS (spec: W9 "sponsor thanks") */}
          <WfBox label="Thanks to our sponsors">
            <ul className="flex flex-wrap gap-3" aria-label="Sponsors">
              {sponsorTiers
                .filter((t) => t.marqueeRow === 1)
                .map((t) => (
                  <li
                    key={t.key}
                    className="flex h-12 w-32 items-center justify-center rounded border border-zinc-800 font-mono text-[10px] uppercase text-zinc-500"
                  >
                    {t.name} logo
                  </li>
                ))}
            </ul>
          </WfBox>

          <WfNote kind="behaviour" title="Open question">
            Is the reference only a support ID, or should voters get a verifiable receipt? A verifiable receipt
            needs a public, anonymised tally log, which isn&rsquo;t in the 0010 plan. Copy makes no inclusion claim
            until decided.
          </WfNote>
          <WfNote kind="motion">
            &ldquo;Stamp&rdquo; confirmation on the ✓ (RCC Stamp, once). Static under reduced motion.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
