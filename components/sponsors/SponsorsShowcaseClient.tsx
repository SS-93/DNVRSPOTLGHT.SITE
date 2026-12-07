"use client";

import { useMemo } from "react";
import { ExternalLink, Sparkles } from "lucide-react";
import CustomCursor from "@/components/react-bits/custom-cursor";
import {
  SPONSOR_TIER_LABELS,
  SPONSOR_TIER_ORDER,
  type SponsorItem,
} from "@/lib/sponsors-config";

function safeDomId(id: string) {
  return `sponsor-card-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export default function SponsorsShowcaseClient({
  sponsors,
  hasDeckLink,
}: {
  sponsors: SponsorItem[];
  hasDeckLink: boolean;
}) {
  const activeSponsors = useMemo(() => sponsors.filter((s) => s.active), [sponsors]);

  const groupedSponsors = useMemo(
    () =>
      SPONSOR_TIER_ORDER.map((tier) => ({
        tier,
        label: SPONSOR_TIER_LABELS[tier],
        items: activeSponsors.filter((s) => s.tier === tier),
      })).filter((g) => g.items.length > 0),
    [activeSponsors],
  );

  // Dynamically build CustomCursor targets & hover-reveal images directly from Sponsors CRM
  const { targets, images } = useMemo(() => {
    const t: string[] = [];
    const img: (string | undefined)[] = [];

    for (const sp of activeSponsors) {
      t.push(`#${safeDomId(sp.id)}`);
      // Prefer uploaded featured banner media for rich hover preview, falling back to logo
      img.push(sp.bannerUrl || sp.logoUrl || undefined);
    }

    if (hasDeckLink) {
      t.push("#sponsor-deck-cta");
      img.push(undefined);
    }

    return { targets: t, images: img };
  }, [activeSponsors, hasDeckLink]);

  return (
    <>
      <CustomCursor
        targets={targets}
        images={images}
        circleSize={44}
        dotSize={7}
        circleColor="rgba(213, 10, 231, 0.9)"
        dotColor="#f5d0fe"
        circleStiffness={190}
        circleDamping={22}
        targetPadding={10}
        imageScale={0.92}
        imageAnimationDuration={0.45}
        imageClassName="object-cover shadow-[0_20px_60px_rgba(0,0,0,0.75)] ring-1 ring-[#D50AE7]/50"
        elastic
      />

      {groupedSponsors.length > 0 ? (
        <div className="space-y-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/35 bg-purple-950/35 px-3.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f5d0fe] sm:tracking-[0.2em]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D50AE7]" />
              <span>
                Official Partners
                <span className="hidden sm:inline"> · Hover Cards for Featured Media</span>
              </span>
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              {activeSponsors.length} Active {activeSponsors.length === 1 ? "Partner" : "Partners"}
            </span>
          </div>

          {groupedSponsors.map((group) => (
            <div key={group.tier} className="space-y-5">
              <div className="flex items-center gap-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#d8b4fe]">
                  {group.label}s
                </h2>
                <div className="h-px flex-1 bg-gradient-to-r from-[#a855f7]/45 via-white/10 to-transparent" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((sp) => {
                  const cardId = safeDomId(sp.id);
                  const cardInner = (
                    <div
                      id={cardId}
                      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-950/85 backdrop-blur-xl transition duration-300 hover:border-[#D50AE7]/70 hover:shadow-[0_0_32px_rgba(213,10,231,0.22)]"
                    >
                      {sp.bannerUrl ? (
                        <div className="aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sp.bannerUrl}
                            alt={sp.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        </div>
                      ) : null}

                      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                        <div className="flex items-center gap-3.5">
                          {sp.logoUrl ? (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black p-2">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sp.logoUrl}
                                alt={`${sp.name} logo`}
                                className="h-full w-full object-contain"
                              />
                            </div>
                          ) : null}
                          <div className="min-w-0">
                            <h3 className="truncate font-heading text-lg font-bold text-white">
                              {sp.name}
                            </h3>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#a855f7]">
                              {group.label}
                            </span>
                          </div>
                        </div>

                        {sp.description ? (
                          <p className="text-xs leading-relaxed text-neutral-400">
                            {sp.description}
                          </p>
                        ) : null}

                        {sp.websiteUrl ? (
                          <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] uppercase tracking-widest text-purple-300">
                            <span>Visit Partner</span>
                            <ExternalLink className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );

                  return sp.websiteUrl ? (
                    <a
                      key={sp.id}
                      href={sp.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block h-full"
                    >
                      {cardInner}
                    </a>
                  ) : (
                    <div key={sp.id} className="h-full">
                      {cardInner}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
