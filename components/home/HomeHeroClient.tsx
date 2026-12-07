"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  Music2,
  Shuffle,
} from "lucide-react";
import ArcList, { type ArcListHandle, type ArcListItem } from "@/components/react-bits/arc-list";
import GlassCoins from "@/components/react-bits/glass-coins";
import CustomCursor from "@/components/react-bits/custom-cursor";
import SubscribeForm from "@/components/forms/SubscribeForm";

export interface HeroGalleryPhoto {
  id: string;
  url: string;
  title: string;
  credit: string;
  location: string;
}

interface HeroActionBase {
  key: string;
  indexNumber: string;
  shortLabel: string;
  title: string;
  wheelSubtitle: string;
  description: string;
  href: string;
  ctaLabel: string;
  eyebrow: string;
  badge?: string;
}

interface HomeHeroClientProps {
  logoUrl: string;
  orgName: string;
  edition: string;
  title: string;
  when: string;
  place: string;
  body: string;
  nominationsStatus: string;
  categorySubmissionsEnabled: boolean;
  galleryPool: HeroGalleryPhoto[];
  hasLiveGallery: boolean;
  stats: {
    openCategories: number;
    nominations: number;
    galleryCount: number;
  };
}

export default function HomeHeroClient({
  logoUrl,
  orgName,
  edition,
  title,
  when,
  place,
  body,
  nominationsStatus,
  categorySubmissionsEnabled,
  galleryPool,
  hasLiveGallery,
  stats,
}: HomeHeroClientProps) {
  const [photoOffset, setPhotoOffset] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const arcRef = useRef<ArcListHandle>(null);

  const actions = useMemo<HeroActionBase[]>(
    () => [
      {
        key: "nominate",
        indexNumber: "01",
        shortLabel: "Nominate",
        title: "Nominate",
        wheelSubtitle: "01 · Start a nomination",
        description:
          "Yourself, your band, your venue, or someone you admire. Every nomination is reviewed the same way.",
        href: "/awards/nominate",
        ctaLabel: "Start a nomination",
        eyebrow: "Nominations",
        badge: stats.openCategories > 0 ? `${stats.openCategories} Open Categories` : "Open Now",
      },
      {
        key: "perform",
        indexNumber: "02",
        shortLabel: "Submit to Perform",
        title: "Submit to Perform",
        wheelSubtitle: "02 · Apply to perform",
        description:
          "Want to play the ceremony? Performers apply through a separate flow: your act, links and availability.",
        href: "/get-involved/performers",
        ctaLabel: "Apply to perform",
        eyebrow: "On Stage",
        badge: "Performers & Acts",
      },
      {
        key: "suggest",
        indexNumber: "03",
        shortLabel: "Submit a Category",
        title: "Submit a Category",
        wheelSubtitle: "03 · Suggest a category",
        description:
          "Think the show is missing an award? Propose a category for the 4th Annual and tell us who it would honor.",
        href: "/awards/suggest",
        ctaLabel: "Suggest a category",
        eyebrow: "Categories",
        badge: categorySubmissionsEnabled ? "Open Now" : "Paused",
      },
    ],
    [categorySubmissionsEnabled, stats.openCategories],
  );

  // Pair each ArcList action with a live photo from the shuffled gallery pool
  const pairedItems = useMemo(() => {
    const poolLen = Math.max(galleryPool.length, 1);
    return actions.map((action, idx) => {
      const photo = galleryPool[(idx + photoOffset) % poolLen];
      return {
        action,
        photo,
        arcItem: {
          title: action.title,
          subtitle: action.wheelSubtitle,
          image: photo?.url,
          alt: photo ? `${photo.title} — ${photo.credit}` : action.title,
          href: action.href,
        } satisfies ArcListItem,
      };
    });
  }, [actions, galleryPool, photoOffset]);

  const arcItems = useMemo(() => pairedItems.map((p) => p.arcItem), [pairedItems]);
  const activeEntry = pairedItems[activeIndex] ?? pairedItems[0];

  const handleShufflePhotos = useCallback(() => {
    if (galleryPool.length <= 1) return;
    setPhotoOffset((prev) => {
      const step = Math.max(1, Math.floor(Math.random() * Math.max(1, galleryPool.length - 1)));
      return (prev + step) % galleryPool.length;
    });
  }, [galleryPool.length]);

  return (
    <div className="relative bg-black text-white">
      <CustomCursor
        circleSize={42}
        dotSize={7}
        circleColor="rgba(213, 10, 231, 0.85)"
        dotColor="#f5d0fe"
        circleStiffness={190}
        circleDamping={22}
        elastic
      />

      {/* =====================================================================
          HERO STAGE (Glass Coins WebGL2 Backdrop + Masthead + Interactive Hub)
      ====================================================================== */}
      <section className="relative isolate overflow-hidden border-b border-white/10">
        {/* Background Refractive Glass Coins Layer */}
        <div className="pointer-events-none absolute inset-0 -z-20">
          <div className="pointer-events-auto h-full w-full">
            <GlassCoins
              className="h-full w-full"
              pattern="vortex"
              colors={["#9333ea", "#f5d0fe"]}
              backgroundColor="#000000"
              count={14}
              size={0.23}
              spacing={1.2}
              speed={0.48}
              glow={0.95}
              intensity={1.08}
              dispersion={0.92}
              frost={0.07}
              interactive
            />
          </div>
        </div>

        {/* Contrast Vignettes & Edge Scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/78 via-black/52 to-black"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_75%_35%,rgba(213,10,231,0.14),transparent_55%)]"
        />

        {/* Editorial Masthead */}
        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-10 pt-14 text-center sm:px-8 md:pt-20">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Image
              src={logoUrl}
              alt={orgName}
              width={176}
              height={96}
              priority
              className="h-12 w-auto object-contain sm:h-14"
            />
            <span className="h-5 w-px bg-purple-500/40" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-[0.24em] text-[#d8b4fe]">
              The {edition} · {when}
            </span>
          </div>

          <h1 className="mt-6 font-impact text-[clamp(2.75rem,8vw,6.25rem)] uppercase leading-[0.92] tracking-[0.015em] text-white drop-shadow-[0_10px_35px_rgba(0,0,0,0.85)]">
            <span className="ds-sweep">{title}</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            {body}
          </p>

          {/* Telemetry Glass Pill Strip */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 font-mono text-[11px] uppercase tracking-wider text-neutral-300">
            <span className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl">
              {place}
            </span>
            {stats.openCategories > 0 ? (
              <span className="rounded-full border border-purple-400/35 bg-purple-500/15 px-3.5 py-1 text-[#f5d0fe] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
                {stats.openCategories} Live Categories
              </span>
            ) : null}
            {stats.galleryCount > 0 ? (
              <span className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-purple-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl">
                {stats.galleryCount} Gallery Frames
              </span>
            ) : null}
            {stats.nominations > 0 ? (
              <span className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl">
                {stats.nominations.toLocaleString()} Nominations Logged
              </span>
            ) : null}
          </div>
        </div>

        {/* ===================================================================
            AWARDS INTERACTIVE HUB (3 Pathways on Horizontal Glass Pill Bar + ArcList)
        ==================================================================== */}
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-8">
          {/* Header + Single-Row Horizontal Pathway Bubbles */}
          <div className="mb-8 flex flex-col items-center gap-5 text-center">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D50AE7]/40 bg-[#D50AE7]/10 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f5d0fe] backdrop-blur-xl">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                Take Part in the Awards
              </div>
              <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Nominate, Submit to Perform, or Submit a Category
              </h2>
              <p className="text-sm leading-relaxed text-neutral-300">
                Choose one of the three official Season 04 pathways below — every nomination,
                performer application, and category proposal is reviewed by the committee.
              </p>
            </div>

            {/* Single Horizontal Row of Pathway Pills (Never wraps 1-over-2) */}
            <div
              role="tablist"
              aria-label="Awards pathways"
              className="inline-flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-white/[0.04] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
            >
              {pairedItems.map((entry, idx) => (
                <button
                  key={entry.action.key}
                  type="button"
                  role="tab"
                  aria-selected={activeIndex === idx}
                  onClick={() => arcRef.current?.goTo(idx)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition sm:px-5 ${
                    activeIndex === idx
                      ? "border border-[#D50AE7]/70 bg-gradient-to-r from-[#9333ea]/80 to-[#D50AE7]/80 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_24px_rgba(213,10,231,0.45)]"
                      : "border border-transparent text-neutral-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="mr-1.5 opacity-75">{entry.action.indexNumber}</span>
                  <span>· {entry.action.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Stage Glass Frame */}
          <div className="relative overflow-hidden rounded-[30px] border border-white/15 bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_32px_120px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
            {/* Subtle top glass specular reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f5d0fe]/55 to-transparent"
            />

            {/* Inner Stage Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/35 px-5 py-4 sm:px-8">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#D50AE7] shadow-[0_0_12px_#D50AE7]" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-200">
                  Scroll, Drag or Click Any Option to Enter
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="hidden rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-purple-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-md sm:inline-block">
                  {hasLiveGallery ? "Live Gallery Feed" : "Curated Archive Feed"}
                </span>
                <button
                  type="button"
                  onClick={handleShufflePhotos}
                  aria-label="Shuffle live gallery photos"
                  title="Swap live gallery photos"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 font-mono text-[10px] uppercase tracking-wider text-neutral-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition hover:border-[#D50AE7]/70 hover:bg-white/[0.1] hover:text-white"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#D50AE7]" />
                  <span className="hidden sm:inline">Shuffle</span>
                </button>
                <button
                  type="button"
                  onClick={() => arcRef.current?.previous()}
                  aria-label="Previous option"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition hover:border-purple-400 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => arcRef.current?.next()}
                  aria-label="Next option"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition hover:border-purple-400 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Kinetic ArcList Canvas — Large Feature Photo + Generous Vertical Spacing (3 Options Only) */}
            <div className="h-[540px] w-full bg-black/40 sm:h-[600px]">
              <ArcList
                ref={arcRef}
                items={arcItems}
                orientation="auto"
                imageSide="left"
                curve={0.4}
                spacing={132}
                gap={88}
                visible={3}
                fade={0.72}
                shrink={0.18}
                blur={0.2}
                fontSize={40}
                fontWeight={700}
                backgroundColor="transparent"
                textColor="rgba(216, 180, 254, 0.36)"
                activeColor="#ffffff"
                indicator
                subtitles
                autoplay
                interval={6}
                pauseOnHover
                loop
                wheel
                draggable
                imageWidth={500}
                imageAspect={1.15}
                imageRadius={22}
                transition="blur"
                onChange={(idx) => setActiveIndex(idx)}
                className="h-full w-full"
              />
            </div>

            {/* Sleek Liquid-Glass Number & Option Breakdown Dock */}
            {activeEntry ? (
              <div className="relative overflow-hidden border-t border-white/15 bg-gradient-to-r from-purple-950/30 via-white/[0.045] to-white/[0.025] px-5 py-6 backdrop-blur-2xl sm:px-8">
                {/* Specular hairline highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D50AE7]/55 to-transparent"
                />

                <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 max-w-2xl items-start gap-4">
                    {/* Frosted Glass Number Chip */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D50AE7]/45 bg-gradient-to-br from-[#D50AE7]/25 via-purple-500/15 to-white/[0.04] font-mono text-sm font-bold text-[#f5d0fe] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_24px_rgba(213,10,231,0.28)] backdrop-blur-xl">
                      {activeEntry.action.indexNumber}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f5d0fe]">
                          {activeEntry.action.eyebrow}
                        </span>
                        {activeEntry.action.badge ? (
                          <span className="rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-purple-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md">
                            {activeEntry.action.badge}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm leading-relaxed text-neutral-200">
                        {activeEntry.action.description}
                      </p>
                      <p className="truncate font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                        Frame · <span className="text-neutral-200">{activeEntry.photo?.title}</span>{" "}
                        <span className="text-neutral-500">/ {activeEntry.photo?.credit}</span>
                      </p>
                    </div>
                  </div>

                  <Link
                    href={activeEntry.action.href}
                    className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[#f5d0fe]/30 bg-gradient-to-r from-[#9333ea] to-[#D50AE7] px-7 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_0_32px_rgba(213,10,231,0.48)] transition hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
                  >
                    {activeEntry.action.ctaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BELOW THE FOLD: LIQUID-GLASS ECOSYSTEM BENTO & NOTIFY CARD
      ====================================================================== */}
      <section className="relative isolate overflow-hidden py-20">
        {/* Soft ambient violet refraction behind the glass cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 -z-10 h-80 w-80 rounded-full bg-[#9333ea]/18 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/4 -z-10 h-96 w-96 rounded-full bg-[#D50AE7]/14 blur-[130px]"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#d8b4fe]">
                Inside the Denver Spotlight Ecosystem
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Explore Editions, Sound &amp; Visual Archives
              </h2>
            </div>
            <Link
              href="/get-involved/sponsors"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-purple-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl transition hover:border-[#D50AE7]/60 hover:bg-white/[0.08] hover:text-white"
            >
              Partner &amp; Sponsor Season 04
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                href: "/zine",
                num: "01",
                title: "Cultural Zine",
                desc: "Flip through our interactive 3D digital magazine issues, editorial spreads & features.",
                Icon: BookOpen,
              },
              {
                href: "/gallery",
                num: "02",
                title: "3D Event Gallery",
                desc: "Orbit ceremony portraits, red carpet frames & Connects nights in our interactive globe.",
                Icon: Globe,
              },
              {
                href: "/playlists",
                num: "03",
                title: "Spotlight Playlists",
                desc: "Stream curated Denver Spotify rotations and submit your tracks to be featured.",
                Icon: Music2,
              },
              {
                href: "/donate",
                num: "04",
                title: "Support the Culture",
                desc: "Back independent Denver artists, production grants, and community showcases directly.",
                Icon: Heart,
              },
            ].map(({ href, num, title: cardTitle, desc, Icon }) => (
              <Link
                key={href}
                href={href}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-white/[0.035] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-[#D50AE7]/55 hover:bg-white/[0.065] hover:shadow-[inset_0_1px_0_rgba(245,208,254,0.24),0_24px_60px_rgba(147,51,234,0.22)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-60 transition group-hover:via-[#D50AE7]/80 group-hover:opacity-100"
                />
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] text-[#f5d0fe] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl transition group-hover:border-[#D50AE7]/50 group-hover:bg-[#D50AE7]/20">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] tracking-widest text-neutral-500 group-hover:text-purple-300">
                        {num}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D50AE7]" />
                    </div>
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-bold text-white">{cardTitle}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-300/80">{desc}</p>
                </div>
              </Link>
            ))}
          </div>

          {/* Sleek Frosted-Glass Notify Me Card */}
          <div
            id="notify"
            className="relative mt-12 overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-purple-500/[0.12] via-white/[0.04] to-white/[0.02] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_28px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:p-9"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f5d0fe]/50 to-transparent"
            />
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#f5d0fe] backdrop-blur-md">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                  {nominationsStatus}
                </p>
                <h3 className="mt-3 font-heading text-xl font-bold text-white sm:text-2xl">
                  Stay Locked In for Season 04 Announcements
                </h3>
                <p className="mt-2 text-sm text-neutral-300/85">
                  Get first access to ceremony dates, venue reveals, finalists, and early-bird tickets.
                </p>
              </div>
              <div className="lg:col-span-6">
                <SubscribeForm />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
