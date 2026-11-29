import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSlot,
  WfTabs,
} from "@/components/wireframe";
import { categories, nominees, season } from "../../../_data";
import { one, type SearchParams } from "../../../_util";

export const metadata: Metadata = { title: "W10 Results / Hall of Fame" };

// Current season + archive, newest first (archive years come from past `seasons` rows).
const SEASONS = [season.year, season.year - 1, season.year - 2].map(String);

export default async function W10Results({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const currentSeason = one(sp.season, String(season.year));

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Awards season archive"
          items={SEASONS.map((yr) => ({
            label: `Season ${yr} ${yr === String(season.year) ? "(Current)" : "Archive"}`,
            href: `/wf/awards/results?season=${yr}`,
            active: yr === currentSeason,
          }))}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow={`Hall of Fame · Season ${currentSeason}`}
            title="Official Award Winners"
            description="Celebrating the artists, performers, and community leaders honored by Denver's creative community."
          />
          <div className="shrink-0 flex gap-2">
            <WfButton href="/wf/gallery" variant="secondary" size="sm">
              Ceremony Gallery &rarr;
            </WfButton>
          </div>
        </div>

        {/* HERO MOMENT: CEREMONY HIGHLIGHT */}
        <div className="mt-4 mb-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <WfSlot k={`results.${currentSeason}.recap_video`} type="image">
            <WfImage label={`Season ${currentSeason} Ceremony Highlight Reel · ${season.venue}`} ratio="16/9" />
          </WfSlot>
          <WfBox label="Season Overview &amp; Turnout">
            <h3 className="font-heading text-title text-zinc-100">Record Community Engagement</h3>
            <p className="mt-2 text-body text-zinc-300">
              Over 14,200 verified ballots cast across Denver Metro. {categories.length} categories awarded on stage
              at the {season.venue} in front of a sold-out audience of 1,600 artists, organizers, and supporters.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4 font-mono">
              <div>
                <span className="text-[10px] uppercase text-zinc-500">Verified Ballots</span>
                <p className="text-xl font-medium text-zinc-100">14,289</p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-zinc-500">Categories</span>
                <p className="text-xl font-medium text-zinc-100">{categories.length} Honors</p>
              </div>
            </div>
          </WfBox>
        </div>

        {/* CATEGORY WINNERS GRID */}
        <h2 className="mb-6 font-heading text-headline text-zinc-100">
          Season {currentSeason} Laureates
        </h2>

        <div className="grid gap-8 md:grid-cols-2">
          {categories.map((c, i) => {
            const winner = nominees[i % nominees.length];
            return (
              <div key={c.slug} id={c.slug}>
                <WfBox label={c.name} className="flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-start gap-4">
                      <WfImage
                        label={`Winner · ${winner.name}`}
                        ratio="1/1"
                        className="w-24 shrink-0 rounded-lg"
                      />
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                          Official Winner
                        </span>
                        <h3 className="mt-0.5 font-heading text-title text-zinc-100">
                          <Link href={`/wf/awards/nominees/${winner.slug}`} className="hover:underline">
                            {winner.name}
                          </Link>
                        </h3>
                        <p className="font-mono text-xs text-zinc-400">{winner.sub}</p>
                      </div>
                    </div>

                    <blockquote className="mt-4 border-l-2 border-zinc-700 pl-3 text-caption italic text-zinc-300">
                      &ldquo;Denver gave me the space to create without compromise. This recognition belongs to every
                      independent musician grinding in this city.&rdquo;
                    </blockquote>

                    <div className="mt-4 pt-3 border-t border-zinc-800">
                      <span className="font-mono text-[10px] uppercase text-zinc-500">Also Nominated (Finalists)</span>
                      <p className="mt-1 text-caption text-zinc-400">
                        Sofia Vega, North Table Collective, Amara Jones
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-3">
                    <Link
                      href={`/wf/awards/nominees/${winner.slug}`}
                      className="font-mono text-xs text-zinc-300 underline"
                    >
                      View Winner Profile &rarr;
                    </Link>
                    <span className="font-mono text-[11px] text-zinc-500">
                      42.8% of category vote
                    </span>
                  </div>
                </WfBox>
              </div>
            );
          })}
        </div>

        <div className="mt-12">
          <WfNote kind="data">
            Results loaded via <code>getSeasonResults(year)</code>. Once the season status flips to <code>results</code>,
            tallies calculated by the integrity tally engine become public.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
