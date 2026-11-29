import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  WfBox,
  WfButton,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSlot,
} from "@/components/wireframe";
import { ballotRule, categorySlug, nominees, season } from "../../../../_data";

export const metadata: Metadata = { title: "W7 Finalist Profile" };

export default async function W7NomineeProfile({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const nominee = nominees.find((n) => n.slug === slug);
  if (!nominee) notFound();

  return (
    <>
      <WfSection>
        <div className="mb-4">
          <Link
            href="/wf/awards/nominees"
            className="font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            &larr; All Nominees
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="flex flex-col gap-2">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
                Finalist · {nominee.category}
              </span>
              <WfPageTitle
                title={nominee.name}
                description={nominee.sub}
              />
            </div>

            <div className="mt-6 flex flex-col gap-6">
              <WfBox label="Artist Statement &amp; Bio">
                <WfSlot k={`nominee.${nominee.slug}.bio`} type="text">
                  <p className="text-body text-zinc-200">
                    Emerging as one of Denver&rsquo;s most dynamic voices in contemporary music, {nominee.name} combines
                    intricate live instrumentation with raw lyricism. Over the course of {season.eligibilityYear}, their live performances
                    sold out iconic venues including the Bluebird Theater and Levitt Pavilion, cementing their reputation
                    as a defining artist of the Mountain West.
                  </p>
                  <p className="mt-3 text-body text-zinc-300">
                    Their latest EP received critical acclaim from Westword and CPR OpenAir, highlighting Denver&rsquo;s
                    evolving identity at the intersection of roots tradition and sonic futurism.
                  </p>
                </WfSlot>
              </WfBox>

              <WfBox label="Featured Work Samples">
                <div className="flex flex-col gap-4">
                  <div className="rounded border border-zinc-800 bg-zinc-900/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-zinc-300">Spotify / Apple Music</span>
                      <span className="font-mono text-[10px] uppercase text-zinc-500">Audio Release</span>
                    </div>
                    <p className="mt-1 font-heading text-title text-zinc-100">Live from the Bluebird ({season.eligibilityYear})</p>
                    <p className="mt-1 text-caption text-zinc-400">Recorded live in Denver · 5 tracks · 22 min</p>
                  </div>

                  <div className="rounded border border-zinc-800 bg-zinc-900/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-zinc-300">YouTube Performance</span>
                      <span className="font-mono text-[10px] uppercase text-zinc-500">Video</span>
                    </div>
                    <p className="mt-1 font-heading text-title text-zinc-100">CPR OpenAir Live Studio Session</p>
                    <p className="mt-1 text-caption text-zinc-400">Acoustic live takes with Denver chamber quartet</p>
                  </div>
                </div>
              </WfBox>

              <WfBox label="Production &amp; Performance Stills">
                <div className="grid gap-3 sm:grid-cols-3">
                  <WfImage label="Live at Red Rocks" ratio="1/1" />
                  <WfImage label="Studio Session" ratio="1/1" />
                  <WfImage label="Editorial Portrait" ratio="1/1" />
                </div>
              </WfBox>
            </div>
          </div>

          {/* SIDEBAR: MEDIA + VOTE CARD + SHARE */}
          <div className="flex flex-col gap-6">
            <WfSlot k={`nominee.${nominee.slug}.hero`} type="image">
              <WfImage label={`Official Finalist Portrait · ${nominee.name}`} ratio="3/4" />
            </WfSlot>

            <div className="rounded-card border border-zinc-600 bg-zinc-950 p-6 text-center">
              <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                Support {nominee.name}
              </span>
              <h3 className="mt-2 font-heading text-title text-zinc-100">
                Cast Your Vote for {nominee.category}
              </h3>
              <p className="mt-2 text-caption text-zinc-400">
                Public voting is open: {ballotRule()}.
              </p>
              <div className="mt-5">
                <WfButton
                  href={`/wf/awards/vote?category=${categorySlug(nominee.category)}&pick=${nominee.slug}`}
                  className="w-full justify-center"
                >
                  Vote for {nominee.name} &rarr;
                </WfButton>
              </div>
            </div>

            <WfBox label="Share Nomination">
              <p className="text-caption text-zinc-400">
                Help rally community support for {nominee.name}&rsquo;s {season.name} nomination.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-200 hover:border-zinc-400"
                >
                  Copy Link
                </button>
                <button
                  type="button"
                  className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-200 hover:border-zinc-400"
                >
                  Share to Instagram
                </button>
                <button
                  type="button"
                  className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-200 hover:border-zinc-400"
                >
                  Share to X / Twitter
                </button>
              </div>
            </WfBox>

            <WfNote kind="data">
              Loaded via <code>getFinalistBySlug(slug)</code>. Includes high-res portrait, bio, work samples,
              and category context.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
