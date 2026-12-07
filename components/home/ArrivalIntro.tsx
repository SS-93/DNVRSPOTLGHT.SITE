"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import ChromeOrbit, { type ChromeOrbitHandle } from "@/components/ui/chrome-orbit";
import WebGLBoundary from "@/components/site/WebGLBoundary";
import { awardsSeason } from "@/config/content";
import { cn } from "@/lib/utils";

/**
 * Homepage arrival intro: copper chrome rings orbit, collapse into one halo,
 * then the visitor clicks / taps "Enter" and the rings rush past the camera
 * (zoom + blur) as the Awards hero resolves underneath.
 *
 * - First visit: full intro (~4.5s to the Enter prompt; waits for a click).
 * - Repeat visit (localStorage): 1.5s version: rings collapse and it enters
 *   on its own (a click enters sooner).
 * - "Skip intro" and Esc always work. Reduced motion or no WebGL → no intro.
 *
 * The overlay is server-rendered as a plain black layer so the hero never
 * flashes before hydration. Two CSS guards keep it from ever trapping anyone:
 * it's hidden under <noscript> and under prefers-reduced-motion, and a 15s
 * failsafe animation hides it unless the client marks it `data-live`.
 */

type Phase = "boot" | "orbit" | "ready" | "leaving" | "done";

const SEEN_KEY = "ds-intro-seen-v1";
/** Free orbit before the rings collapse (full intro). */
const FULL_COLLAPSE_MS = 3000;
/** Spring settle time after align() before the Enter prompt shows. */
const SETTLE_MS = 1300;
/** Repeat visitors: collapse almost at once, auto-enter at 1.5s. */
const SHORT_COLLAPSE_MS = 200;
const SHORT_TOTAL_MS = 1500;
/** Must match .ds-zoom-out in globals.css. */
const LEAVE_MS = 900;

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function ArrivalIntro({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("boot");
  const [mode, setMode] = useState<"full" | "short">("full");
  // Bumped when the hero is revealed so its entrance animations replay
  // (they'd otherwise have finished, unseen, under the overlay).
  const [revealKey, setRevealKey] = useState(0);
  const orbit = useRef<ChromeOrbitHandle>(null);
  const enterButton = useRef<HTMLButtonElement>(null);
  const phaseRef = useRef<Phase>("boot");

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const leave = useCallback(() => {
    const p = phaseRef.current;
    if (p !== "orbit" && p !== "ready") return;
    phaseRef.current = "leaving";
    setRevealKey((k) => k + 1);
    setPhase("leaving");
  }, []);

  const skip = useCallback(() => {
    if (phaseRef.current === "done") return;
    phaseRef.current = "done";
    setRevealKey((k) => k + 1);
    setPhase("done");
  }, []);

  // Decide once, on the client: full / short / none.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || !hasWebGL()) {
        setPhase("done");
        return;
      }
      let seen = false;
      try {
        seen = window.localStorage.getItem(SEEN_KEY) === "1";
        window.localStorage.setItem(SEEN_KEY, "1");
      } catch {
        // Private mode / storage blocked: treat as a first visit.
      }
      setMode(seen ? "short" : "full");
      setPhase("orbit");
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Orbit → collapse → (full) Enter prompt / (short) auto-enter.
  useEffect(() => {
    if (phase !== "orbit") return;
    const full = mode === "full";
    const collapse = window.setTimeout(
      () => orbit.current?.align(),
      full ? FULL_COLLAPSE_MS : SHORT_COLLAPSE_MS,
    );
    const next = window.setTimeout(
      () => (full ? setPhase((p) => (p === "orbit" ? "ready" : p)) : leave()),
      full ? FULL_COLLAPSE_MS + SETTLE_MS : SHORT_TOTAL_MS,
    );
    return () => {
      window.clearTimeout(collapse);
      window.clearTimeout(next);
    };
  }, [phase, mode, leave]);

  useEffect(() => {
    if (phase === "ready") enterButton.current?.focus({ preventScroll: true });
    if (phase !== "leaving") return;
    const t = window.setTimeout(() => setPhase("done"), LEAVE_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Esc skips; page scroll is locked while the overlay is up.
  useEffect(() => {
    if (phase === "done") return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, skip]);

  const live = phase !== "boot";
  const showRings = phase === "orbit" || phase === "ready" || phase === "leaving";

  return (
    <>
      {phase !== "done" && (
        <div
          id="ds-intro"
          data-live={live ? "" : undefined}
          role="dialog"
          aria-modal="true"
          aria-label={`${awardsSeason.edition} ${awardsSeason.title}: intro`}
          onClick={phase === "ready" ? leave : undefined}
          className={cn(
            "fixed inset-0 z-[200] overflow-hidden bg-black",
            phase === "ready" && "cursor-pointer",
            phase === "leaving" && "ds-zoom-out pointer-events-none",
          )}
        >
          <noscript>
            <style>{"#ds-intro{display:none!important}"}</style>
          </noscript>

          {/* Soft copper floor so the chrome has something to reflect into. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(147, 51, 234,0.14)_0%,transparent_60%)]"
          />

          {showRings && (
            <WebGLBoundary>
              <div className="ds-fade-in absolute inset-0">
              <ChromeOrbit
                ref={orbit}
                className="absolute inset-0 h-full min-h-0"
                colors={["#FF7A27", "#FFD27A"]}
                rings={4}
                size={0.95}
                bandWidth={0.1}
                spacing={0.085}
                clickAlign={false}
                alignHold={0}
                // Built-in intro off: it re-releases the rings for its first ~3s
                // of animation time, which can cancel our align() on slow
                // devices. The wrapper fades the rings in instead.
                intro={false}
                haloTilt={64}
                quality={mode === "full" ? 1 : 0.75}
              />
              </div>
            </WebGLBoundary>
          )}

          {/* Copy sits above the rings; only the buttons take pointer events. */}
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
            <p
              className={cn(
                "font-mono text-eyebrow uppercase tracking-[0.3em] text-ink-muted transition-opacity duration-700",
                live ? "opacity-100" : "opacity-0",
              )}
            >
              Denver Spotlight presents
            </p>
            {phase === "ready" && (
              <>
                <p className="ds-rise mt-4 font-heading text-headline font-semibold text-[#a855f7]">
                  The {awardsSeason.edition}
                </p>
                <p
                  className="ds-rise mt-1 font-impact text-[clamp(2rem,7vw,4.5rem)] uppercase leading-[0.92]"
                  style={{ animationDelay: "120ms" }}
                >
                  {awardsSeason.title}
                </p>
                <button
                  ref={enterButton}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    leave();
                  }}
                  className="ds-rise pointer-events-auto mt-8 rounded-pill border border-[#a855f7]/60 bg-black/50 px-7 py-3 font-mono text-xs uppercase tracking-[0.3em] text-white backdrop-blur transition-colors hover:border-[#a855f7] hover:bg-[#a855f7]/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a855f7]"
                  style={{ animationDelay: "260ms" }}
                >
                  Enter
                </button>
                <p
                  className="ds-rise mt-3 font-mono text-[10px] uppercase tracking-[0.25em] text-ink-faint"
                  style={{ animationDelay: "380ms" }}
                >
                  Tap anywhere to enter
                </p>
              </>
            )}
          </div>

          {(phase === "orbit" || phase === "ready") && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                skip();
              }}
              className="absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-20 rounded-pill border border-white/15 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.25em] text-ink-muted transition-colors hover:border-white/40 hover:text-white"
            >
              Skip intro
            </button>
          )}
        </div>
      )}

      <div key={revealKey} className={revealKey > 0 ? "ds-zoom-in" : undefined}>
        {children}
      </div>
    </>
  );
}
