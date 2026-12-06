import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSetting,
  WfTabs,
  WfPhaseBadge,
} from "@/components/wireframe";
import { categories, season, spell } from "../../../_data";
import { one, type SearchParams } from "../../../_util";
import SilkWaves from "@/components/ui/silk-waves";

export const metadata: Metadata = { title: "W3 Categories" };

type Phase = "nominations" | "voting" | "results";

export default async function W3Categories({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const raw = one(sp.phase, "nominations");
  const phase: Phase = raw === "voting" || raw === "results" ? raw : "nominations";

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview phase"
          items={(["nominations", "voting", "results"] as Phase[]).map((p) => ({
            label: p === "nominations" ? "Nominations Open" : p === "voting" ? "Voting Open" : "Results",
            href: `/wf/awards/categories?phase=${p}`,
            active: p === phase,
          }))}
        />
      </div>

      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.8} scale={3} />
        </div>
        <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow={season.name}
            title="Award Categories"
            description={
              <>
                <WfSetting k="categories.count">{spell(categories.length, true)} honors</WfSetting> celebrating
                creative mastery, live energy, underground innovation, and community leadership across Denver.
              </>
            }
          />
          <div className="shrink-0">
            <WfPhaseBadge phase={phase} />
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
          {categories.map((c) => (
            <WfBox key={c.slug} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-heading text-title text-zinc-100">{c.name}</h2>
                  <span className="shrink-0 font-mono text-[10px] uppercase text-zinc-500">
                    {phase === "nominations"
                      ? "Open for entry"
                      : `${c.finalists} Finalists`}
                  </span>
                </div>
                <p className="mt-2 text-body text-zinc-300">{c.blurb}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-mono text-zinc-400">
                  <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                    {season.rules.selfNominationOnly ? "Self-nomination" : "Open nomination"}
                  </span>
                  <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                    Eligibility: see details
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-4">
                <Link
                  href={`/wf/awards/categories/${c.slug}?phase=${phase}`}
                  className="font-mono text-xs text-zinc-300 underline hover:no-underline"
                >
                  View criteria &amp; details &rarr;
                </Link>
                {phase === "nominations" && (
                  <WfButton href={`/wf/awards/nominate?category=${c.slug}`} size="sm">
                    Nominate in this category
                  </WfButton>
                )}
                {phase === "voting" && (
                  <WfButton href={`/wf/awards/vote?category=${c.slug}`} size="sm">
                    Vote now
                  </WfButton>
                )}
                {phase === "results" && (
                  <WfButton href={`/wf/awards/results#${c.slug}`} variant="secondary" size="sm">
                    View winner
                  </WfButton>
                )}
              </div>
            </WfBox>
          ))}
        </div>

        <div className="mt-10">
          <WfNote kind="data">
            Category list, descriptions, and eligibility criteria are loaded from{" "}
            <code>award_categories</code> table via <code>listCategories()</code>. Managed in Backstage (B4).
          </WfNote>
        </div>
      </WfSection>
      </div>
    </>
  );
}
