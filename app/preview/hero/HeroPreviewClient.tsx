"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Film,
  Globe,
  Heart,
  Music2,
  Shuffle,
  Sparkles,
  Wand2,
} from "lucide-react";
import ArcList, { type ArcListHandle, type ArcListItem } from "@/components/react-bits/arc-list";
import BendingMarquee from "@/components/react-bits/bending-marquee";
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

type StageMode = "coins" | "reel" | "minimal";

interface HeroActionBase {
  key: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  href: string;
  ctaLabel: string;
  eyebrow: string;
  badge?: string;
}

interface HeroPreviewClientProps {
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

export default function HeroPreviewClient({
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
}: HeroPreviewClientProps) {
  const [stageMode, setStageMode] = useState<StageMode>("coins");
  const [photoOffset, setPhotoOffset] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const arcRef = useRef<ArcListHandle>(null);

  const actions = useMemo<HeroActionBase[]>(
    () => [
      {
        key: "nominate",
        shortLabel: "Nominate",
        title: "Nominate an Artist",
        subtitle: "Put Denver talent on the Season 04 ballot",
        href: "/awards/nominate",
        ctaLabel: "Open Nominations",
        eyebrow: "01 · Official Ballot",
        badge: stats.openCategories > 0 ? `${stats.openCategories} Open Categories` : "Open Now",
      },
      {
        key: "perform",
        shortLabel: "Submit to Perform",
        title: "Submit to Perform",
        subtitle: "Apply for the Ceremony & Connects stage",
        href: "/get-involved/performers",
        ctaLabel: "Apply to Perform",
        eyebrow: "02 · Live Stage",
        badge: "Artists & DJs",
      },
      {
        key: "recommend",
        shortLabel: "Recommend Categories",
        title: "Recommend a Category",
        subtitle: categorySubmissionsEnabled
          ? "Propose a new discipline or community honor"
          : "Category suggestions · manage anytime in Backstage",
        href: "/awards/suggest",
        ctaLabel: "Recommend a Category",
        eyebrow: "03 · Shape the Ballot",
        badge: categorySubmissionsEnabled ? "Open Now" : "Paused",
      },
      {
        key: "awards",
        shortLabel: "Explore Awards",
        title: "Explore the Awards",
        subtitle: "Timeline, voting rounds & ceremony details",
        href: "/events/awards",
        ctaLabel: "View Ceremony Details",
        eyebrow: "04 · The Ceremony",
        badge: when,
      },
      {
        key: "hall-of-fame",
        shortLabel: "Hall of Fame",
        title: "Hall of Fame",
        subtitle: "3D Passage archive & early-access list",
        href: "/awards/hall-of-fame",
        ctaLabel: "Enter Hall of Fame",
        eyebrow: "05 · Legacy Archive",
        badge: "3D Passage",
      },
    ],
    [categorySubmissionsEnabled, stats.openCategories, when],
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
          subtitle: action.subtitle,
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

  const marqueeItems = useMemo(
    () => [
      "NOMINATE AN ARTIST",
      "SUBMIT TO PERFORM",
      "RECOMMEND A CATEGORY",
      "SEASON 04 AWARDS",
    ],
    [],
  );

  const marqueeRoutes = useMemo(
    () => ({
      "NOMINATE AN ARTIST": "/awards/nominate",
      "SUBMIT TO PERFORM": "/get-involved/performers",
      "RECOMMEND A CATEGORY": "/awards/suggest",
      "SEASON 04 AWARDS": "/events/awards",
    }),
    [],
  );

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
          CINEMA STAGE HERO (Glass Coins WebGL2 Backdrop + Masthead)
      ====================================================================== */}
      <section className="relative isolate overflow-hidden border-b border-purple-500/20">
        {/* Background Stage Layer */}
        <div className="pointer-events-none absolute inset-0 -z-20">
          {stageMode === "coins" ? (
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
          ) : stageMode === "reel" ? (
            <video
              autoPlay
              loop
              muted
              playsInline
              poster="/videos/hero-poster.jpg"
              className="h-full w-full object-cover opacity-55"
            >
              <source src="/videos/hero-loop.mp4" type="video/mp4" />
            </video>
          ) : (
            <div className="h-full w-full bg-black">
              <div className="absolute left-1/2 top-0 h-[78%] w-[min(960px,140vw)] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(213,10,231,0.28)_0%,rgba(147,51,234,0.12)_42%,transparent_72%)] [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />
            </div>
          )}
        </div>

        {/* Contrast Vignettes & Edge Scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/80 via-black/55 to-black"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_75%_35%,rgba(213,10,231,0.14),transparent_55%)]"
        />

        {/* Floating Top Preview Control Deck */}
        <div className="relative z-20 mx-auto max-w-7xl px-4 pt-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/30 bg-black/75 px-4 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D50AE7]/50 bg-[#D50AE7]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#f5d0fe]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D50AE7]" />
                Hero Redesign Preview
              </span>
              <span className="hidden text-xs text-neutral-400 sm:inline">
                Live homepage <code className="text-purple-300">/</code> is untouched
              </span>
            </div>

            {/* Stage Switcher + Photo Shuffler */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Hero backdrop preview mode"
                className="inline-flex items-center rounded-full border border-white/10 bg-neutral-950/90 p-0.5 font-mono text-[10px] uppercase tracking-wider"
              >
                <button
                  type="button"
                  onClick={() => setStageMode("coins")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition ${
                    stageMode === "coins"
                      ? "bg-[#9333ea] text-white shadow-[0_0_16px_rgba(147,51,234,0.6)]"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  Glass Coins
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode("reel")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition ${
                    stageMode === "reel"
                      ? "bg-[#9333ea] text-white shadow-[0_0_16px_rgba(147,51,234,0.6)]"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <Film className="h-3 w-3" />
                  Motion Reel
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode("minimal")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition ${
                    stageMode === "minimal"
                      ? "bg-[#9333ea] text-white shadow-[0_0_16px_rgba(147,51,234,0.6)]"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <Wand2 className="h-3 w-3" />
                  Noir Beam
                </button>
              </div>

              <button
                type="button"
                onClick={handleShufflePhotos}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-950/40 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-200 transition hover:border-[#D50AE7] hover:bg-purple-900/50 hover:text-white"
              >
                <Shuffle className="h-3 w-3 text-[#D50AE7]" />
                Swap Gallery Photos
              </button>

              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-300 transition hover:border-purple-400 hover:text-white"
              >
                <ArrowLeft className="h-3 w-3" />
                Live Site
              </Link>
            </div>
          </div>
        </div>

        {/* Editorial Masthead */}
        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-10 pt-12 text-center sm:px-8 md:pt-16">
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

          <h1 className="mt-6 font-impact text-[clamp(2.75rem,8vw,6rem)] uppercase leading-[0.92] tracking-[0.015em] text-white drop-shadow-[0_10px_35px_rgba(0,0,0,0.85)]">
            <span className="ds-sweep">{title}</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            {body}
          </p>

          {/* Telemetry Pill Strip */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 font-mono text-[11px] uppercase tracking-wider text-neutral-300">
            <span className="rounded-full border border-white/10 bg-black/70 px-3.5 py-1 backdrop-blur-md">
              {place}
            </span>
            {stats.openCategories > 0 ? (
              <span className="rounded-full border border-purple-500/35 bg-purple-950/40 px-3.5 py-1 text-[#f5d0fe] backdrop-blur-md">
                {stats.openCategories} Live Categories
              </span>
            ) : null}
            {stats.galleryCount > 0 ? (
              <span className="rounded-full border border-purple-500/35 bg-black/70 px-3.5 py-1 text-purple-200 backdrop-blur-md">
                {stats.galleryCount} Gallery Frames
              </span>
            ) : null}
            {stats.nominations > 0 ? (
              <span className="rounded-full border border-white/10 bg-black/70 px-3.5 py-1 text-neutral-300 backdrop-blur-md">
                {stats.nominations.toLocaleString()} Nominations Logged
              </span>
            ) : null}
          </div>
        </div>

        {/* ===================================================================
            BENDING MARQUEE RIBBON — SIGNIFIES THE INTERACTIVE AWARDS STAGE
        ==================================================================== */}
        <div className="relative z-10 w-full border-y border-purple-500/25 bg-black/60 backdrop-blur-md">
          <div className="h-[112px] w-full sm:h-[126px]">
            <BendingMarquee
              items={marqueeItems}
              itemRoutes={marqueeRoutes}
              separator="✦"
              panelWidth={520}
              panelHeight={110}
              bend={44}
              depth={-150}
              perspective={820}
              speed={18}
              rows={1}
              itemGap={34}
              bandPadding={16}
              fontSize={22}
              fontWeight={700}
              letterSpacing={2}
              color="#f5d0fe"
              bandColor="rgba(22, 6, 36, 0.92)"
              markSway={16}
              pauseOnHover
            />
          </div>
        </div>

        {/* ===================================================================
            DEFINED AWARDS INTERACTIVE SECTION (ArcList Card Wheel Carousel)
        ==================================================================== */}
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-8">
          {/* Clear Section Definition Header */}
          <div className="mb-8 flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D50AE7]/40 bg-[#D50AE7]/10 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f5d0fe]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                Awards Interactive Hub · Public Participation
              </div>
              <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Nominate, Perform, or Recommend a Category
              </h2>
              <p className="text-sm leading-relaxed text-neutral-300">
                Use the interactive carousel below or select a pathway directly to nominate Denver artists,
                submit to perform live, or propose a new award category for Season 04.
              </p>
            </div>

            {/* Obvious Direct Pathway Switcher Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {pairedItems.map((entry, idx) => (
                <button
                  key={entry.action.key}
                  type="button"
                  onClick={() => arcRef.current?.goTo(idx)}
                  className={`cursor-pointer rounded-full border px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition ${
                    activeIndex === idx
                      ? "border-[#D50AE7] bg-[#D50AE7]/25 text-white shadow-[0_0_20px_rgba(213,10,231,0.35)]"
                      : "border-white/15 bg-black/70 text-neutral-300 hover:border-purple-400/60 hover:text-white"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")} · {entry.action.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Stage Frame */}
          <div className="overflow-hidden rounded-[28px] border border-purple-500/35 bg-black/78 shadow-[0_32px_120px_rgba(0,0,0,0.9)] backdrop-blur-xl">
            {/* Inner Stage Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-8">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#D50AE7] shadow-[0_0_12px_#D50AE7]" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-200">
                  Scroll, Drag or Click Any Option to Enter
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="hidden rounded-full border border-purple-500/30 bg-purple-950/35 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-purple-200 sm:inline-block">
                  {hasLiveGallery ? "Live Gallery Feed" : "Curated Archive Feed"}
                </span>
                <button
                  type="button"
                  onClick={handleShufflePhotos}
                  aria-label="Shuffle live gallery photos"
                  title="Swap live gallery photos"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 font-mono text-[10px] uppercase tracking-wider text-neutral-200 transition hover:border-[#D50AE7] hover:text-white"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#D50AE7]" />
                  <span className="hidden sm:inline">Shuffle</span>
                </button>
                <button
                  type="button"
                  onClick={() => arcRef.current?.previous()}
                  aria-label="Previous option"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-300 transition hover:border-purple-400 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => arcRef.current?.next()}
                  aria-label="Next option"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-300 transition hover:border-purple-400 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Kinetic ArcList Canvas — Large Feature Photo + Generous Vertical Spacing */}
            <div className="h-[560px] w-full sm:h-[620px]">
              <ArcList
                ref={arcRef}
                items={arcItems}
                orientation="auto"
                imageSide="left"
                curve={0.44}
                spacing={118}
                gap={84}
                visible={5}
                fade={0.76}
                shrink={0.22}
                blur={0.25}
                fontSize={36}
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

            {/* Active Action Dock */}
            {activeEntry ? (
              <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 bg-gradient-to-r from-purple-950/40 via-black/90 to-black/90 px-5 py-5 sm:flex-row sm:items-center sm:px-8">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D50AE7]">
                      {activeEntry.action.eyebrow}
                    </span>
                    {activeEntry.action.badge ? (
                      <span className="rounded-full border border-purple-500/40 bg-purple-950/50 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-purple-200">
                        {activeEntry.action.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-neutral-400">
                    Featured Photo:{" "}
                    <span className="text-neutral-200">{activeEntry.photo?.title}</span>{" "}
                    <span className="text-neutral-500">· {activeEntry.photo?.credit}</span>
                  </p>
                </div>

                <Link
                  href={activeEntry.action.href}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] to-[#D50AE7] px-7 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[0_0_30px_rgba(213,10,231,0.45)] transition hover:brightness-110 sm:w-auto"
                >
                  {activeEntry.action.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BELOW THE FOLD: EDITORIAL MEDIA BENTO STRIP
      ====================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#a855f7]">
              Inside the Denver Spotlight Ecosystem
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Explore Editions, Sound &amp; Visual Archives
            </h2>
          </div>
          <Link
            href="/get-involved/sponsors"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-purple-300 transition hover:text-white"
          >
            Partner &amp; Sponsor Season 04
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/zine"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/90 p-5 transition hover:border-[#D50AE7]/60 hover:bg-purple-950/20"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-950/50 text-[#d8b4fe]">
                <BookOpen className="h-5 w-5" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D50AE7]" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-white">Cultural Zine</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              Flip through our interactive 3D digital magazine issues, editorial spreads &amp; features.
            </p>
          </Link>

          <Link
            href="/gallery"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/90 p-5 transition hover:border-[#D50AE7]/60 hover:bg-purple-950/20"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-950/50 text-[#d8b4fe]">
                <Globe className="h-5 w-5" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D50AE7]" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-white">3D Event Gallery</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              Orbit ceremony portraits, red carpet frames &amp; Connects nights in our interactive globe.
            </p>
          </Link>

          <Link
            href="/playlists"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/90 p-5 transition hover:border-[#D50AE7]/60 hover:bg-purple-950/20"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-950/50 text-[#d8b4fe]">
                <Music2 className="h-5 w-5" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D50AE7]" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-white">Spotlight Playlists</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              Stream curated Denver Spotify rotations and submit your tracks to be featured.
            </p>
          </Link>

          <Link
            href="/donate"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/90 p-5 transition hover:border-[#D50AE7]/60 hover:bg-purple-950/20"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-950/50 text-[#d8b4fe]">
                <Heart className="h-5 w-5" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D50AE7]" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-white">Support the Culture</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              Back independent Denver artists, production grants, and community showcases directly.
            </p>
          </Link>
        </div>

        {/* Notify Me Glass Card */}
        <div
          id="notify"
          className="mt-12 rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-950/30 via-neutral-950/90 to-black p-6 sm:p-8"
        >
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#a855f7]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                {nominationsStatus}
              </p>
              <h3 className="mt-2 font-heading text-xl font-bold text-white sm:text-2xl">
                Stay Locked In for Season 04 Announcements
              </h3>
              <p className="mt-2 text-sm text-neutral-400">
                Get first access to ceremony dates, venue reveals, finalists, and early-bird tickets.
              </p>
            </div>
            <div className="lg:col-span-6">
              <SubscribeForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
