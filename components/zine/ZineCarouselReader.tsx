"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, FileText, Download, Play, BookOpen, Sparkles } from "lucide-react";
import type { ZineIssue } from "@/lib/actions/zine";

export default function ZineCarouselReader({
  issues,
  isCuratedFallback,
}: {
  issues: ZineIssue[];
  isCuratedFallback: boolean;
}) {
  const [selectedIssueIndex, setSelectedIssueIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);

  const activeIssue = issues[selectedIssueIndex] ?? issues[0];
  const pages = activeIssue?.pages?.length ? activeIssue.pages : [activeIssue.coverUrl];

  const handleNextPage = () => {
    setCurrentPage((prev) => (prev + 1) % pages.length);
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => (prev - 1 + pages.length) % pages.length);
  };

  return (
    <div className="space-y-12">
      {/* Fallback Banner */}
      {isCuratedFallback ? (
        <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-4 text-xs text-purple-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-purple-400 shrink-0" />
            <span>
              Showing inaugural spotlight issue. Staff can upload new zine issues, PDFs, video reels, and page spreads in{" "}
              <strong className="text-white">Backstage &rarr; Zine</strong>.
            </span>
          </div>
        </div>
      ) : null}

      {/* Issue Selector Tabs (If multiple issues exist) */}
      {issues.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
          {issues.map((iss, idx) => (
            <button
              key={iss.id}
              type="button"
              onClick={() => {
                setSelectedIssueIndex(idx);
                setCurrentPage(0);
              }}
              className={`rounded-full px-4 py-2 font-mono text-xs uppercase tracking-wider transition ${
                selectedIssueIndex === idx
                  ? "bg-[#a855f7] text-black font-bold shadow-[0_0_16px_rgba(168,85,247,0.4)]"
                  : "border border-white/15 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
              }`}
            >
              Issue #{iss.issueNumber} · {iss.season}
            </button>
          ))}
        </div>
      )}

      {/* Main Feature Layout */}
      <div className="grid gap-10 lg:grid-cols-[1fr_420px] items-start">
        {/* Carousel Reader / Viewer */}
        <div className="space-y-4">
          <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-neutral-950 shadow-2xl">
            <AnimatePresence mode="wait">
              {activeIssue.kind === "video" && activeIssue.assetUrl && currentPage === 0 ? (
                <motion.div
                  key="video-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full w-full bg-black flex items-center justify-center"
                >
                  <video
                    src={activeIssue.assetUrl}
                    controls
                    poster={activeIssue.coverUrl}
                    className="h-full w-full object-contain"
                  />
                </motion.div>
              ) : (
                <motion.img
                  key={`page-${currentPage}`}
                  src={pages[currentPage]}
                  alt={`${activeIssue.title} - Page ${currentPage + 1}`}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.25 }}
                  className="h-full w-full object-contain bg-neutral-900"
                />
              )}
            </AnimatePresence>

            {/* Navigation Arrows */}
            {pages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevPage}
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/70 p-3 text-white backdrop-blur-md transition hover:bg-neutral-800 hover:scale-105"
                  aria-label="Previous Page"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextPage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/70 p-3 text-white backdrop-blur-md transition hover:bg-neutral-800 hover:scale-105"
                  aria-label="Next Page"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* Bottom Progress Pill */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/20 bg-black/80 px-4 py-1.5 font-mono text-xs text-neutral-300 backdrop-blur-md shadow">
              Page {currentPage + 1} of {pages.length}
            </div>
          </div>

          {/* Thumbnail Bar */}
          {pages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {pages.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCurrentPage(i)}
                  className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border transition ${
                    currentPage === i
                      ? "border-purple-500 ring-2 ring-purple-500/40"
                      : "border-white/10 opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={p} alt={`Thumb ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Issue Metadata & Document Download Card */}
        <div className="space-y-6 rounded-2xl border border-white/10 bg-neutral-950/80 p-6 sm:p-8 backdrop-blur-md">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs text-purple-400 font-semibold uppercase tracking-widest">
              <span>Issue #{activeIssue.issueNumber}</span>
              <span>·</span>
              <span>{activeIssue.season}</span>
            </div>
            <h2 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">
              {activeIssue.title}
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
              {activeIssue.description}
            </p>
          </div>

          {/* Actions & Format Badges */}
          <div className="space-y-4 border-t border-white/10 pt-6">
            <span className="font-mono text-xs uppercase tracking-wider text-neutral-500 block">
              Available Formats
            </span>

            <div className="grid gap-3">
              {activeIssue.assetUrl && activeIssue.assetUrl.endsWith(".pdf") ? (
                <a
                  href={activeIssue.assetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-purple-500/50 bg-purple-950/40 p-3.5 text-white transition hover:bg-purple-900/60"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-purple-400" />
                    <div>
                      <div className="text-sm font-semibold">Official Editorial PDF</div>
                      <div className="text-[11px] text-neutral-400">High-res print &amp; digital spread</div>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-purple-300" />
                </a>
              ) : null}

              {activeIssue.assetUrl && (activeIssue.assetUrl.endsWith(".mp4") || activeIssue.assetUrl.endsWith(".mov")) ? (
                <a
                  href={activeIssue.assetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-purple-500/50 bg-purple-950/40 p-3.5 text-white transition hover:bg-purple-900/60"
                >
                  <div className="flex items-center gap-3">
                    <Play className="h-5 w-5 text-purple-400" />
                    <div>
                      <div className="text-sm font-semibold">Live Video Reel</div>
                      <div className="text-[11px] text-neutral-400">Direct MP4/MOV reel</div>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-purple-300" />
                </a>
              ) : null}

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-neutral-300">
                <BookOpen className="h-5 w-5 text-neutral-400" />
                <div>
                  <div className="text-sm font-semibold text-white">Interactive Digital Carousel</div>
                  <div className="text-[11px] text-neutral-400">{pages.length} spreads included</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
