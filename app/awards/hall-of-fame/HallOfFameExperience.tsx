"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Award, Compass, ExternalLink, Globe, LayoutGrid, RotateCcw, Sparkles, X } from "lucide-react";
import AstralShell from "@/components/react-bits/astral-shell";
import PassageGallery, {
  type PassageGalleryHandle,
  type PassageGalleryItem,
} from "@/components/react-bits/passage-gallery";
import HallOfFameGlobe, { type GlobeMenuItem } from "@/components/awards/HallOfFameGlobe";
import WebGLBoundary from "@/components/site/WebGLBoundary";
import type {
  HallOfFameCollection,
  HallOfFameInductee,
  HallOfFameViewTheme,
} from "@/lib/actions/hall-of-fame";
import { getMysteryPortraitUrl } from "@/lib/hall-of-fame-placeholders";

export default function HallOfFameExperience({
  inductees,
  isCuratedPreview,
  collections = [],
  activeCollection = null,
  initialViewMode,
  initialShowIntro,
}: {
  inductees: HallOfFameInductee[];
  isCuratedPreview: boolean;
  collections?: HallOfFameCollection[];
  activeCollection?: HallOfFameCollection | null;
  initialViewMode?: HallOfFameViewTheme;
  initialShowIntro?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const shouldShowIntro = initialShowIntro ?? activeCollection?.showIntro ?? true;
  const [stage, setStage] = useState<"intro" | "globe">(shouldShowIntro ? "intro" : "globe");
  const [viewMode, setViewMode] = useState<HallOfFameViewTheme>(
    initialViewMode ?? activeCollection?.defaultTheme ?? "globe",
  );
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(
    activeCollection?.id ?? "all",
  );
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedWinner, setSelectedWinner] = useState<HallOfFameInductee | null>(null);
  const [passageFocused, setPassageFocused] = useState<HallOfFameInductee | null>(null);
  const [showHowTo, setShowHowTo] = useState(true);
  const tunnelRef = useRef<PassageGalleryHandle>(null);

  // Skip intro under prefers-reduced-motion
  const effectiveStage = prefersReduced ? "globe" : stage;

  // Allow pressing Enter key during the intro stage OR auto-enter after 7.7 seconds
  useEffect(() => {
    if (effectiveStage !== "intro") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        setStage("globe");
      }
    };
    const autoTimer = window.setTimeout(() => {
      setStage("globe");
    }, 7700);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(autoTimer);
    };
  }, [effectiveStage]);

  // Auto-dismiss how-to tooltip after 7s once on the globe
  useEffect(() => {
    if (effectiveStage !== "globe" || !showHowTo) return;
    const t = window.setTimeout(() => setShowHowTo(false), 7000);
    return () => window.clearTimeout(t);
  }, [effectiveStage, showHowTo]);

  const currentCollection = useMemo(() => {
    if (activeCollection) return activeCollection;
    if (selectedCollectionId === "all") return null;
    return collections.find((c) => c.id === selectedCollectionId) ?? null;
  }, [activeCollection, collections, selectedCollectionId]);

  const collectionFiltered = useMemo(() => {
    if (activeCollection) return inductees;
    if (selectedCollectionId === "all") return inductees;
    const direct = inductees.filter((i) => i.collectionId === selectedCollectionId);
    if (direct.length > 0) return direct;
    const col = collections.find((c) => c.id === selectedCollectionId);
    if (col?.yearLabel) {
      const yr = Number(col.yearLabel);
      if (Number.isFinite(yr)) {
        const byYear = inductees.filter((i) => i.year === yr);
        if (byYear.length > 0) return byYear;
      }
    }
    return inductees;
  }, [activeCollection, collections, inductees, selectedCollectionId]);

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const item of collectionFiltered) set.add(item.year);
    return Array.from(set).sort((a, b) => b - a);
  }, [collectionFiltered]);

  const filteredInductees = useMemo(() => {
    if (selectedYear === "all") return collectionFiltered;
    const y = Number(selectedYear);
    return collectionFiltered.filter((i) => i.year === y);
  }, [collectionFiltered, selectedYear]);

  const globeItems: GlobeMenuItem[] = useMemo(
    () =>
      filteredInductees.map((ind, idx) => ({
        id: ind.id,
        image: getMysteryPortraitUrl(ind, idx),
        title: ind.artistName,
        description: ind.categoryName,
        year: ind.year,
      })),
    [filteredInductees],
  );

  const passageItems: PassageGalleryItem[] = useMemo(
    () =>
      filteredInductees.map((ind, idx) => ({
        src: getMysteryPortraitUrl(ind, idx),
        alt: `${ind.artistName} — ${ind.categoryName} (${ind.year})`,
        title: `${ind.artistName} · ${ind.categoryName} (${ind.year})`,
      })),
    [filteredInductees],
  );

  const handlePassageFocus = useCallback(
    (_item: PassageGalleryItem | null, index: number) => {
      if (index < 0 || index >= filteredInductees.length) {
        setPassageFocused(null);
        return;
      }
      setPassageFocused(filteredInductees[index] ?? null);
    },
    [filteredInductees],
  );

  const handleGlobeAction = useCallback(
    (item: GlobeMenuItem) => {
      const match = filteredInductees.find((w) => w.id === item.id) ?? null;
      setSelectedWinner(match);
    },
    [filteredInductees],
  );

  return (
    <div className="relative min-h-[calc(100vh-5rem)] w-full overflow-hidden bg-black text-white">
      <AnimatePresence mode="wait">
        {effectiveStage === "intro" ? (
          <motion.section
            key="hof-intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06, filter: "blur(10px)" }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="relative h-[calc(100vh-5rem)] min-h-[620px] w-full overflow-hidden bg-black"
          >
            {/* Ambient cosmic purple spotlight behind the 3D Astral Shell */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(213,10,231,0.2)_0%,rgba(147,51,234,0.08)_45%,transparent_75%)]"
            />

            <WebGLBoundary
              fallback={
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <h1 className="font-impact text-5xl uppercase tracking-tight text-white sm:text-7xl">
                    {currentCollection ? currentCollection.title : "Hall of Fame"}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setStage("globe")}
                    className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D50AE7] bg-[#D50AE7] px-7 py-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-white"
                  >
                    Enter &rarr;
                  </button>
                </div>
              }
            >
              <AstralShell
                className="h-full w-full"
                colors={["#D50AE7", "#f5d0fe"]}
                backgroundColor="#000000"
                nodes={1100}
                connections={3}
                dpr={1.5}
                radius={0.46}
                originY={0.5}
                spin={1.45}
                tilt={22}
                lineOpacity={0.82}
                nodeSize={1.05}
              >
                {/* Centered Hero Overlay */}
                <div className="flex h-full w-full flex-col items-center justify-between px-6 py-10 text-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#a855f7]/40 bg-black/70 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.25em] text-[#d8b4fe] backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 text-[#D50AE7]" />
                    Denver Spotlight Awards · Hall of Fame
                  </div>

                  <div className="pointer-events-auto relative z-20 max-w-2xl space-y-5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-10 -z-10 bg-black/55 blur-2xl"
                    />
                    <h1 className="font-impact text-5xl uppercase tracking-tight text-white drop-shadow-[0_4px_32px_rgba(0,0,0,0.95)] sm:text-7xl md:text-8xl">
                      <span className="bg-gradient-to-r from-white via-[#d8b4fe] to-[#D50AE7] bg-clip-text text-transparent">
                        {currentCollection ? currentCollection.title : "Hall of Fame"}
                      </span>
                    </h1>
                    <p className="mx-auto max-w-lg text-sm text-neutral-300 drop-shadow sm:text-base">
                      {currentCollection?.description ||
                        "Celebrating the defining artists, innovators, and venues immortalized across Denver Spotlight Awards history."}
                    </p>

                    <div className="flex flex-col items-center justify-center gap-4 pt-2">
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => setStage("globe")}
                        className="group relative z-30 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#D50AE7]/70 bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#a855f7] px-9 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.24em] text-white shadow-[0_0_32px_rgba(213,10,231,0.5)] transition-all hover:scale-105 hover:shadow-[0_0_44px_rgba(213,10,231,0.75)]"
                      >
                        Enter
                        <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                      </button>

                      {/* 7.7-second smooth intro progress hairline */}
                      <div className="h-0.5 w-44 overflow-hidden rounded-full bg-white/15">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 7.7, ease: "linear" }}
                          className="h-full w-full origin-left bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#f5d0fe]"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-400">
                    Drag or click the shell to pulse · Entering automatically in 7.7s
                  </p>
                </div>
              </AstralShell>
            </WebGLBoundary>
          </motion.section>
        ) : (
          <motion.section
            key="hof-globe"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-[calc(100vh-5rem)] flex-col"
          >
            {/* Controls Sub-Header */}
            <div className="border-b border-white/10 bg-neutral-950/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
              <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-heading text-base font-bold text-white sm:text-lg">
                    {currentCollection ? currentCollection.title : "Hall of Fame"}
                  </span>
                  <span className="hidden h-4 w-px bg-white/15 sm:inline-block" />
                  <span className="hidden font-mono text-xs uppercase tracking-wider text-[#d8b4fe] sm:inline">
                    {filteredInductees.length} Inductees
                  </span>
                  {isCuratedPreview ? (
                    <span className="rounded-full border border-purple-500/35 bg-purple-950/40 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe]">
                      Mystery Preview
                    </span>
                  ) : null}
                </div>

                {/* Year Selector Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/70 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedYear("all");
                        setSelectedWinner(null);
                      }}
                      className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs transition ${
                        selectedYear === "all"
                          ? "bg-[#D50AE7] font-semibold text-white shadow-[0_0_14px_rgba(213,10,231,0.45)]"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      All
                    </button>
                    {years.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => {
                          setSelectedYear(String(y));
                          setSelectedWinner(null);
                        }}
                        className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs transition ${
                          selectedYear === String(y)
                            ? "bg-[#D50AE7] font-semibold text-white shadow-[0_0_14px_rgba(213,10,231,0.45)]"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>

                  {/* Globe / Passage / Grid Toggle */}
                  <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/70 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("globe");
                        setPassageFocused(null);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                        viewMode === "globe"
                          ? "bg-purple-600 text-white"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      3D Globe
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("passage");
                        setSelectedWinner(null);
                        setPassageFocused(null);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                        viewMode === "passage"
                          ? "bg-purple-600 text-white"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Passage
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("grid");
                        setPassageFocused(null);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                        viewMode === "grid"
                          ? "bg-purple-600 text-white"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Grid
                    </button>
                  </div>

                  {!prefersReduced && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedWinner(null);
                        setStage("intro");
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-neutral-300 transition hover:border-[#a855f7] hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Replay Intro
                    </button>
                  )}
                </div>
              </div>

              {/* Album / Series Switcher Bar (when multiple collections exist and not locked to one slug) */}
              {!activeCollection && collections.length > 0 ? (
                <div className="mx-auto mt-3 flex max-w-[1400px] flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
                  <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                    Series &amp; Albums:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCollectionId("all");
                      setSelectedYear("all");
                      setSelectedWinner(null);
                      setPassageFocused(null);
                    }}
                    className={`cursor-pointer rounded-full px-3 py-1 font-mono text-[11px] transition ${
                      selectedCollectionId === "all"
                        ? "border border-[#D50AE7] bg-[#D50AE7]/20 font-semibold text-white"
                        : "border border-white/10 bg-black/50 text-neutral-400 hover:border-purple-500/40 hover:text-white"
                    }`}
                  >
                    All Albums
                  </button>
                  {collections.map((col) => {
                    const active = selectedCollectionId === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setSelectedCollectionId(col.id);
                          setSelectedYear("all");
                          setSelectedWinner(null);
                          setPassageFocused(null);
                          setViewMode(col.defaultTheme);
                        }}
                        className={`cursor-pointer rounded-full px-3 py-1 font-mono text-[11px] transition ${
                          active
                            ? "border border-[#D50AE7] bg-[#D50AE7]/25 font-semibold text-white shadow-[0_0_12px_rgba(213,10,231,0.3)]"
                            : "border border-white/10 bg-black/50 text-neutral-400 hover:border-purple-500/40 hover:text-white"
                        }`}
                      >
                        {col.title}
                        {col.yearLabel ? ` · ${col.yearLabel}` : ""}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Main Interactive Area */}
            {viewMode === "passage" ? (
              <div className="relative flex flex-1 overflow-hidden">
                <div className="relative h-[calc(100vh-9rem)] min-h-[600px] flex-1 bg-black">
                  <WebGLBoundary
                    fallback={
                      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                        <p className="text-sm text-neutral-400">
                          WebGL is unavailable on this browser. Switch to Grid view above to browse the Hall of Fame.
                        </p>
                      </div>
                    }
                  >
                    <PassageGallery
                      ref={tunnelRef}
                      key={`passage-${selectedYear}-${filteredInductees.length}`}
                      items={passageItems}
                      colors={["#D50AE7", "#a855f7"]}
                      backgroundColor="#000000"
                      photoFill={0.34}
                      accentFill={0.07}
                      lineOpacity={0.14}
                      speed={0.55}
                      onFocusChange={handlePassageFocus}
                      className="h-full w-full"
                    />
                  </WebGLBoundary>

                  {/* Quick Warp Controls */}
                  <div className="absolute bottom-6 left-6 z-20 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => tunnelRef.current?.travel(4)}
                      className="cursor-pointer rounded-full border border-purple-500/40 bg-black/75 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#d8b4fe] backdrop-blur transition hover:border-[#D50AE7] hover:text-white"
                    >
                      Glide Forward &rarr;
                    </button>
                  </div>

                  {/* Floating Open Profile CTA when a tile is clicked/focused in the tunnel */}
                  <AnimatePresence>
                    {passageFocused && (
                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 12 }}
                        className="absolute bottom-16 left-1/2 z-30 -translate-x-1/2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedWinner(passageFocused);
                            tunnelRef.current?.close();
                            setPassageFocused(null);
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D50AE7]/70 bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#a855f7] px-5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(213,10,231,0.5)] transition hover:scale-105"
                        >
                          Open {passageFocused.artistName}&apos;s Profile &rarr;
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="pointer-events-none absolute right-6 bottom-6 z-20 hidden font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500 sm:block">
                    Scroll / drag to travel · Hold to boost · Click photo to inspect
                  </div>
                </div>

                {/* Shared Winner Detail Drawer in Passage Mode */}
                <AnimatePresence>
                  {selectedWinner && (
                    <motion.aside
                      initial={{ opacity: 0, x: 48 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 48 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[400px] flex-col gap-5 overflow-y-auto border-l border-purple-500/25 bg-neutral-950/95 p-6 shadow-2xl backdrop-blur-2xl lg:static lg:z-20"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#a855f7]">
                          Inductee Profile
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedWinner(null)}
                          aria-label="Close profile panel"
                          className="cursor-pointer rounded-full border border-white/15 p-1.5 text-neutral-400 transition hover:border-[#a855f7] hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            selectedWinner.portraitUrl ||
                            "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80"
                          }
                          alt={selectedWinner.artistName}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 pt-12">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#d8b4fe]">
                            {selectedWinner.categoryName} · {selectedWinner.year}
                          </span>
                          <h3 className="mt-0.5 font-heading text-xl font-bold text-white">
                            {selectedWinner.artistName}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 rounded-xl border border-purple-500/30 bg-purple-950/25 p-3.5">
                        <Award className="h-5 w-5 shrink-0 text-[#D50AE7]" />
                        <div>
                          <p className="text-xs font-semibold text-[#d8b4fe]">
                            {selectedWinner.categoryName}
                          </p>
                          <p className="font-mono text-[11px] text-neutral-400">
                            Denver Spotlight Awards · Class of {selectedWinner.year}
                          </p>
                        </div>
                      </div>

                      {selectedWinner.bio ? (
                        <p className="text-sm leading-relaxed text-neutral-300">
                          {selectedWinner.bio}
                        </p>
                      ) : null}

                      {selectedWinner.quote ? (
                        <blockquote className="border-l-2 border-[#D50AE7] pl-4 text-sm italic text-[#d8b4fe]">
                          &ldquo;{selectedWinner.quote}&rdquo;
                        </blockquote>
                      ) : null}

                      {selectedWinner.links && selectedWinner.links.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {selectedWinner.links.map((l, idx) => (
                            <a
                              key={idx}
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-neutral-200 transition hover:border-[#a855f7] hover:text-white"
                            >
                              {l.label}
                              <ExternalLink className="h-3 w-3 text-[#a855f7]" />
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </motion.aside>
                  )}
                </AnimatePresence>
              </div>
            ) : viewMode === "globe" ? (
              <div className="relative flex flex-1 overflow-hidden">
                <div className="relative min-h-[620px] flex-1">
                  {/* Atmospheric violet glow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(213,10,231,0.14)_0%,rgba(147,51,234,0.05)_45%,transparent_72%)]"
                  />

                  {/* Subtle Watermark Year */}
                  <div className="pointer-events-none absolute left-1/2 top-6 z-[2] -translate-x-1/2 text-center">
                    <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">
                      {selectedYear === "all" ? "All Inductees" : "Award Class"}
                    </div>
                    <div className="font-impact text-5xl tracking-tight text-white/[0.07] sm:text-6xl">
                      {selectedYear === "all" ? "PANTHEON" : selectedYear}
                    </div>
                  </div>

                  {/* 3D WebGL2 Sphere */}
                  <div className="relative z-[1] h-[calc(100dvh-9rem)] min-h-[460px] w-full sm:min-h-[600px]">
                    <WebGLBoundary
                      fallback={
                        <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                          <p className="text-sm text-neutral-400">
                            WebGL2 is unavailable on this browser. Switch to Grid view above to browse the Hall of Fame.
                          </p>
                        </div>
                      }
                    >
                      <HallOfFameGlobe
                        key={selectedYear}
                        items={globeItems}
                        scale={0.95}
                        onItemAction={handleGlobeAction}
                      />
                    </WebGLBoundary>
                  </div>

                  {/* How-To Glass Card */}
                  <AnimatePresence>
                    {showHowTo && !selectedWinner && (
                      <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="absolute bottom-24 left-1/2 z-20 w-[310px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-purple-500/30 bg-neutral-950/85 p-5 shadow-2xl backdrop-blur-xl"
                      >
                        <div className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d8b4fe]">
                          How to Explore
                        </div>
                        <div className="mb-4 space-y-3 text-left">
                          <div className="flex items-start gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-950/60 text-xs text-[#D50AE7]">
                              ✦
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-white">Click &amp; Drag</p>
                              <p className="text-[11px] leading-relaxed text-neutral-400">
                                Rotate the 3D sphere in any direction to browse award winners.
                              </p>
                            </div>
                          </div>
                          <div className="flex items-start gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-950/60 text-xs text-[#D50AE7]">
                              ↗
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-white">Inspect Profile</p>
                              <p className="text-[11px] leading-relaxed text-neutral-400">
                                Click the purple ↗ button beneath the centered winner to view their full story.
                              </p>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowHowTo(false)}
                          className="w-full cursor-pointer rounded-xl border border-purple-500/35 bg-purple-950/50 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#d8b4fe] transition hover:bg-purple-900/60 hover:text-white"
                        >
                          Got it
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Re-trigger How-To Pill */}
                  {!showHowTo && (
                    <button
                      type="button"
                      onClick={() => setShowHowTo(true)}
                      className="absolute bottom-8 left-4 z-20 cursor-pointer rounded-full border border-white/15 bg-black/70 px-3 py-1.5 font-mono text-[10px] text-neutral-400 backdrop-blur transition hover:border-[#a855f7] hover:text-[#d8b4fe] sm:bottom-6 sm:left-6 sm:px-3.5 sm:text-[11px]"
                    >
                      How to use
                    </button>
                  )}

                  {/* Subtle bottom hint */}
                  <div className="pointer-events-none absolute inset-x-4 bottom-1.5 z-[2] text-center font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500 sm:tracking-[0.18em]">
                    Drag sphere to spin · Click ↗ for winner details
                  </div>
                </div>

                {/* Winner Detail Slide-Over Drawer */}
                <AnimatePresence>
                  {selectedWinner && (
                    <motion.aside
                      initial={{ opacity: 0, x: 48 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 48 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] flex-col gap-5 overflow-y-auto border-l border-purple-500/25 bg-neutral-950/95 p-6 pt-[max(1.5rem,env(safe-area-inset-top))] shadow-2xl backdrop-blur-2xl lg:static lg:z-20"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#a855f7]">
                          Inductee Profile
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedWinner(null)}
                          aria-label="Close profile panel"
                          className="cursor-pointer rounded-full border border-white/15 p-1.5 text-neutral-400 transition hover:border-[#a855f7] hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Portrait */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-neutral-950">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMysteryPortraitUrl(selectedWinner, 0)}
                          alt={selectedWinner.artistName}
                          className={`h-full w-full object-cover ${
                            selectedWinner.blurGloss ? "scale-105 blur-md" : ""
                          }`}
                        />
                        {/* Frosted glass gloss sheen */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-[#D50AE7]/15"
                        />
                        {selectedWinner.blurGloss ? (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <span className="font-heading text-6xl font-black text-white/90 drop-shadow-[0_0_24px_rgba(213,10,231,0.85)]">
                              ?
                            </span>
                          </div>
                        ) : null}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 pt-12">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#d8b4fe]">
                            {selectedWinner.categoryName} · {selectedWinner.year}
                          </span>
                          <h3 className="mt-0.5 font-heading text-xl font-bold text-white">
                            {selectedWinner.artistName}
                          </h3>
                        </div>
                      </div>

                      {/* Award Distinction Badge */}
                      <div className="flex items-center gap-3 rounded-xl border border-purple-500/30 bg-purple-950/25 p-3.5">
                        <Award className="h-5 w-5 shrink-0 text-[#D50AE7]" />
                        <div>
                          <p className="text-xs font-semibold text-[#d8b4fe]">
                            {selectedWinner.categoryName}
                          </p>
                          <p className="font-mono text-[11px] text-neutral-400">
                            Denver Spotlight Awards · Class of {selectedWinner.year}
                          </p>
                        </div>
                      </div>

                      {selectedWinner.bio ? (
                        <p className="text-sm leading-relaxed text-neutral-300">
                          {selectedWinner.bio}
                        </p>
                      ) : null}

                      {selectedWinner.quote ? (
                        <blockquote className="border-l-2 border-[#D50AE7] pl-4 text-sm italic text-[#d8b4fe]">
                          &ldquo;{selectedWinner.quote}&rdquo;
                        </blockquote>
                      ) : null}

                      {selectedWinner.links && selectedWinner.links.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {selectedWinner.links.map((l, idx) => (
                            <a
                              key={idx}
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-neutral-200 transition hover:border-[#a855f7] hover:text-white"
                            >
                              {l.label}
                              <ExternalLink className="h-3 w-3 text-[#a855f7]" />
                            </a>
                          ))}
                        </div>
                      ) : null}

                      {/* Other Inductees in Current Filter */}
                      {filteredInductees.length > 1 ? (
                        <div className="border-t border-white/10 pt-4">
                          <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                            More Inductees
                          </p>
                          <div className="space-y-1.5">
                            {filteredInductees
                              .filter((w) => w.id !== selectedWinner.id)
                              .map((w) => (
                                <button
                                  key={w.id}
                                  type="button"
                                  onClick={() => setSelectedWinner(w)}
                                  className="flex w-full cursor-pointer flex-col rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-left transition hover:border-[#a855f7]/60 hover:bg-purple-950/25"
                                >
                                  <span className="text-xs font-semibold text-white">{w.artistName}</span>
                                  <span className="font-mono text-[10px] text-neutral-400">
                                    {w.categoryName} · {w.year}
                                  </span>
                                </button>
                              ))}
                          </div>
                        </div>
                      ) : null}
                    </motion.aside>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              /* Fallback / Alternative Grid View */
              <div className="mx-auto w-full max-w-[1400px] px-6 py-10 md:px-10">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredInductees.map((ind, idx) => (
                    <div
                      key={ind.id}
                      onClick={() => {
                        setSelectedWinner(ind);
                        setViewMode("globe");
                      }}
                      className="group cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/80 transition hover:border-[#a855f7]/60 hover:shadow-[0_0_24px_rgba(168,85,247,0.2)]"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-950">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMysteryPortraitUrl(ind, idx)}
                          alt={ind.artistName}
                          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                            ind.blurGloss ? "scale-105 blur-md" : ""
                          }`}
                          loading="lazy"
                        />
                        {/* Frosted glass gloss overlay */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-[#D50AE7]/15"
                        />
                        {ind.blurGloss ? (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <span className="font-heading text-6xl font-black text-white/90 drop-shadow-[0_0_24px_rgba(213,10,231,0.85)]">
                              ?
                            </span>
                          </div>
                        ) : null}
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-black/80 px-3 py-1 font-mono text-[11px] font-bold text-[#d8b4fe]">
                          <Award className="h-3.5 w-3.5 text-[#D50AE7]" />
                          {ind.year}
                        </span>
                      </div>
                      <div className="space-y-1.5 p-5">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#a855f7]">
                          {ind.categoryName}
                        </p>
                        <h3 className="font-heading text-xl font-bold text-white group-hover:text-[#d8b4fe]">
                          {ind.artistName}
                        </h3>
                        {ind.bio ? (
                          <p className="line-clamp-3 text-xs leading-relaxed text-neutral-400">
                            {ind.bio}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
