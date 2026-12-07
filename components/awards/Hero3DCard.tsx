"use client";

import React, { useRef, useState, useCallback } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Hero3DCardProps {
  href: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  live?: boolean;
  className?: string;
  horizontal?: boolean;
}

export default function Hero3DCard({
  href,
  eyebrow,
  title,
  body,
  cta,
  live = false,
  className,
  horizontal = false,
}: Hero3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)");
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const canHoverTilt = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || !canHoverTilt()) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Calculate rotation (-8 to 8 deg for subtle, elegant 3D pop)
    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;

    // Calculate glare position in percent
    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;

    setTransform(`perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.025, 1.025, 1.025)`);
    setGlare({ x: glareX, y: glareY, opacity: 0.85 });
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (!canHoverTilt()) return;
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
    setTransform("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)");
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn("relative rounded-card transition-transform duration-300 ease-out will-change-transform", className)}
      style={{
        transform,
        transformStyle: "preserve-3d",
      }}
    >
      <Link
        href={href}
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-card border border-[#a855f7]/25 bg-black/65 p-5 text-left backdrop-blur-md transition-all duration-300 hover:border-[#a855f7]/70 hover:shadow-[0_0_30px_rgba(168, 85, 247,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a855f7] sm:p-6",
          horizontal && "sm:flex-row sm:items-center sm:gap-6",
          isHovered && "border-[#a855f7]/60 bg-black/75"
        )}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Dynamic 3D Glare Light following cursor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-card transition-opacity duration-300"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(circle 320px at ${glare.x}% ${glare.y}%, rgba(168, 85, 247, 0.22) 0%, rgba(213, 10, 231, 0.08) 45%, transparent 75%)`,
          }}
        />

        {/* Ambient Top Edge Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#a855f7]/40 to-transparent transition-opacity duration-300 group-hover:via-[#a855f7]/80"
        />

        {/* Elevated Content Layer */}
        <div
          className={cn("relative z-20 flex flex-1 flex-col", horizontal && "sm:flex-row sm:items-center sm:gap-6")}
          style={{ transform: isHovered ? "translateZ(30px)" : undefined }}
        >
          <div className="flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 font-mono text-eyebrow uppercase tracking-[0.18em] text-[#a855f7] sm:tracking-[0.3em]">
              <span>{eyebrow}</span>
              {live && (
                <>
                  <style jsx>{`
                    @keyframes subtleRingCycle {
                      0%, 100% {
                        border-color: rgba(52, 211, 153, 0.45);
                        box-shadow: 0 0 10px -2px rgba(52, 211, 153, 0.22);
                        color: rgba(167, 243, 208, 0.9);
                      }
                      33% {
                        border-color: rgba(255, 255, 255, 0.5);
                        box-shadow: 0 0 12px -2px rgba(255, 255, 255, 0.22);
                        color: rgba(255, 255, 255, 0.95);
                      }
                      66% {
                        border-color: rgba(161, 161, 170, 0.4);
                        box-shadow: 0 0 10px -2px rgba(161, 161, 170, 0.18);
                        color: rgba(212, 212, 216, 0.85);
                      }
                    }
                    @keyframes subtleDotCycle {
                      0%, 100% {
                        background-color: rgb(52, 211, 153);
                      }
                      33% {
                        background-color: rgb(255, 255, 255);
                      }
                      66% {
                        background-color: rgb(212, 212, 216);
                      }
                    }
                    .subtle-live-ring {
                      animation: subtleRingCycle 7s ease-in-out infinite;
                    }
                    .subtle-live-dot {
                      animation: subtleDotCycle 7s ease-in-out infinite;
                    }
                  `}</style>
                  <span className="subtle-live-ring inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border bg-black/50 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider backdrop-blur-sm transition-colors">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="subtle-live-dot absolute inline-flex h-full w-full animate-ping rounded-full opacity-50" />
                      <span className="subtle-live-dot relative inline-flex h-1.5 w-1.5 rounded-full" />
                    </span>
                    NOW OPEN
                  </span>
                </>
              )}
            </span>

            <span className="mt-3 block font-heading text-title font-semibold text-ink transition-colors group-hover:text-white">
              {title}
            </span>
            <span className="mt-2 block text-body text-ink-muted">
              {body}
            </span>
          </div>

          <span
            className={cn(
              "mt-5 font-mono text-xs uppercase tracking-wider text-ink transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#a855f7]",
              horizontal && "shrink-0 sm:mt-0"
            )}
            style={{ transform: isHovered ? "translateZ(40px)" : undefined }}
          >
            {cta} →
          </span>
        </div>
      </Link>
    </div>
  );
}
