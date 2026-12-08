"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Download, MapPin, Sparkles, X } from "lucide-react";
import BendGallery, { type BendGalleryImage } from "@/components/react-bits/bend-gallery";
import type { GalleryAlbum } from "@/lib/actions/media";

export interface GalleryPhoto {
  id: string;
  url: string;
  kind?: string;
  title: string;
  event: string;
  tag: string;
  photographer: string;
  location?: string | null;
  aspect: "16/9" | "4/3" | "1/1";
}

export default function GalleryClient({
  initialPhotos,
  albums,
  isCuratedDefaults,
  pageCopy,
}: {
  initialPhotos: GalleryPhoto[];
  albums: GalleryAlbum[];
  isCuratedDefaults: boolean;
  pageCopy?: { eyebrow: string; title: string; description: string };
}) {
  const [activeTag, setActiveTag] = useState("all");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [introVisible, setIntroVisible] = useState(() => initialPhotos.some((p) => p.kind !== "video"));
  const [introExiting, setIntroExiting] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const introImages: BendGalleryImage[] = useMemo(
    () =>
      initialPhotos
        .filter((p) => p.kind !== "video")
        .slice(0, 18)
        .map((p) => ({
          src: p.url,
          alt: p.title,
        })),
    [initialPhotos],
  );

  const enterGallery = useCallback(() => {
    if (introExiting || !introVisible) return;
    setIntroExiting(true);
    window.setTimeout(() => {
      setIntroVisible(false);
      setIntroExiting(false);
    }, 450);
  }, [introExiting, introVisible]);

  // Allow Enter / Escape to dismiss the BendGallery intro curtain
  useEffect(() => {
    if (!introVisible) return;
    const onIntroKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        enterGallery();
      }
    };
    window.addEventListener("keydown", onIntroKey);
    return () => window.removeEventListener("keydown", onIntroKey);
  }, [introVisible, enterGallery]);

  const albumSlots = useMemo(
    () => [
      {
        slug: "all",
        title: "All Event Media",
        description:
          "Moments from Denver Spotlight ceremonies, monthly showcases, and behind-the-scenes community gatherings.",
      },
      ...albums.map((a) => ({
        slug: a.slug,
        title: a.title,
        description: a.description || "",
      })),
    ],
    [albums],
  );

  const activeAlbumIndex = useMemo(() => {
    const idx = albumSlots.findIndex((a) => a.slug === activeTag);
    return idx >= 0 ? idx : 0;
  }, [albumSlots, activeTag]);

  const activeSlot = albumSlots[activeAlbumIndex] ?? albumSlots[0];

  const prevAlbum = useCallback(() => {
    if (albumSlots.length <= 1) return;
    const nextIdx = (activeAlbumIndex - 1 + albumSlots.length) % albumSlots.length;
    setActiveTag(albumSlots[nextIdx]!.slug);
    setSelectedIndex(null);
  }, [activeAlbumIndex, albumSlots]);

  const nextAlbum = useCallback(() => {
    if (albumSlots.length <= 1) return;
    const nextIdx = (activeAlbumIndex + 1) % albumSlots.length;
    setActiveTag(albumSlots[nextIdx]!.slug);
    setSelectedIndex(null);
  }, [activeAlbumIndex, albumSlots]);

  const filtered =
    activeTag === "all"
      ? initialPhotos
      : initialPhotos.filter((p) => p.tag === activeTag);

  const selectedPhoto =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < filtered.length
      ? filtered[selectedIndex]
      : null;

  const canNavigate = filtered.length > 1;

  const goPrev = useCallback(() => {
    setSelectedIndex((idx) => {
      if (idx === null || filtered.length <= 1) return idx;
      return (idx - 1 + filtered.length) % filtered.length;
    });
  }, [filtered.length]);

  const goNext = useCallback(() => {
    setSelectedIndex((idx) => {
      if (idx === null || filtered.length <= 1) return idx;
      return (idx + 1) % filtered.length;
    });
  }, [filtered.length]);

  const closeLightbox = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  // Keyboard navigation (Left/Right arrows + Escape) while lightbox carousel is open.
  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedIndex, goPrev, goNext, closeLightbox]);

  const handleSelectTab = (tag: string) => {
    setActiveTag(tag);
    setSelectedIndex(null);
  };

  return (
    <div className="space-y-10">
      {/* Full-Screen BendGallery Tile Intro Curtain */}
      {introVisible && introImages.length > 0 ? (
        <div
          className={`fixed inset-0 z-50 bg-black transition-opacity duration-500 ${
            introExiting ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <BendGallery
            images={introImages}
            infinite={introImages.length > 2}
            itemWidth={320}
            aspectRatio={4 / 5}
            gap={-72}
            borderRadius={14}
            grayscale={0.15}
            perspective={920}
            bendAngle={66}
            bendCurve={0.58}
            depth={620}
            depthFocus={6}
            lift={38}
            fade={0.92}
            fadeCurve={2.6}
            autoScroll={0.34}
            pauseOnHover
            vignette
            vignetteColor="rgba(0, 0, 0, 0.78)"
            backgroundColor="#000000"
            className="h-full w-full"
          >
            {/* Dark purple-black radial readability scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.68)_0%,rgba(0,0,0,0.38)_50%,rgba(0,0,0,0.88)_100%)]"
            />

            {/* Centered Intro Overlay */}
            <div className="pointer-events-none relative z-20 flex h-full w-full flex-col items-center justify-center px-6 text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D50AE7]/45 bg-black/65 px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-[#f5d0fe] backdrop-blur-xl">
                <Sparkles className="h-3.5 w-3.5 text-[#D50AE7]" />
                Denver Spotlight · Visual Archives
              </span>

              <h2 className="mt-5 font-impact text-[clamp(2.75rem,8vw,5.5rem)] uppercase leading-[0.92] tracking-wide text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.9)]">
                The Event Gallery
              </h2>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-neutral-300 sm:text-base">
                Ceremony portraits, red carpet frames, and live showcase moments across Denver.
              </p>

              <div className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={enterGallery}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#f5d0fe]/35 bg-gradient-to-r from-[#9333ea] to-[#D50AE7] px-8 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-[0_0_38px_rgba(213,10,231,0.55)] transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  Enter Gallery
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </BendGallery>
        </div>
      ) : null}

      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-[#a855f7]">
            {pageCopy?.eyebrow || "Visual Archives"}
          </span>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-white">
            {pageCopy?.title || "The Event Gallery"}
          </h1>
          <p className="max-w-2xl text-base text-neutral-400 sm:text-lg">
            {pageCopy?.description ||
              "Moments from Denver Spotlight ceremonies, monthly showcases, and behind-the-scenes community gatherings."}
          </p>
        </div>
        {introImages.length > 0 ? (
          <button
            type="button"
            onClick={() => setIntroVisible(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-purple-200 backdrop-blur-md transition hover:border-[#D50AE7]/60 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D50AE7]" />
            Replay Tile Intro
          </button>
        ) : null}
      </div>

      {isCuratedDefaults ? (
        <div className="rounded-lg border border-purple-500/20 bg-purple-950/20 px-4 py-3 text-xs text-[#d8b4fe]">
          Showing preview collection. Staff can log into{" "}
          <Link href="/backstage/media" className="font-semibold text-white underline underline-offset-4">
            Backstage Media Library
          </Link>{" "}
          to upload official ceremony photography.
        </div>
      ) : null}

      {/* Editorial Line-and-Title Album Selector (matches submission form StepStatusBar) */}
      <div className="space-y-4 pt-2" role="region" aria-label="Album selector">
        {/* Line Header with Prev / Next Album Arrows */}
        <div className="flex items-center gap-2 sm:gap-5">
          <span
            aria-hidden="true"
            className="hidden h-px flex-1 bg-gradient-to-r from-transparent via-[#2563eb]/50 to-[#a855f7]/80 sm:block"
          />

          <div className="mx-auto flex min-w-0 items-center justify-center gap-2.5 sm:mx-0 sm:shrink-0 sm:gap-4">
            <button
              type="button"
              onClick={prevAlbum}
              disabled={albumSlots.length <= 1}
              aria-label="Previous album"
              title="Previous album"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-neutral-300 transition hover:border-[#a855f7] hover:bg-purple-950/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:h-8 sm:w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 sm:whitespace-nowrap sm:text-[11px] sm:tracking-[0.25em]">
              Album {activeAlbumIndex + 1}{" "}
              <span className="text-neutral-600">/</span> {albumSlots.length}
              <span className="mx-1.5 text-neutral-600 sm:mx-2">·</span>
              <span className="text-[#d8b4fe]">
                {filtered.length} {filtered.length === 1 ? "Frame" : "Frames"}
              </span>
            </span>

            <button
              type="button"
              onClick={nextAlbum}
              disabled={albumSlots.length <= 1}
              aria-label="Next album"
              title="Next album"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-neutral-300 transition hover:border-[#a855f7] hover:bg-purple-950/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:h-8 sm:w-8"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-px flex-1 bg-gradient-to-l from-transparent via-[#94a3b8]/50 to-[#a855f7]/80 sm:block"
          />
        </div>

        {/* Centered Album Name & Description Below the Line Selector */}
        {activeSlot ? (
          <div className="mx-auto max-w-2xl space-y-1.5 text-center">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {activeSlot.title}
            </h2>
            {activeSlot.description ? (
              <p className="text-sm leading-relaxed text-neutral-400">
                {activeSlot.description}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Subtle Direct-Jump Text Index (No Floating Bubbles) */}
        {albumSlots.length > 1 ? (
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-b border-white/10 pb-4 pt-1 font-mono text-[11px] uppercase tracking-[0.2em]">
            {albumSlots.map((slot, idx) => {
              const isActive = slot.slug === activeTag;
              return (
                <button
                  key={slot.slug}
                  type="button"
                  onClick={() => handleSelectTab(slot.slug)}
                  className={`relative cursor-pointer pb-1.5 transition ${
                    isActive
                      ? "font-semibold text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-gradient-to-r after:from-[#9333ea] after:via-[#D50AE7] after:to-[#a855f7]"
                      : "text-neutral-500 hover:text-purple-200"
                  }`}
                >
                  <span className="mr-1.5 text-[10px] text-[#a855f7]/80">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {slot.title}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Photo Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-neutral-950/60 px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-white">No photos in this album yet.</p>
          <p className="text-xs text-neutral-500">
            Check back soon or explore another album above.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              onClick={() => setSelectedIndex(idx)}
              className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-neutral-950/60 p-3 transition duration-300 hover:border-purple-500/50 hover:shadow-[0_0_24px_rgba(168,85,247,0.2)]"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-neutral-900">
                {item.kind === "video" ? (
                  <video
                    src={item.url}
                    muted
                    playsInline
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 transition duration-300 group-hover:opacity-100 flex items-end p-4">
                  <span className="font-mono text-xs font-semibold text-[#d8b4fe]">
                    Click to Expand &rarr;
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-neutral-500">
                  <span className="text-[#a855f7] font-semibold truncate">{item.event}</span>
                  <span className="shrink-0">#{item.id.slice(0, 6)}</span>
                </div>
                <h2 className="font-heading text-base font-bold text-white group-hover:text-[#d8b4fe] transition">
                  {item.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400">
                  <span>
                    Photo by <span className="text-neutral-200 font-medium">{item.photographer}</span>
                  </span>
                  {item.location ? (
                    <span className="inline-flex items-center gap-1 text-[#d8b4fe]">
                      <MapPin className="h-3 w-3 text-[#a855f7] shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Carousel Modal (arrows + keyboard + touch swipe) */}
      {selectedPhoto && selectedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing ${selectedPhoto.title} (${selectedIndex + 1} of ${filtered.length})`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-3 sm:p-4 backdrop-blur-xl"
          onClick={closeLightbox}
        >
          <div
            className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/20 bg-neutral-950 p-4 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (!t) return;
              touchStartX.current = t.clientX;
              touchStartY.current = t.clientY;
            }}
            onTouchEnd={(e) => {
              if (!canNavigate || touchStartX.current === null || touchStartY.current === null) return;
              const t = e.changedTouches[0];
              if (!t) return;
              const dx = t.clientX - touchStartX.current;
              const dy = t.clientY - touchStartY.current;
              touchStartX.current = null;
              touchStartY.current = null;
              // Require a clear horizontal swipe (at least 45px and more horizontal than vertical)
              if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) goNext();
                else goPrev();
              }
            }}
          >
            {/* Top Bar: Counter + Close */}
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2 font-mono text-xs text-neutral-400">
                <span className="shrink-0 rounded-full border border-purple-500/40 bg-purple-950/40 px-2.5 py-0.5 text-[#d8b4fe]">
                  {selectedIndex + 1} / {filtered.length}
                </span>
                <span className="min-w-0 truncate text-[#a855f7] font-semibold">
                  {activeTag !== "all" && activeSlot ? activeSlot.title : selectedPhoto.event}
                </span>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                className="shrink-0 rounded-full border border-white/20 bg-black/80 p-2 text-white transition hover:border-purple-400 hover:bg-neutral-800"
                aria-label="Close gallery viewer"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Media Viewport with Left / Right Arrows */}
              <div className="relative flex max-h-[60dvh] min-h-[220px] w-full items-center justify-center overflow-hidden rounded-xl bg-black">
                {canNavigate && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous photo"
                    className="hidden sm:flex absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/75 p-2.5 text-white backdrop-blur transition hover:border-[#a855f7] hover:bg-purple-950/80 hover:text-[#d8b4fe]"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                )}

                {selectedPhoto.kind === "video" ? (
                  <video
                    key={selectedPhoto.id}
                    src={selectedPhoto.url}
                    controls
                    autoPlay
                    className="max-h-[60dvh] w-auto object-contain rounded-lg"
                  />
                ) : (
                  <img
                    key={selectedPhoto.id}
                    src={selectedPhoto.url}
                    alt={selectedPhoto.title}
                    className="max-h-[60dvh] w-auto select-none object-contain rounded-lg"
                  />
                )}

                {canNavigate && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next photo"
                    className="hidden sm:flex absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/75 p-2.5 text-white backdrop-blur transition hover:border-[#a855f7] hover:bg-purple-950/80 hover:text-[#d8b4fe]"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                )}
              </div>

              {/* Metadata + Actions */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div className="space-y-1">
                  <span className="font-mono text-xs font-semibold text-[#a855f7]">
                    {selectedPhoto.event}
                  </span>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-white">
                    {selectedPhoto.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-400">
                    <span>
                      Photographer: <strong className="text-white">{selectedPhoto.photographer}</strong>
                    </span>
                    {selectedPhoto.location ? (
                      <span className="inline-flex items-center gap-1.5 text-[#d8b4fe]">
                        <MapPin className="h-3.5 w-3.5 text-[#a855f7] shrink-0" />
                        <strong className="font-medium text-white">{selectedPhoto.location}</strong>
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {canNavigate && (
                    <div className="flex items-center gap-1.5 sm:hidden">
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous photo"
                        className="rounded-full border border-white/15 bg-white/5 p-2.5 text-white hover:border-[#a855f7]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next photo"
                        className="rounded-full border border-white/15 bg-white/5 p-2.5 text-white hover:border-[#a855f7]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <a
                    href={selectedPhoto.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center gap-2 rounded-full border border-purple-500 bg-purple-600 px-4 py-2 font-mono text-xs font-semibold text-white transition hover:bg-purple-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Hi-Res
                  </a>
                </div>
              </div>

              {/* Thumbnail Carousel Strip */}
              {canNavigate && (
                <div className="flex gap-2 overflow-x-auto border-t border-white/10 pt-3 pb-1">
                  {filtered.map((thumb, idx) => {
                    const isCurrent = idx === selectedIndex;
                    return (
                      <button
                        key={thumb.id}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        aria-label={`View ${thumb.title}`}
                        aria-current={isCurrent ? "true" : undefined}
                        className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border transition ${
                          isCurrent
                            ? "border-[#D50AE7] ring-2 ring-[#D50AE7]/50 opacity-100"
                            : "border-white/10 opacity-55 hover:opacity-90 hover:border-white/30"
                        }`}
                      >
                        {thumb.kind === "video" ? (
                          <video
                            src={thumb.url}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={thumb.url}
                            alt={thumb.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
