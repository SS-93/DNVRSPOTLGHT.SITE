"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Globe, LayoutGrid, MapPin, X } from "lucide-react";
import HallOfFameGlobe, { type GlobeMenuItem } from "@/components/awards/HallOfFameGlobe";
import WebGLBoundary from "@/components/site/WebGLBoundary";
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
}: {
  initialPhotos: GalleryPhoto[];
  albums: GalleryAlbum[];
  isCuratedDefaults: boolean;
}) {
  const [activeTag, setActiveTag] = useState("all");
  const [viewMode, setViewMode] = useState<"globe" | "grid">("globe");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const activeAlbum = activeTag === "all" ? null : albums.find((a) => a.slug === activeTag) ?? null;

  const filtered = useMemo(
    () =>
      activeTag === "all"
        ? initialPhotos
        : initialPhotos.filter((p) => p.tag === activeTag),
    [activeTag, initialPhotos],
  );

  // Globe uses image assets (videos still appear in Grid & Lightbox)
  const globeItems: GlobeMenuItem[] = useMemo(
    () =>
      filtered.map((photo) => ({
        id: photo.id,
        image: photo.kind === "video" ? "" : photo.url,
        title: photo.title,
        description: [photo.event, photo.location].filter(Boolean).join(" · "),
      })),
    [filtered],
  );

  const handleGlobeSelect = useCallback(
    (item: GlobeMenuItem) => {
      const idx = filtered.findIndex((p) => p.id === item.id);
      if (idx >= 0) setSelectedIndex(idx);
    },
    [filtered],
  );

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
      {/* Page Header */}
      <div className="space-y-3">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-[#a855f7]">
          Visual Archives
        </span>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-white">
          The Event Gallery
        </h1>
        <p className="max-w-2xl text-base text-neutral-400 sm:text-lg">
          Moments from Denver Spotlight ceremonies, monthly showcases, and behind-the-scenes community gatherings.
        </p>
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

      {/* Dynamic Album Filter Tabs + 3D Globe / Grid Toggle */}
      <div className="space-y-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleSelectTab("all")}
              className={`cursor-pointer rounded-full px-4 py-2 font-mono text-xs uppercase tracking-wider transition ${
                activeTag === "all"
                  ? "bg-[#a855f7] text-black font-bold shadow-[0_0_16px_rgba(168,85,247,0.4)]"
                  : "border border-white/15 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
              }`}
            >
              All Event Media
            </button>

            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => handleSelectTab(album.slug)}
                className={`cursor-pointer rounded-full px-4 py-2 font-mono text-xs uppercase tracking-wider transition ${
                  activeTag === album.slug
                    ? "bg-[#a855f7] text-black font-bold shadow-[0_0_16px_rgba(168,85,247,0.4)]"
                    : "border border-white/15 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
                }`}
              >
                {album.title}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode("globe")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${
                viewMode === "globe"
                  ? "bg-[#D50AE7] font-semibold text-white shadow-[0_0_14px_rgba(213,10,231,0.45)]"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              3D Globe
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${
                viewMode === "grid"
                  ? "bg-[#D50AE7] font-semibold text-white shadow-[0_0_14px_rgba(213,10,231,0.45)]"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
          </div>
        </div>

        {activeAlbum?.description ? (
          <p className="text-xs text-neutral-400 max-w-2xl">{activeAlbum.description}</p>
        ) : null}
      </div>

      {/* 3D Globe or Grid Photo Display */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-neutral-950/60 px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-white">No photos in this album yet.</p>
          <p className="text-xs text-neutral-500">
            Check back soon or explore another album above.
          </p>
        </div>
      ) : viewMode === "globe" ? (
        <div className="relative h-[68vh] min-h-[540px] w-full overflow-hidden rounded-2xl border border-purple-500/25 bg-black shadow-[0_0_60px_rgba(168,85,247,0.12)]">
          {/* Cosmic violet radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(213,10,231,0.14)_0%,rgba(147,51,234,0.05)_45%,transparent_72%)]"
          />

          {/* Subtle watermark album title */}
          <div className="pointer-events-none absolute left-1/2 top-5 z-[2] -translate-x-1/2 text-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-neutral-500">
              {activeAlbum ? activeAlbum.title : "All Event Media"} · {filtered.length} Photos
            </span>
          </div>

          <div className="relative z-[1] h-full w-full">
            <WebGLBoundary
              fallback={
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <p className="text-sm text-neutral-400">
                    WebGL2 is unavailable on this browser. Switch to Grid view above to browse the gallery.
                  </p>
                </div>
              }
            >
              <HallOfFameGlobe
                key={`${activeTag}-${filtered.length}`}
                items={globeItems}
                scale={0.95}
                onItemAction={handleGlobeSelect}
              />
            </WebGLBoundary>
          </div>

          <div className="pointer-events-none absolute bottom-2 left-1/2 z-[2] -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
            Drag sphere to explore · Click ↗ to open carousel
          </div>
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
            className="relative max-h-[95vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/20 bg-neutral-950 p-4 sm:p-6 shadow-2xl"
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
              <div className="flex items-center gap-2 font-mono text-xs text-neutral-400">
                <span className="rounded-full border border-purple-500/40 bg-purple-950/40 px-2.5 py-0.5 text-[#d8b4fe]">
                  {selectedIndex + 1} / {filtered.length}
                </span>
                <span className="truncate text-[#a855f7] font-semibold">
                  {activeAlbum ? activeAlbum.title : selectedPhoto.event}
                </span>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                className="rounded-full border border-white/20 bg-black/80 p-2 text-white transition hover:border-purple-400 hover:bg-neutral-800"
                aria-label="Close gallery viewer"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Media Viewport with Left / Right Arrows */}
              <div className="relative flex max-h-[62vh] min-h-[240px] w-full items-center justify-center overflow-hidden rounded-xl bg-black">
                {canNavigate && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous photo"
                    className="absolute left-2 sm:left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/75 p-2 sm:p-2.5 text-white backdrop-blur transition hover:border-[#a855f7] hover:bg-purple-950/80 hover:text-[#d8b4fe]"
                  >
                    <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                )}

                {selectedPhoto.kind === "video" ? (
                  <video
                    key={selectedPhoto.id}
                    src={selectedPhoto.url}
                    controls
                    autoPlay
                    className="max-h-[62vh] w-auto object-contain rounded-lg"
                  />
                ) : (
                  <img
                    key={selectedPhoto.id}
                    src={selectedPhoto.url}
                    alt={selectedPhoto.title}
                    className="max-h-[62vh] w-auto select-none object-contain rounded-lg"
                  />
                )}

                {canNavigate && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next photo"
                    className="absolute right-2 sm:right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/75 p-2 sm:p-2.5 text-white backdrop-blur transition hover:border-[#a855f7] hover:bg-purple-950/80 hover:text-[#d8b4fe]"
                  >
                    <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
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

                <div className="flex items-center gap-2.5">
                  {canNavigate && (
                    <div className="flex items-center gap-1.5 sm:hidden">
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous photo"
                        className="rounded-full border border-white/15 bg-white/5 p-2 text-white hover:border-[#a855f7]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next photo"
                        className="rounded-full border border-white/15 bg-white/5 p-2 text-white hover:border-[#a855f7]"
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
