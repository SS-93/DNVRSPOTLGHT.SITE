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
  WfSetting,
  WfSlot,
  WfTabs,
  WfPhaseBadge,
} from "@/components/wireframe";
import {
  ballotRule,
  categories,
  nominees,
  phase as seasonPhase,
  season,
  verifyChannels,
} from "../../../../_data";
import { one, type SearchParams } from "../../../../_util";

export const metadata: Metadata = { title: "W3 Category Detail" };

const R = season.rules;

type Phase = "nominations" | "voting" | "results";

export default async function W3CategoryDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const raw = one(sp.phase, "nominations");
  const phase: Phase = raw === "voting" || raw === "results" ? raw : "nominations";

  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const categoryNominees = nominees.filter(
    (n) => n.category.toLowerCase() === category.name.toLowerCase(),
  );

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview phase"
          items={(["nominations", "voting", "results"] as Phase[]).map((p) => ({
            label: p === "nominations" ? "Nominations Open" : p === "voting" ? "Voting Open" : "Results",
            href: `/wf/awards/categories/${category.slug}?phase=${p}`,
            active: p === phase,
          }))}
        />
      </div>

      <WfSection>
        <div className="mb-4">
          <Link
            href={`/wf/awards/categories?phase=${phase}`}
            className="font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            &larr; All Categories
          </Link>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow={`Category Detail · ${season.year} Season`}
            title={category.name}
            description={category.blurb}
          />
          <div className="shrink-0">
            <WfPhaseBadge phase={phase} />
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-6">
            {/* CRITERIA */}
            <WfBox label="Eligibility Criteria">
              <ul className="flex flex-col gap-3 text-body text-zinc-300">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-zinc-500" aria-hidden="true">&mdash;</span>
                  <span>
                    <WfSetting k="rules.eligibility">{R.eligibility}</WfSetting>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-zinc-500" aria-hidden="true">&mdash;</span>
                  <span>
                    At least one public work, performance, release, or exhibition in{" "}
                    <WfSetting k="season.eligibilityYear">{season.eligibilityYear}</WfSetting>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-zinc-500" aria-hidden="true">&mdash;</span>
                  <span>
                    Up to <WfSetting k="rules.maxLinks">{R.maxLinks} links</WfSetting> and up to{" "}
                    <WfSetting k="rules.maxImages">{R.maxImages} images</WfSetting> submitted with the nomination.
                  </span>
                </li>
                {R.selfNominationOnly && (
                  <li className="flex items-start gap-2">
                    <span className="font-mono text-zinc-500" aria-hidden="true">&mdash;</span>
                    <span>Self-nomination only. Groups and bands submit under one primary contact.</span>
                  </li>
                )}
              </ul>
              <p className="mt-4 text-caption text-zinc-400">
                <WfSetting k={`categories.${category.slug}.eligibility`}>
                  Category-specific criteria (award_categories.eligibility)
                </WfSetting>
              </p>
            </WfBox>

            {/* WHAT TO SUBMIT */}
            <WfBox label="Submission Requirements">
              <div className="grid gap-3 sm:grid-cols-2 text-caption text-zinc-400">
                <div className="border border-zinc-800 rounded p-3">
                  <span className="font-mono font-medium text-zinc-200">Work links</span>
                  <p className="mt-1">
                    Up to {R.maxLinks} links (Spotify, YouTube, SoundCloud, Instagram, portfolio site).
                  </p>
                </div>
                <div className="border border-zinc-800 rounded p-3">
                  <span className="font-mono font-medium text-zinc-200">Images (max {R.maxImages})</span>
                  <p className="mt-1">
                    High-res stills, live photography, or artwork (JPEG/PNG/WEBP, &le;{R.maxImageMb}MB each).
                  </p>
                </div>
              </div>
            </WfBox>

            {/* PHASE ACTIONS */}
            <div className="rounded-card border border-zinc-700 bg-zinc-950 p-6">
              {phase === "nominations" && (
                <div>
                  <h2 className="font-heading text-title text-zinc-100">Ready to enter this category?</h2>
                  <p className="mt-1 text-body text-zinc-400">
                    Takes about 5 minutes. Requires {verifyChannels()} verification. Closes{" "}
                    <WfSetting k="phases.nominations.closes">{seasonPhase("nominations").closes}</WfSetting>.
                  </p>
                  <div className="mt-4 flex gap-3">
                    <WfButton href={`/wf/awards/nominate?category=${category.slug}`}>
                      Nominate for {category.name}
                    </WfButton>
                  </div>
                </div>
              )}

              {phase === "voting" && (
                <div>
                  <h2 className="font-heading text-title text-zinc-100">Voting is open for {category.name}</h2>
                  <p className="mt-1 text-body text-zinc-400">
                    <WfSetting k="rules.votesPerCategory/frequency">{ballotRule()}</WfSetting>. Closes{" "}
                    <WfSetting k="phases.voting.closes">{seasonPhase("voting").closes}</WfSetting>.
                  </p>
                  <div className="mt-4 flex gap-3">
                    <WfButton href={`/wf/awards/vote?category=${category.slug}`}>
                      Vote in {category.name}
                    </WfButton>
                  </div>
                </div>
              )}

              {phase === "results" && (
                <div>
                  <h2 className="font-heading text-title text-zinc-100">Season Results Published</h2>
                  <p className="mt-1 text-body text-zinc-400">
                    See the official {season.year} winner and ceremony highlights.
                  </p>
                  <div className="mt-4 flex gap-3">
                    <WfButton href={`/wf/awards/results#${category.slug}`}>
                      View Winner &amp; Finalists
                    </WfButton>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SIDEBAR: FINALISTS OR SAMPLE MEDIA */}
          <div className="flex flex-col gap-6">
            <WfSlot k={`category.${category.slug}.media`} type="image">
              <WfImage label={`${category.name} · Hero Motif`} ratio="4/3" />
            </WfSlot>

            {phase !== "nominations" && (
              <WfBox label={`${category.name} Finalists`}>
                <ul className="divide-y divide-zinc-800">
                  {(categoryNominees.length > 0 ? categoryNominees : nominees.slice(0, 3)).map((n) => (
                    <li key={n.slug} className="py-2.5 flex items-center justify-between">
                      <div>
                        <Link
                          href={`/wf/awards/nominees/${n.slug}`}
                          className="font-medium text-zinc-200 hover:text-white"
                        >
                          {n.name}
                        </Link>
                        <p className="text-[11px] text-zinc-500">{n.sub}</p>
                      </div>
                      <Link
                        href={`/wf/awards/nominees/${n.slug}`}
                        className="font-mono text-xs text-zinc-400 hover:text-white"
                      >
                        Profile &rarr;
                      </Link>
                    </li>
                  ))}
                </ul>
              </WfBox>
            )}

            <WfNote kind="data">
              Data fed via <code>getCategory(slug)</code>. When phase is voting/results, loads approved finalists
              from <code>nominee_profiles</code> and <code>nominations</code>.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
