"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, X } from "lucide-react";

export interface GalleryPhoto {
  id: string;
  url: string;
  title: string;
  event: string;
  tag: string;
  photographer: string;
  aspect: "16/9" | "4/3" | "1/1";
}

const TAGS = [
  { id: "all", label: "All Event Media" },
  { id: "gala-2026", label: "Awards Gala 2026" },
  { id: "connects", label: "Spotlight Connects" },
  { id: "backstage", label: "Backstage & Studio" },
];

export default function GalleryClient({
  initialPhotos,
  isCuratedDefaults,
}: {
  initialPhotos: GalleryPhoto[];
  isCuratedDefaults: boolean;
}) {
  const [activeTag, setActiveTag] = useState("all");
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);

  const filtered =
    activeTag === "all"
      ? initialPhotos
      : initialPhotos.filter((p) => p.tag === activeTag);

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
        <div className="rounded-lg border border-purple-500/20 bg-purple-950/20 px-4 py-3 text-xs text-purple-200">
          Showing preview collection. Staff can log into{" "}
          <Link href="/backstage/media" className="font-semibold text-white underline underline-offset-4">
            Backstage Media Library
          </Link>{" "}
          to upload official ceremony photography.
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {TAGS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTag(t.id)}
            className={`rounded-full px-4 py-2 font-mono text-xs uppercase tracking-wider transition ${
              activeTag === t.id
                ? "bg-[#a855f7] text-black font-bold shadow-[0_0_16px_rgba(168,85,247,0.4)]"
                : "border border-white/15 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Photo Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            onClick={() => setSelectedPhoto(item)}
            className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-neutral-950/60 p-3 transition duration-300 hover:border-purple-500/50 hover:shadow-[0_0_24px_rgba(168,85,247,0.2)]"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-neutral-900">
              <img
                src={item.url}
                alt={item.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 transition duration-300 group-hover:opacity-100 flex items-end p-4">
                <span className="font-mono text-xs font-semibold text-purple-300">
                  Click to Expand &rarr;
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px] text-neutral-500">
                <span className="text-purple-400 font-semibold">{item.event}</span>
                <span>Photo #{item.id.slice(0, 6)}</span>
              </div>
              <h2 className="font-heading text-base font-bold text-white group-hover:text-purple-200 transition">
                {item.title}
              </h2>
              <p className="text-xs text-neutral-400">
                Photo by <span className="text-neutral-200 font-medium">{item.photographer}</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-xl"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-h-[95vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-white/20 bg-neutral-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute right-4 top-4 z-10 rounded-full border border-white/20 bg-black/80 p-2 text-white hover:bg-neutral-800"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-4">
              <div className="relative max-h-[65vh] w-full overflow-hidden rounded-xl bg-black flex items-center justify-center">
                <img
                  src={selectedPhoto.url}
                  alt={selectedPhoto.title}
                  className="max-h-[65vh] w-auto object-contain rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div>
                  <span className="font-mono text-xs font-semibold text-purple-400">
                    {selectedPhoto.event}
                  </span>
                  <h2 className="font-heading text-xl font-bold text-white">
                    {selectedPhoto.title}
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Photographer: <strong className="text-white">{selectedPhoto.photographer}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-3">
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
