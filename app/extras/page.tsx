import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Section from "@/components/ui/Section";
import PageHeader from "@/components/ui/PageHeader";
import LinkCard from "@/components/ui/LinkCard";
import { org } from "@/config/organization";

export const metadata: Metadata = {
  title: "Extras",
  description: `More from ${org.name}.`,
};

/**
 * Hub for the menu's "Extras" group (AGENTS.awards L3). Pages park here until
 * they're sorted into the main IA. Driven entirely by org.nav, so moving a
 * page out of Extras is a one-line config change.
 */
const extras = org.nav.find((n) => n.href === "/extras")?.children ?? [];
const live = extras.filter((i) => !i.href.startsWith("/wf"));
const previews = extras.filter((i) => i.href.startsWith("/wf"));

export default function ExtrasPage() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Section size="narrow">
          <PageHeader eyebrow="More" title="Extras" description={`More from ${org.name}.`} />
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
