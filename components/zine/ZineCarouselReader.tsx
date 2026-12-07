"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { FileText, Download, Play, BookOpen, Sparkles } from "lucide-react";
import type { ZineIssue } from "@/lib/actions/zine";
import ZineFlipbook from "@/components/zine/ZineFlipbook";

export default function ZineCarouselReader({
  issues,
  isCuratedFallback,
}: {
  issues: ZineIssue[];
  isCuratedFallback: boolean;
}) {
  const [selectedIssueIndex, setSelectedIssueIndex] = useState(0);
  const [showVideoIntro, setShowVideoIntro] = useState(false);

  const activeIssue = issues[selectedIssueIndex] ?? issues[0];
  const pages = activeIssue?.pages?.length ? activeIssue.pages : [activeIssue.coverUrl];
  const hasPdfAsset = Boolean(
    activeIssue.assetUrl && activeIssue.assetUrl.toLowerCase().includes(".pdf"),
  );
  const hasVideoAsset = Boolean(
    activeIssue.assetUrl &&
      (activeIssue.assetUrl.toLowerCase().endsWith(".mp4") ||
        activeIssue.assetUrl.toLowerCase().endsWith(".mov")),
  );

  return (
    <div className="space-y-10">
      {/* Fallback Banner */}
      {isCuratedFallback ? (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-purple-500/30 bg-purple-950/20 p-4 text-xs text-purple-200">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-purple-400" />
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
                setShowVideoIntro(iss.kind === "video");
              }}
              className={`cursor-pointer rounded-full px-4 py-2 font-mono text-xs uppercase tracking-wider transition ${
                selectedIssueIndex === idx
                  ? "bg-[#D50AE7] font-bold text-white shadow-[0_0_18px_rgba(213,10,231,0.45)]"
                  : "border border-white/15 bg-white/5 text-neutral-300 hover:border-purple-400/50 hover:text-white"
              }`}
            >
              Issue #{iss.issueNumber} · {iss.season}
            </button>
          ))}
        </div>
      )}

      {/* Main Feature Layout */}
      <div className="grid items-start gap-8 sm:gap-10 lg:grid-cols-[1fr_380px]">
        {/* Interactive 3D Digital Book Reader / Video Edition */}
        <div className="min-w-0 space-y-4">
          {hasVideoAsset && (activeIssue.kind === "video" || showVideoIntro) ? (
            <div className="space-y-3">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`video-${activeIssue.id}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-full w-full items-center justify-center bg-black"
                  >
                    <video
                      src={activeIssue.assetUrl}
                      controls
                      poster={activeIssue.coverUrl}
                      className="h-full w-full object-contain"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
              {pages.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setShowVideoIntro(false)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/40 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-[#d8b4fe] transition hover:bg-purple-800/50 hover:text-white"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Switch to Digital Flipbook
                </button>
              ) : null}
            </div>
          ) : (
            <ZineFlipbook
              key={activeIssue.id}
              title={activeIssue.title}
              coverUrl={activeIssue.coverUrl}
              imagePages={pages}
              pdfUrl={hasPdfAsset ? activeIssue.assetUrl : undefined}
              preferPdf={hasPdfAsset}
            />
          )}
        </div>

        {/* Issue Metadata & Document Download Card */}
        <div className="min-w-0 space-y-6 rounded-2xl border border-white/10 bg-neutral-950/80 p-5 backdrop-blur-md sm:p-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#a855f7]">
              <span>Issue #{activeIssue.issueNumber}</span>
              <span>·</span>
              <span>{activeIssue.season}</span>
            </div>
            <h2 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">
              {activeIssue.title}
            </h2>
            {activeIssue.description ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-300">
                {activeIssue.description}
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-neutral-400">
                Flip through the interactive digital edition using the book controls, click any page corner to turn, or expand to Fullscreen for close reading.
              </p>
            )}
          </div>

          {/* Actions & Format Badges */}
          <div className="space-y-4 border-t border-white/10 pt-6">
            <span className="block font-mono text-xs uppercase tracking-wider text-neutral-500">
              Available Formats
            </span>

            <div className="grid gap-3">
              {hasPdfAsset && activeIssue.assetUrl ? (
                <a
                  href={activeIssue.assetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-purple-500/50 bg-purple-950/40 p-3.5 text-white transition hover:bg-purple-900/60"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-[#D50AE7]" />
                    <div>
                      <div className="text-sm font-semibold">Official Editorial PDF</div>
                      <div className="text-[11px] text-neutral-400">
                        Download full-resolution print &amp; digital edition
                      </div>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-[#d8b4fe]" />
                </a>
              ) : null}

              {hasVideoAsset && activeIssue.assetUrl ? (
                <div className="flex items-center justify-between rounded-xl border border-purple-500/50 bg-purple-950/40 p-3.5 text-white">
                  <button
                    type="button"
                    onClick={() => setShowVideoIntro((v) => !v)}
                    className="flex cursor-pointer items-center gap-3 text-left"
                  >
                    <Play className="h-5 w-5 text-[#D50AE7]" />
                    <div>
                      <div className="text-sm font-semibold">Live Video Reel</div>
                      <div className="text-[11px] text-neutral-400">Direct MP4/MOV reel</div>
                    </div>
                  </button>
                  <a
                    href={activeIssue.assetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#d8b4fe] hover:text-white"
                    aria-label="Download video reel"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              ) : null}

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-neutral-300">
                <BookOpen className="h-5 w-5 text-[#a855f7]" />
                <div>
                  <div className="text-sm font-semibold text-white">3D Digital Flipbook</div>
                  <div className="text-[11px] text-neutral-400">
                    {hasPdfAsset
                      ? "Animated PDF book reader with spread & fullscreen modes"
                      : `${pages.length} interactive spreads included`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
