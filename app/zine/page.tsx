import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import ZineCarouselReader from "@/components/zine/ZineCarouselReader";
import type { ZineIssue } from "@/lib/actions/zine";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cultural Zine & Editorial Publications · Denver Spotlight",
  description: "Independent editorial retrospectives, visual essays, and artist chronicles celebrating Denver's cultural ecosystem.",
};

const FALLBACK_ISSUES: ZineIssue[] = [
  {
    id: "ds_zine_01",
    title: "Issue 01: The Cultural Blueprint",
    issueNumber: 1,
    season: "2026 / 2027",
    description: "A 24-page editorial retrospective spotlighting Denver's underground murals, soul cyphers, independent venues, and the creative catalysts defining the Mile High sound.",
    coverUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80",
    kind: "carousel",
    assetUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80",
    pages: [
      "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
    ],
    publishedAt: "2026-12-01T00:00:00Z",
  },
];

export default async function ZinePage() {
  const admin = getSupabaseAdmin();
  let issues: ZineIssue[] = [];

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();

    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.zines) && overrides.zines.length > 0) {
      issues = overrides.zines as ZineIssue[];
    }
  }

  const finalIssues = issues.length > 0 ? issues : FALLBACK_ISSUES;
  const isCuratedFallback = issues.length === 0;

  return (
    <div className="min-h-[100dvh] bg-black text-white selection:bg-purple-500 selection:text-white">
      <SiteMenu />
      <main className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-12 md:px-10">
        <div className="mb-10 space-y-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-[#a855f7]">
            Denver Spotlight Publications
          </span>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-white">
            The Cultural Zine
          </h1>
          <p className="max-w-2xl text-base text-neutral-400 sm:text-lg">
            Independent editorial retrospectives, visual chronicles, and artist essays honoring the people and rooms shaping Denver culture.
          </p>
        </div>

        <ZineCarouselReader issues={finalIssues} isCuratedFallback={isCuratedFallback} />
      </main>
      <Footer />
    </div>
  );
}
