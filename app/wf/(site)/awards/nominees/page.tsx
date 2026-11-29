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
  WfTabs,
} from "@/components/wireframe";
import { categories, categorySlug, nominees, phase, season } from "../../../_data";
import { one, type SearchParams } from "../../../_util";

export const metadata: Metadata = { title: "W7 Nominees Directory" };

export default async function W7Nominees({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const activeCategory = one(sp.category, "all");

  const filteredNominees =
    activeCategory === "all"
      ? nominees
      : nominees.filter((n) => {
          const matchCat = categories.find((c) => c.slug === activeCategory);
          return matchCat && n.category.toLowerCase() === matchCat.name.toLowerCase();
        });

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Filter category"
          items={[
            { label: "All Categories", href: "/wf/awards/nominees?category=all", active: activeCategory === "all" },
            ...categories.map((c) => ({
              label: c.name,
              href: `/wf/awards/nominees?category=${c.slug}`,
              active: activeCategory === c.slug,
            })),
          ]}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow={`${season.year} Season Finalists`}
            title="Nominees Directory"
            description={
              <>
                Meet the artists, DJs, bands, and spaces nominated across{" "}
                <WfSetting k="categories.count">{categories.length} categories</WfSetting> for the {season.name}.
              </>
            }
          />
          <div className="shrink-0">
            <WfButton href="/wf/awards/vote">Go to Ballot &rarr;</WfButton>
          </div>
        </div>

        {filteredNominees.length === 0 ? (
          <WfBox dashed className="mt-8 text-center">
            <p className="font-heading text-title text-zinc-100">No finalists published in this category yet</p>
            <p className="mt-1 text-caption text-zinc-400">
              Finalists appear after committee review closes (
              <WfSetting k="phases.review.closes">{phase("review").closes}</WfSetting>).
            </p>
            <div className="mt-4">
              <WfButton href="/wf/awards/nominees?category=all" variant="secondary" size="sm">
                Show all categories
              </WfButton>
            </div>
          </WfBox>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredNominees.map((n) => (
              <WfBox key={n.slug} className="flex flex-col justify-between">
                <div>
                  <Link href={`/wf/awards/nominees/${n.slug}`} className="group mb-4 block" tabIndex={-1} aria-hidden="true">
                    <WfImage label={`Portrait · ${n.name}`} ratio="4/3" className="w-full" />
                  </Link>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">{n.category}</span>
                  <h2 className="mt-1 font-heading text-title text-zinc-100">
                    <Link href={`/wf/awards/nominees/${n.slug}`} className="hover:underline">
                      {n.name}
                    </Link>
                  </h2>
                  <p className="font-mono text-caption text-zinc-400">{n.sub}</p>
                  <p className="mt-3 text-caption text-zinc-300">
                    Celebrated for exceptional creative momentum and shaping Denver&rsquo;s cultural scene in{" "}
                    {season.eligibilityYear}.
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-4">
                  <Link
                    href={`/wf/awards/nominees/${n.slug}`}
                    className="font-mono text-xs text-zinc-400 underline hover:text-white"
                    aria-label={`View ${n.name} profile`}
                  >
                    View Profile &rarr;
                  </Link>
                  <WfButton href={`/wf/awards/vote?category=${categorySlug(n.category)}&pick=${n.slug}`} size="sm">
                    Vote
                  </WfButton>
                </div>
              </WfBox>
            ))}
          </div>
        )}

        <div className="mt-10">
          <WfNote kind="data">
            Nominees directory displays approved finalists loaded via <code>listFinalists()</code>. Each card
            surfaces their primary category, press photo from <code>media-public</code>, and bio excerpt.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
