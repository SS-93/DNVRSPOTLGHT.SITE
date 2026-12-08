"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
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
  /** Stagger offset (ms) for the idle metallic sheen sweep across sibling cards. */
  shimmerDelayMs?: number;
}

/**
 * Graphite / gunmetal-grey metallic foil stops & soft specular sheen band
 * adapted from the brushed-foil finish (without any scratch-off mechanic).
 */
const GUNMETAL_STOPS: ReadonlyArray<readonly [number, string]> = [
  [0, "#2A2C31"],
  [0.18, "#4A4D55"],
  [0.38, "#33363C"],
  [0.55, "#585B64"],
  [0.76, "#25272B"],
  [1, "#41444B"],
];

/**
 * Reversed-order Cosmic Noir spectral sheen band across the brushed gunmetal
 * surface: pale lavender -> bright magenta -> violet -> deep royal purple
 * (inverted direction and hue order compared to the standard form fields).
 */
const REVERSED_SPECTRAL_BAND: ReadonlyArray<readonly [number, string]> = [
  [0, "rgba(147,51,234,0)"],
  [0.26, "rgba(245,208,254,0.18)"],
  [0.42, "rgba(213,10,231,0.28)"],
  [0.5, "rgba(255,255,255,0.34)"],
  [0.58, "rgba(168,85,247,0.28)"],
  [0.74, "rgba(147,51,234,0.16)"],
  [1, "rgba(147,51,234,0)"],
];

const SWEEP_MS = 2600;
const SWEEP_GAP = 5200;
const SWEEP_CYCLE = SWEEP_MS + SWEEP_GAP;
const BAND_ANGLE = -0.36;

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Deterministic PRNG so brushed-metal grain is crisp and stable across resizes. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildBrushedGunmetalPlate(width: number, height: number, dpr: number) {
  const plate = document.createElement("canvas");
  plate.width = Math.max(1, Math.round(width * dpr));
  plate.height = Math.max(1, Math.round(height * dpr));
  const ctx = plate.getContext("2d");
  if (!ctx) return plate;

  ctx.scale(dpr, dpr);

  // 1. Multi-stop diagonal gunmetal-grey metallic gradient
  const grad = ctx.createLinearGradient(0, 0, width * 0.95, height);
  for (const [pos, color] of GUNMETAL_STOPS) {
    grad.addColorStop(pos, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle dark vignette at lower-left so white & zinc typography holds crisp AA+ contrast
  const vignette = ctx.createLinearGradient(0, 0, 0, height);
  vignette.addColorStop(0, "rgba(12, 13, 16, 0.24)");
  vignette.addColorStop(0.55, "rgba(12, 13, 16, 0.36)");
  vignette.addColorStop(1, "rgba(8, 9, 12, 0.56)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // 3. Brushed metallic horizontal micro-streaks
  const rand = mulberry32(Math.round(width * 31 + height * 17) || 4099);
  const streakCount = Math.min(260, Math.max(90, Math.round(height * 0.95)));
  ctx.lineWidth = 1;
  for (let i = 0; i < streakCount; i += 1) {
    const y = rand() * height;
    const x0 = rand() * width * 0.45 - width * 0.1;
    const len = width * (0.35 + rand() * 0.85);
    const bright = rand() > 0.48;
    const alpha = bright ? 0.025 + rand() * 0.045 : 0.03 + rand() * 0.055;
    ctx.strokeStyle = bright
      ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
      : `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + len, y + (rand() - 0.5) * 1.4);
    ctx.stroke();
  }

  // 4. Fine anodized metallic micro-grain speckles
  const speckCount = Math.min(900, Math.max(240, Math.round((width * height) / 140)));
  for (let i = 0; i < speckCount; i += 1) {
    const x = rand() * width;
    const y = rand() * height;
    const size = rand() > 0.82 ? 1.5 : 1;
    const bright = rand() > 0.5;
    const alpha = 0.025 + rand() * 0.045;
    ctx.fillStyle = bright
      ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
      : `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, size, size);
  }

  // 5. Crisp machined top specular rim + subtle bottom bevel shadow
  const rim = ctx.createLinearGradient(0, 0, 0, 14);
  rim.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  rim.addColorStop(0.22, "rgba(255, 255, 255, 0.05)");
  rim.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, width, 14);

  const bottomBevel = ctx.createLinearGradient(0, height - 18, 0, height);
  bottomBevel.addColorStop(0, "rgba(0, 0, 0, 0)");
  bottomBevel.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  ctx.fillStyle = bottomBevel;
  ctx.fillRect(0, height - 18, width, 18);

  return plate;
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
  shimmerDelayMs = 0,
}: Hero3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerXRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);

  const [transform, setTransform] = useState(
    "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
  );
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const canHoverTilt = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Render the brushed gunmetal-grey metallic surface + periodic & pointer-driven sheen band
  useEffect(() => {
    const host = cardRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let plate: HTMLCanvasElement | null = null;
    let rafId = 0;
    let smoothSheenX = -0.45;
    let smoothSheenAlpha = 0;
    const startOrigin = performance.now() - shimmerDelayMs;

    const drawSheenBand = (centerRatio: number, strength: number) => {
      if (strength <= 0.005 || width <= 0 || height <= 0) return;
      const diag = Math.hypot(width, height);
      const bandWidth = Math.max(130, diag * 0.42);
      const cx = width * centerRatio;
      const cy = height * 0.5;

      ctx.save();
      ctx.globalAlpha = strength;
      ctx.translate(cx, cy);
      ctx.rotate(BAND_ANGLE);

      const bandGrad = ctx.createLinearGradient(-bandWidth / 2, 0, bandWidth / 2, 0);
      for (const [pos, color] of REVERSED_SPECTRAL_BAND) {
        bandGrad.addColorStop(pos, color);
      }
      ctx.fillStyle = bandGrad;
      ctx.fillRect(-bandWidth / 2, -diag, bandWidth, diag * 2);
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      if (!plate || width <= 0 || height <= 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(plate, 0, 0, width, height);

      if (reducedMotion) {
        // Static subtle diagonal highlight under reduced motion
        drawSheenBand(0.32, 0.35);
        return;
      }

      if (isHoveredRef.current && pointerXRef.current !== null) {
        const targetX = pointerXRef.current;
        smoothSheenX += (targetX - smoothSheenX) * 0.16;
        smoothSheenAlpha += (0.95 - smoothSheenAlpha) * 0.18;
        drawSheenBand(smoothSheenX, smoothSheenAlpha);
      } else {
        const elapsed = ((now - startOrigin) % SWEEP_CYCLE + SWEEP_CYCLE) % SWEEP_CYCLE;
        if (elapsed < SWEEP_MS) {
          const progress = easeInOutCubic(elapsed / SWEEP_MS);
          // Sweep right-to-left (reversed direction) to match the counter-orbiting spectral border
          const sweepX = 1.35 - progress * 1.7;
          const fade = Math.sin(progress * Math.PI);
          smoothSheenX = sweepX;
          smoothSheenAlpha = fade * 0.85;
          drawSheenBand(sweepX, smoothSheenAlpha);
        } else if (smoothSheenAlpha > 0.01) {
          smoothSheenAlpha *= 0.86;
          drawSheenBand(smoothSheenX, smoothSheenAlpha);
        }
      }
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextW === width && nextH === height && nextDpr === dpr && plate) return;
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      plate = buildBrushedGunmetalPlate(width, height, dpr);
      renderFrame(performance.now());
    };

    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      renderFrame(performance.now());
    };
    motionQuery.addEventListener("change", onMotionChange);

    let running = true;
    const tick = (now: number) => {
      if (!running) return;
      if (!reducedMotion) {
        const elapsed = ((now - startOrigin) % SWEEP_CYCLE + SWEEP_CYCLE) % SWEEP_CYCLE;
        const activeSweep = elapsed < SWEEP_MS;
        if (isHoveredRef.current || activeSweep || smoothSheenAlpha > 0.01) {
          renderFrame(now);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [shimmerDelayMs]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || !canHoverTilt()) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Subtle 3D metallic plate tilt (-7 to 7 deg)
    const rotateX = ((y - centerY) / centerY) * -7;
    const rotateY = ((x - centerX) / centerX) * 7;

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;
    pointerXRef.current = x / Math.max(1, rect.width);

    setTransform(
      `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.022, 1.022, 1.022)`,
    );
    setGlare({ x: glareX, y: glareY, opacity: 0.9 });
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (!canHoverTilt()) return;
    isHoveredRef.current = true;
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    isHoveredRef.current = false;
    pointerXRef.current = null;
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
      className={cn(
        "ds-hero-spectral-card transition-transform duration-300 ease-out will-change-transform",
        className,
      )}
      style={{
        transform,
        transformStyle: "preserve-3d",
        animationDelay: shimmerDelayMs ? `${-shimmerDelayMs}ms, ${-Math.round(shimmerDelayMs * 0.65)}ms` : undefined,
      }}
    >
      <Link
        href={href}
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-card)-1.5px)] p-5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a855f7] sm:p-6",
          horizontal && "sm:flex-row sm:items-center sm:gap-6",
        )}
        style={{
          transformStyle: "preserve-3d",
          // Instant SSR metallic gunmetal fallback before brushed canvas hydrates
          backgroundImage:
            "linear-gradient(135deg, #2A2C31 0%, #4A4D55 18%, #33363C 38%, #585B64 55%, #25272B 76%, #41444B 100%)",
        }}
      >
        {/* Brushed Metallic Gunmetal Surface + Reversed Spectral Sheen Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full rounded-[calc(var(--radius-card)-1.5px)]"
        />

        {/* Inverted Spectral Edge Reflection following cursor on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-[calc(var(--radius-card)-1.5px)] transition-opacity duration-300"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(circle 340px at ${glare.x}% ${glare.y}%, rgba(147, 51, 234, 0.24) 0%, rgba(213, 10, 231, 0.16) 36%, rgba(245, 208, 254, 0.1) 62%, transparent 82%)`,
          }}
        />

        {/* Machined Metallic Top Edge Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[1px] bg-gradient-to-r from-white/10 via-white/55 to-white/10 transition-all duration-300 group-hover:via-[#e9d5ff]/85"
        />

        {/* Elevated Content Layer */}
        <div
          className={cn(
            "relative z-20 flex flex-1 flex-col",
            horizontal && "sm:flex-row sm:items-center sm:gap-6",
          )}
          style={{ transform: isHovered ? "translateZ(26px)" : undefined }}
        >
          <div className="flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 font-mono text-eyebrow uppercase tracking-[0.18em] text-[#d8b4fe] sm:tracking-[0.26em]">
              <span>{eyebrow}</span>
              {live && (
                <>
                  <style jsx>{`
                    @keyframes subtleRingCycle {
                      0%, 100% {
                        border-color: rgba(52, 211, 153, 0.5);
                        box-shadow: 0 0 10px -2px rgba(52, 211, 153, 0.24);
                        color: rgba(167, 243, 208, 0.95);
                      }
                      33% {
                        border-color: rgba(255, 255, 255, 0.55);
                        box-shadow: 0 0 12px -2px rgba(255, 255, 255, 0.24);
                        color: rgba(255, 255, 255, 0.96);
                      }
                      66% {
                        border-color: rgba(212, 212, 216, 0.45);
                        box-shadow: 0 0 10px -2px rgba(212, 212, 216, 0.18);
                        color: rgba(228, 228, 231, 0.9);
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
                  <span className="subtle-live-ring inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider backdrop-blur-sm transition-colors">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="subtle-live-dot absolute inline-flex h-full w-full animate-ping rounded-full opacity-50" />
                      <span className="subtle-live-dot relative inline-flex h-1.5 w-1.5 rounded-full" />
                    </span>
                    NOW OPEN
                  </span>
                </>
              )}
            </span>

            <span className="mt-3 block font-heading text-title font-semibold text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
              {title}
            </span>
            <span className="mt-2 block text-body text-zinc-200/90">
              {body}
            </span>
          </div>

          <span
            className={cn(
              "mt-5 inline-flex items-center font-mono text-xs uppercase tracking-wider text-white/95 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#e9d5ff]",
              horizontal && "shrink-0 sm:mt-0",
            )}
            style={{ transform: isHovered ? "translateZ(36px)" : undefined }}
          >
            {cta} →
          </span>
        </div>
      </Link>
    </div>
  );
}
