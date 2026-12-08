import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import LinkCard from "@/components/ui/LinkCard";
import { org } from "@/config/organization";
import { getPageCopy } from "@/lib/actions/page-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Extras",
  description: `More from ${org.name}.`,
};

/**
 * Hub for the menu's "Extras" group (AGENTS.awards L3). Pages park here until
 * they're sorted into the main IA. Driven entirely by org.nav, so moving a
 * page out of Extras is a one-line config change. The `preview` flag (not a
 * route is a real page) is read directly here — not via `visibleNav()` —
 * because this page wants to *show* previews locally, under their own
 * heading, rather than hide them.
 */
const SHOW_PREVIEWS = process.env.NODE_ENV !== "production";
const extras = org.nav.find((n) => n.href === "/extras")?.children ?? [];
const live = extras.filter((i) => !i.preview);
const previews = SHOW_PREVIEWS ? extras.filter((i) => i.preview) : [];

export default async function ExtrasPage() {
  const pageCopy = await getPageCopy("extras");
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader
            eyebrow={pageCopy.eyebrow}
            title={pageCopy.title}
            description={pageCopy.description}
          />
          <div className="mb-8 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-purple-500/40 bg-gradient-to-br from-purple-950/40 via-neutral-950 to-black p-6 backdrop-blur-md">
              <div className="space-y-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#a855f7]">
                  Featured Publication
                </span>
                <h2 className="font-heading text-2xl font-bold text-white">
                  Denver Spotlight Cultural Zine
                </h2>
                <p className="text-sm text-neutral-300">
                  Flip through our interactive 3D digital zine issues, artist photo essays, and cultural retrospectives.
                </p>
              </div>
              <div>
                <a
                  href="/zine"
                  className="inline-flex items-center gap-2 rounded-full border border-purple-500 bg-purple-600 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] transition hover:bg-purple-500"
                >
                  Open Digital Flipbook &rarr;
                </a>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#D50AE7]/40 bg-gradient-to-br from-[#D50AE7]/15 via-neutral-950 to-black p-6 backdrop-blur-md">
              <div className="space-y-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#d8b4fe]">
                  Spotlight Audio
                </span>
                <h2 className="font-heading text-2xl font-bold text-white">
                  Spotlight Spotify Playlists
                </h2>
                <p className="text-sm text-neutral-300">
                  Stream Denver&apos;s creative pulse and submit your music to be featured on our official curated rotations.
                </p>
              </div>
              <div>
                <a
                  href="/playlists"
                  className="inline-flex items-center gap-2 rounded-full border border-[#D50AE7] bg-[#D50AE7]/20 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#D50AE7]"
                >
                  Listen &amp; Submit Music &rarr;
                </a>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {live.map((item) => (
              <LinkCard key={item.href} href={item.href} title={item.label} body="" cta="Open →" />
            ))}
          </div>

          {previews.length > 0 && (
            <>
              <h2 className="mt-14 font-mono text-xs uppercase tracking-[0.2em] text-ink-muted">
                Coming for awards season · wireframe previews
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {previews.map((item) => (
                  <LinkCard key={item.href} href={item.href} title={item.label} body="" cta="Preview →" />
                ))}
              </div>
            </>
          )}
        </Section>
      </main>
      <Footer />
    </>
  );
}
