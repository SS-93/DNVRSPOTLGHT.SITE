"use client";

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

/**
 * Adapted from the ReactBits "ClickStack" community snippet. Two changes
 * from the original, both needed to drive a real multi-step form instead of
 * a decorative image gallery:
 *
 *  - `next()` / `prev()` are exposed via a ref instead of only a container
 *    onClick — a step wizard needs a dedicated Next/Back button (clicking
 *    anywhere on a card full of form inputs would be a misclick trap), and
 *    it needs to go backwards, which the original one-directional cycle
 *    can't do.
 *  - `onFrontChange` reports the front card's original index, so the parent
 *    can show "Step 2 / 3" and run that step's field validation before
 *    calling `next()`.
 *
 * The original's bespoke fade-out-then-reorder timeline for `cycle()` is
 * replaced with one symmetric `settle()` animation shared by next/prev —
 * simpler, and it's what makes prev() possible without a second bespoke
 * timeline.
 */

export interface ClickStackHandle {
  next: () => void;
  prev: () => void;
}

export interface ClickStackProps {
  items?: React.ReactNode[];
  cardWidth?: number | string;
  cardHeight?: number | string;
  spreadX?: number;
  spreadY?: number;
  duration?: number;
  ease?: string;
  borderRadius?: number;
  shadowBlur?: number;
  shadowOpacity?: number;
  cardColor?: string;
  visibleCount?: number;
  depthScale?: number;
  depthOpacity?: number;
  className?: string;
  cardClassName?: string;
  opacity?: number;
  /** Clicking the stack itself advances it, like the original snippet.
   *  Off by default here — a form's front card is full of inputs, so
   *  navigation should come from an explicit Next/Back button instead. */
  clickToAdvance?: boolean;
  /** Fires with the front card's original index whenever it changes
   *  (including on mount), so a parent can sync a step indicator. */
  onFrontChange?: (index: number) => void;
}

const SWATCHES = ["01", "02", "03", "04", "05", "06"];

const BUILTIN_CARDS = SWATCHES.map((id) => (
  <div
    key={id}
    style={{
      background: "#ffffff",
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#000000",
      fontSize: 56,
      fontWeight: 700,
      fontFamily: "system-ui, sans-serif",
      userSelect: "none",
    }}
  >
    {id}
  </div>
));

const ClickStack = forwardRef<ClickStackHandle, ClickStackProps>(function ClickStack(
  {
    items,
    cardWidth = 250,
    cardHeight = 300,
    spreadX = 20,
    spreadY = -20,
    duration = 0.35,
    ease = "power3.out",
    borderRadius = 24,
    shadowBlur = 30,
    shadowOpacity = 0.3,
    cardColor = "#ffffff",
    visibleCount = 5,
    depthScale = 0.08,
    depthOpacity = 0,
    className,
    cardClassName,
    opacity = 1,
    clickToAdvance = true,
    onFrontChange,
  },
  ref,
) {
  const cards = items ?? BUILTIN_CARDS;
  const total = cards.length;
  const vis = Math.min(visibleCount, total);

  const seq = useRef<number[]>([]);
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const cfg = useRef({ spreadX, spreadY, depthScale, depthOpacity, vis, duration, ease });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cfg.current = { spreadX, spreadY, depthScale, depthOpacity, vis, duration, ease };
  });

  const arrange = useCallback((animate: boolean) => {
    const c = cfg.current;
    seq.current.forEach((itemIdx, rank) => {
      const el = nodes.current[itemIdx];
      if (!el) return;

      if (rank >= c.vis) {
        gsap.set(el, { opacity: 0, visibility: "hidden", zIndex: -1 });
        return;
      }

      const target = {
        x: rank * c.spreadX,
        y: rank * c.spreadY,
        scale: 1 - rank * c.depthScale,
        opacity: Math.max(0, 1 - rank * c.depthOpacity),
        visibility: "visible" as const,
        zIndex: c.vis - rank,
        rotation: 0,
      };

      if (animate) {
        gsap.to(el, { ...target, duration: c.duration, ease: c.ease });
      } else {
        gsap.set(el, target);
      }
    });
  }, []);

  useEffect(() => {
    seq.current = Array.from({ length: total }, (_, i) => i);
    arrange(false);
    if (containerRef.current) containerRef.current.style.visibility = "visible";
    onFrontChange?.(seq.current[0] ?? 0);
    // Only re-seed the sequence when the card count itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, arrange]);

  useEffect(() => {
    if (seq.current.length > 0) arrange(false);
  }, [spreadX, spreadY, depthScale, depthOpacity, vis, arrange]);

  useEffect(() => {
    const refs = nodes.current;
    return () => {
      refs.forEach((el) => {
        if (el) gsap.killTweensOf(el);
      });
    };
  }, []);

  const goTo = useCallback(
    (direction: 1 | -1) => {
      if (total < 2) return;
      if (direction === 1) {
        const moved = seq.current.shift()!;
        seq.current.push(moved);
      } else {
        const moved = seq.current.pop()!;
        seq.current.unshift(moved);
      }
      arrange(true);
      onFrontChange?.(seq.current[0] ?? 0);
    },
    [arrange, onFrontChange, total],
  );

  useImperativeHandle(ref, () => ({ next: () => goTo(1), prev: () => goTo(-1) }), [goTo]);

  return (
    <div
      ref={containerRef}
      onClick={clickToAdvance ? () => goTo(1) : undefined}
      className={cn(
        "relative flex h-full w-full items-center justify-center",
        clickToAdvance && "cursor-pointer",
        className,
      )}
      style={{ opacity, visibility: "hidden" }}
    >
      {cards.map((content, idx) => (
        <div
          key={idx}
          ref={(el) => {
            nodes.current[idx] = el;
          }}
          className={cn("absolute overflow-auto", cardClassName)}
          style={{
            width: cardWidth,
            height: cardHeight,
            borderRadius,
            background: cardColor,
            boxShadow: `0 ${Math.round(shadowBlur * 0.15)}px ${Math.round(
              shadowBlur * 0.5,
            )}px rgba(0,0,0,${(shadowOpacity * 0.5).toFixed(2)}), 0 ${Math.round(shadowBlur * 0.4)}px ${shadowBlur}px rgba(0,0,0,${shadowOpacity})`,
            willChange: "transform, opacity",
          }}
        >
          {content}
        </div>
      ))}
    </div>
  );
});

export default ClickStack;
