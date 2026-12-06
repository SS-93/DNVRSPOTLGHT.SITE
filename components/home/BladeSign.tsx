"use client";

import { org } from "@/config/organization";
import { cn } from "@/lib/utils";
import ThreeDLetterSwap from "@/components/react-bits/3d-letter-swap";

/**
 * The org's name set as a vertical 3D letter swap blade sign — positioned to the
 * left of the glass show card and to the left of the hero video.
 * Features crisp, readable typography with perpetual 3D flipping on a loop,
 * transitioning from white/silver to neon purple in a glass track container.
 */
export default function BladeSign({ className }: { className?: string }) {
  return (
    <aside
      aria-label={`${org.name} Signage`}
      className={cn(
        "relative flex flex-col items-center justify-center self-center select-none py-2",
        className,
      )}
    >
      {/* Perpetual 3D Letter Swap */}
      <ThreeDLetterSwap
        vertical={true}
        loop={true}
        loopInterval={1800}
        holdDuration={1000}
        initialDelay={600}
        staggerInterval={0.045}
        staggerOrigin="first"
        flipDirection="top"
        frontFaceClassName="font-impact uppercase tracking-[0.16em] text-[clamp(1.35rem,3.2vh,2.25rem)] leading-tight bg-gradient-to-b from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent"
        backFaceClassName="font-impact uppercase tracking-[0.16em] text-[clamp(1.35rem,3.2vh,2.25rem)] leading-tight bg-gradient-to-b from-white via-purple-300 to-[#d50ae7] bg-clip-text text-transparent drop-shadow-[0_0_14px_rgba(213, 10, 231,0.7)]"
        className="flex flex-col items-center justify-center"
      >
        DENVER SPOTLIGHT
      </ThreeDLetterSwap>

      {/* Accessible screen-reader label */}
      <span className="sr-only">{org.name}</span>
    </aside>
  );
}
