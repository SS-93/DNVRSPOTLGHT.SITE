"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Bell, RotateCcw, Sparkles } from "lucide-react";
import AstralShell from "@/components/react-bits/astral-shell";
import PassageGallery, { type PassageGalleryItem } from "@/components/react-bits/passage-gallery";
import WebGLBoundary from "@/components/site/WebGLBoundary";
import SubscribeForm from "@/components/forms/SubscribeForm";

export default function HallOfFameComingSoonLive({
  items,
}: {
  items: PassageGalleryItem[];
}) {
  const prefersReduced = useReducedMotion();
  const [stage, setStage] = useState<"intro" | "passage">("intro");
  const effectiveStage = prefersReduced ? "passage" : stage;

  // 7.7-second auto-advance from AstralShell intro into live Passage tunnel + Enter key shortcut
  useEffect(() => {
    if (effectiveStage !== "intro") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        setStage("passage");
      }
    };
    const timer = window.setTimeout(() => {
      setStage("passage");
    }, 7700);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
    };
  }, [effectiveStage]);

  return (
    <div className="relative min-h-[calc(100dvh-5rem)] w-full overflow-hidden bg-black text-white">
      <AnimatePresence mode="wait">
        {effectiveStage === "intro" ? (
          <motion.section
            key="hof-live-intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06, filter: "blur(10px)" }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="relative h-[calc(100dvh-5rem)] min-h-[480px] w-full overflow-hidden bg-black sm:min-h-[600px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(213,10,231,0.2)_0%,rgba(147,51,234,0.08)_45%,transparent_75%)]"
            />

            <WebGLBoundary
              fallback={
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <h1 className="font-impact text-5xl uppercase tracking-tight text-white sm:text-7xl">
                    Hall of Fame
                  </h1>
                  <button
                    type="button"
                    onClick={() => setStage("passage")}
                    className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D50AE7] bg-[#D50AE7] px-8 py-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-white"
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
                        Hall of Fame
                      </span>
                    </h1>
                    <p className="mx-auto max-w-lg text-sm text-neutral-300 drop-shadow sm:text-base">
                      Honoring Denver&apos;s defining artists, innovators, venues, and cultural leaders.
                    </p>

                    <div className="flex flex-col items-center justify-center gap-4 pt-2">
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => setStage("passage")}
                        className="group relative z-30 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#D50AE7]/70 bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#a855f7] px-9 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.24em] text-white shadow-[0_0_32px_rgba(213,10,231,0.5)] transition-all hover:scale-105 hover:shadow-[0_0_44px_rgba(213,10,231,0.75)]"
                      >
                        Enter
                        <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                      </button>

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
                    Entering automatically in 7.7s
                  </p>
                </div>
              </AstralShell>
            </WebGLBoundary>
          </motion.section>
        ) : (
          <motion.section
            key="hof-live-passage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex min-h-[calc(100dvh-5rem)] w-full items-center justify-center overflow-hidden bg-black"
          >
            {/* Full-bleed Live Passage Tunnel Backdrop (Passage View Only) */}
            <div className="absolute inset-0 z-0">
              <WebGLBoundary fallback={<div className="h-full w-full bg-black" />}>
                <PassageGallery
                  items={items}
                  colors={["#D50AE7", "#a855f7"]}
                  backgroundColor="#000000"
                  photoFill={0.36}
                  accentFill={0.09}
                  lineOpacity={0.14}
                  speed={0.55}
                  boost={3}
                  fog={1.05}
                  focusOnClick={false}
                  captions={false}
                  wheel={false}
                  interactive={false}
                  className="h-full w-full"
                />
              </WebGLBoundary>
            </div>

            {/* Full-frame Frosted Glass Gloss-Out Veil */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/55 via-[#130421]/45 to-black/75 backdrop-blur-[5px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(125deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.03)_24%,transparent_48%,rgba(213,10,231,0.1)_100%)]"
            />

            {/* Centered Gloss-Out "Coming Soon! Request to be Notified" Card */}
            <div className="relative z-20 mx-auto w-full max-w-2xl px-5 py-16 sm:px-8">
              <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-black/55 p-7 text-center shadow-[0_0_80px_rgba(213,10,231,0.25)] backdrop-blur-2xl sm:p-12">
                {/* Diagonal specular gloss highlight across card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-10 -top-24 h-56 -rotate-6 bg-gradient-to-b from-white/20 via-white/5 to-transparent blur-md"
                />

                <div className="relative z-10 space-y-6">
                  {/* Pulsing Coming Soon Pill */}
                  <div className="inline-flex items-center gap-2.5 rounded-full border border-[#D50AE7]/50 bg-purple-950/60 px-4 py-1.5 backdrop-blur-xl">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D50AE7] opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D50AE7]" />
                    </span>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#f5d0fe]">
                      Coming Soon!
                    </span>
                  </div>

                  <div className="space-y-3">
                    <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#d8b4fe]">
                      Denver Spotlight Awards · Archival Pantheon
                    </p>
                    <h1 className="font-impact text-4xl uppercase tracking-tight text-white sm:text-6xl">
                      <span className="bg-gradient-to-r from-white via-[#d8b4fe] to-[#D50AE7] bg-clip-text text-transparent">
                        Hall of Fame
                      </span>
                    </h1>
                    <p className="mx-auto max-w-lg text-sm leading-relaxed text-neutral-300 sm:text-base">
                      We are finalizing the permanent interactive Hall of Fame honoring Denver&apos;s defining artists, venues, and cultural pioneers. Request to be notified the moment the vault unlocks.
                    </p>
                  </div>

                  {/* Request to be Notified Form */}
                  <div className="mx-auto max-w-lg rounded-2xl border border-white/15 bg-black/60 p-4 text-left backdrop-blur-xl sm:p-5">
                    <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d8b4fe]">
                      <Bell className="h-3.5 w-3.5 text-[#D50AE7]" />
                      Request to be Notified
                    </div>
                    <SubscribeForm
                      sourcePage="/awards/hall-of-fame"
                      topic="hall_of_fame_notify"
                      buttonLabel="Notify Me"
                      placeholder="Enter your email address"
                      successMessage="You’re on the Hall of Fame VIP notify list! We’ll email you the moment the archive opens."
                    />
                  </div>

                  {/* Secondary Actions */}
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <Link
                      href="/awards/nominate"
                      className="group inline-flex items-center gap-2 rounded-full border border-[#D50AE7]/60 bg-[#9333ea]/30 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#D50AE7]/40"
                    >
                      Submit a Nomination
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link
                      href="/events/awards"
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#d8b4fe] transition hover:border-purple-400 hover:text-white"
                    >
                      Explore the Awards
                    </Link>
                    {!prefersReduced ? (
                      <button
                        type="button"
                        onClick={() => setStage("intro")}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-neutral-400 transition hover:border-purple-500/50 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay Intro
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
