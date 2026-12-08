import type { Metadata } from "next";
import Link from "next/link";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { org } from "@/config/organization";
import { awardsBody, awardsSeason } from "@/config/content";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getAwardGroupTags, getCategorySubmissionsEnabled } from "@/lib/actions/categories";
import { getPageCopy } from "@/lib/actions/page-copy";
import { groupCategoriesByTag } from "@/lib/awards-tags";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Denver Spotlight Awards",
  description: awardsBody,
};

interface PublicAwardCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  eligibility: string | null;
  group_tag: string | null;
  sort_order: number;
}

export default async function AwardsPage() {
  const admin = getSupabaseAdmin();
  const orgId = await getOrgId();
  const [categorySubmissionsEnabled, groupTags, pageCopy] = await Promise.all([
    getCategorySubmissionsEnabled(),
    getAwardGroupTags(),
    getPageCopy("awards"),
  ]);

  let categories: PublicAwardCategory[] = [];

  if (admin && orgId) {
    const { data } = await admin
      .from("award_categories")
      .select("id, name, slug, description, eligibility, group_tag, sort_order")
      .eq("org_id", orgId)
      .eq("is_open", true)
      .order("sort_order", { ascending: true });

    if (data) {
      categories = data as PublicAwardCategory[];
    }
  }

  const groupedCategories = groupCategoriesByTag(categories, groupTags);

  return (
    <>
      <SiteMenu />
      <main className="flex-1 bg-black text-white selection:bg-[#D50AE7] selection:text-white">
        <Section size="narrow">
          <PageHeader
            eyebrow={pageCopy.eyebrow}
            title={pageCopy.title}
            description={`${awardsSeason.when} · ${awardsSeason.venue ?? "Venue announced soon"} · ${awardsSeason.city}`}
          />
          <p className="text-body-lg text-ink-muted">{pageCopy.description || awardsBody}</p>

          {!org.buckets.concierto && (
            <Card className="mt-8">
              <p className="text-body text-ink-muted">
                {awardsSeason.nominationsStatus}.{" "}
                <Link href="/#notify" className="text-[#a855f7] hover:underline">
                  Sign up on the homepage
                </Link>{" "}
                to get an email the moment voting opens and the show is announced, or get involved
                below.
              </p>
            </Card>
          )}

          <div id="stay-informed" className="mt-9 flex flex-wrap justify-center gap-3">
            <Button href="/awards/nominate">Nominate Now →</Button>
            {categorySubmissionsEnabled ? (
              <Button href="/awards/suggest" variant="glass">
                Submit a Category
              </Button>
            ) : null}
            <Button href="/get-involved/performers" variant="ghost">
              Perform at the Awards
            </Button>
            <Button href="/get-involved/sponsors" variant="ghost">
              Sponsor the Awards
            </Button>
          </div>
        </Section>

        {/* Official Award Categories grouped by canonical tag */}
        <div className="mx-auto max-w-6xl px-6 md:px-10">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#a855f7]/35 to-transparent" />
        </div>

        <Section id="official-categories" size="default" className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 -z-10 h-64 w-[min(780px,95vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.16),transparent_70%)] blur-2xl"
          />

          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-[#a855f7]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
              Official Ballot · {categories.length}{" "}
              {categories.length === 1 ? "Category" : "Categories"}
            </span>
            <h2 className="mt-3 bg-gradient-to-r from-white via-[#d8b4fe] to-[#a855f7] bg-clip-text font-heading text-3xl font-extrabold tracking-tight text-transparent sm:text-5xl">
              Official Award Categories
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-400">
              Recognizing excellence across Denver&apos;s music, visual media, fashion, dance, journalism,
              and community leadership.
            </p>
          </div>

          {groupedCategories.length === 0 ? (
            <div className="relative mx-auto mt-12 max-w-2xl overflow-hidden rounded-card border border-[#a855f7]/25 bg-black/60 p-8 text-center backdrop-blur-xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/60 to-transparent"
              />
              <p className="text-base text-zinc-300">
                The official award categories for the {awardsSeason.edition} are being finalized and will appear
                here shortly.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button href="/awards/nominate">Nominate an Artist →</Button>
                {categorySubmissionsEnabled ? (
                  <Button href="/awards/suggest" variant="glass-ghost">
                    Suggest a Category
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-14 space-y-14">
              {groupedCategories.map((group) => (
                <div key={group.tag} className="space-y-6">
                  {/* Group Tag Section Heading */}
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#a855f7]/35 bg-[#9333ea]/15 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#d8b4fe]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                      {group.tag}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
                      {group.items.length} {group.items.length === 1 ? "Award" : "Awards"}
                    </span>
                    <div
                      aria-hidden="true"
                      className="h-px min-w-[40px] flex-1 bg-gradient-to-r from-[#a855f7]/35 via-white/10 to-transparent"
                    />
                  </div>

                  {/* Category Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((cat) => (
                      <article
                        key={cat.id}
                        className="group relative flex flex-col justify-between overflow-hidden rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-xl transition-all duration-300 hover:border-[#a855f7]/50 hover:bg-white/[0.03] hover:shadow-[0_0_32px_rgba(168,85,247,0.14)]"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/45 to-transparent opacity-60 transition-opacity group-hover:opacity-100"
                        />

                        <div className="space-y-2.5">
                          <h3 className="font-heading text-lg font-semibold tracking-tight text-white transition-colors group-hover:text-[#d8b4fe]">
                            {cat.name}
                          </h3>
                          {cat.description ? (
                            <p className="text-sm font-light leading-relaxed text-zinc-400">
                              {cat.description}
                            </p>
                          ) : null}
                        </div>

                        {cat.eligibility ? (
                          <div className="mt-5 pt-4">
                            <div className="mb-3 h-px w-full bg-gradient-to-r from-white/10 via-white/5 to-transparent" />
                            <p className="font-mono text-[11px] leading-relaxed text-zinc-500">
                              <span className="uppercase tracking-wider text-[#a855f7]">Eligibility: </span>
                              {cat.eligibility}
                            </p>
                          </div>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </div>
              ))}

              {/* Bottom CTA Banner */}
              <div className="relative overflow-hidden rounded-card border border-[#a855f7]/30 bg-black/70 p-8 text-center backdrop-blur-xl sm:p-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D50AE7]/70 to-transparent"
                />
                <h3 className="font-heading text-2xl font-bold text-white">
                  Ready to put Denver&apos;s best on the ballot?
                </h3>
                <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-400">
                  Nominate yourself, a collaborator, a venue, or a community leader making waves across the Mile High
                  creative scene.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button href="/awards/nominate">Start a Nomination →</Button>
                  {categorySubmissionsEnabled ? (
                    <Button href="/awards/suggest" variant="glass-ghost">
                      Submit a Category
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </Section>
      </main>
      <Footer />
    </>
  );
}
