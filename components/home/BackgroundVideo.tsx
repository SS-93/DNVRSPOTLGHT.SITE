"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/lib/useMediaQuery";

/**
 * The hero's window onto the programming: a vertical promo clip that bleeds off
 * the viewport edges.
 *
 * Three things this has to get right, in order of how badly they bite:
 *
 * 1. Weight. The clip is the largest asset on the homepage, so it must never be
 *    the thing the page waits on. It fades in only once the browser says it can
 *    play; until then the poster (or flat black) holds the frame.
 * 2. Autoplay. iOS refuses to autoplay unless the video is BOTH muted and
 *    playsInline — omit either and the hero is a still frame on every iPhone.
 * 3. Motion preference. Under prefers-reduced-motion nothing plays at all; the
 *    poster stands in and the element is inert.
 *
 * TODO(poster): no poster is configured yet because this machine has no ffmpeg
 * to pull a first frame. Generate one and set `org.media.heroPoster` — it is
 * the single biggest LCP win available on this page.
 */
export default function BackgroundVideo({
  src,
  poster,
  className,
}: {
  src: string;
  poster?: string;
  className?: string;
}) {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [ready, setReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // If the clip is already buffered (bfcache, client-side nav), `canPlay` may
  // have fired before this mounted — check readyState so it can't hang unseen.
  useEffect(() => {
    const el = videoRef.current;
    if (el && el.readyState >= 3) setReady(true);
  }, []);

  if (reduceMotion) {
    return (
      <div
        className={cn("bg-[#050505]", className)}
        style={
          poster
            ? { backgroundImage: `url(${poster})`, backgroundSize: "cover", backgroundPosition: "center" }
            : undefined
        }
        aria-hidden
      />
    );
  }

  return (
    <div className={cn("bg-[#050505]", className)} aria-hidden>
      <video
        ref={videoRef}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-700",
          ready ? "opacity-100" : "opacity-0",
        )}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        onCanPlay={() => setReady(true)}
        tabIndex={-1}
      />
    </div>
  );
}
