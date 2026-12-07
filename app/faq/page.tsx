import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, HelpCircle, MessageSquare } from "lucide-react";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import FaqAccordion from "@/components/ui/FaqAccordion";
import { org } from "@/config/organization";
import { getAboutCmsData, type FaqCmsItem } from "@/lib/actions/about-cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `FAQ · ${org.name}`,
  description: `Frequently asked questions about ${org.name} events, awards, nominations, and getting involved.`,
};

function groupFaqsByCategory(items: FaqCmsItem[]): { category: string; items: FaqCmsItem[] }[] {
  const groups = new Map<string, FaqCmsItem[]>();
  for (const item of items) {
    const key = item.category?.trim() || "General";
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  return Array.from(groups.entries()).map(([category, groupItems]) => ({
    category,
    items: groupItems,
  }));
}

export default async function FaqPage() {
  const { faqItems } = await getAboutCmsData();
  const hasCategories = faqItems.some((item) => Boolean(item.category?.trim()));
  const grouped = hasCategories ? groupFaqsByCategory(faqItems) : [];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />

      <main className="relative flex-1 overflow-hidden">
        {/* Ambient cosmic backdrop glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-[#a855f7]/14 blur-[150px]"
          aria-hidden="true"
        />

        {/* Header */}
        <section className="px-4 pb-10 pt-12 sm:px-6 sm:pb-12 sm:pt-16 md:px-10 md:pt-24">
          <div className="mx-auto max-w-4xl">
            <nav aria-label="Breadcrumb" className="mb-8">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-zinc-400 transition hover:text-[#d8b4fe]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to About</span>
              </Link>
            </nav>

            <div className="text-center">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-white/10 via-[#a855f7]/25 to-white/10 px-4 py-1.5 backdrop-blur-xl">
                <HelpCircle className="h-3.5 w-3.5 text-[#d8b4fe]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-[#d8b4fe]">
                  {org.name} · Answers
                </span>
              </div>

              <h1 className="mt-5 bg-gradient-to-r from-white via-[#a855f7] to-white bg-clip-text text-4xl font-light tracking-tight text-transparent sm:text-5xl md:text-6xl">
                Frequently Asked Questions
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base font-light leading-relaxed text-zinc-400 sm:text-lg">
                Everything you need to know about attending {org.name} events, performing,
                nominating for the Awards, and partnering with our community.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ Accordions */}
        <section className="px-4 pb-16 sm:px-6 sm:pb-20 md:px-10">
          <div className="mx-auto max-w-4xl space-y-10">
            {faqItems.length === 0 ? (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.05] via-black/60 to-transparent px-8 py-14 text-center backdrop-blur-xl">
                <div
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
                  aria-hidden="true"
                />
                <p className="text-lg font-light text-white">No FAQ entries published yet.</p>
                <p className="mt-2 text-sm font-light text-zinc-400">
                  Have a question right now? Reach out directly and our team will help.
                </p>
              </div>
            ) : hasCategories ? (
              grouped.map((group) => (
                <div
                  key={group.category}
                  className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.04] via-black/45 to-transparent p-6 backdrop-blur-xl sm:p-8"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/55 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
                    <h2 className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#d8b4fe] sm:tracking-[0.26em]">
                      {group.category}
                    </h2>
                    <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                      {group.items.length} {group.items.length === 1 ? "question" : "questions"}
                    </span>
                  </div>
                  <FaqAccordion
                    items={group.items.map((item) => ({ q: item.question, a: item.answer }))}
                  />
                </div>
              ))
            ) : (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.04] via-black/45 to-transparent p-6 backdrop-blur-xl sm:p-8">
                <div
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#a855f7]/55 to-transparent"
                  aria-hidden="true"
                />
                <FaqAccordion
                  items={faqItems.map((item) => ({ q: item.question, a: item.answer }))}
                />
              </div>
            )}

            {/* Contact & About CTA */}
            <div className="pt-8 text-center">
              <div
                className="mx-auto mb-12 h-px w-full max-w-lg bg-gradient-to-r from-transparent via-[#a855f7]/50 to-transparent"
                aria-hidden="true"
              />
              <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                <MessageSquare className="h-3.5 w-3.5 text-[#a855f7]" aria-hidden="true" />
                Still Have a Question?
              </p>
              <h2 className="mt-2 text-2xl font-light tracking-tight text-white sm:text-3xl">
                We&apos;re Here to Help
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm font-light leading-relaxed text-zinc-400">
                Reach out for press, sponsorship, event inquiries, or anything not covered above.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/contact"
                  className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-white/15 via-[#a855f7]/40 to-white/15 px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-xl transition-all duration-300 hover:shadow-[0_0_28px_rgba(213,10,231,0.45)] sm:w-auto"
                >
                  <span
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">Contact Us</span>
                  <ArrowRight className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#d8b4fe] backdrop-blur-xl transition-all duration-300 hover:bg-[#9333ea]/25 hover:text-white sm:w-auto"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>About {org.name}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
