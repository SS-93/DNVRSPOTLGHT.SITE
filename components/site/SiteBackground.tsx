"use client";

import ChromaWaves from "@/components/react-bits/chroma-waves";
import WebGLBoundary from "@/components/site/WebGLBoundary";
import { useMediaQuery } from "@/lib/useMediaQuery";

/**
 * Sitewide ambient background — mounted once in the root layout, behind every
 * page. Because every surface component (Header, Footer, Card, form fields)
 * already paints its own opaque background, this only ever shows through in
 * the negative space around them: page margins, section padding, the air
 * around body text. That's deliberate — it's meant to read as atmosphere, not
 * compete with foreground content or the site's other signature moments (the
 * homepage particle wordmark, the hero video).
 *
 * Tuned to the reactbits.dev demo's own default settings (see Assets
 * screenshot) — white on violet (#FFFFFF / #8B5CF6), full opacity — rather
 * than a darkened/branded variant, per direct request for a lighter site.
 *
 * The wrapper div's own bg-background is the fallback: it's what's visible
 * before the canvas mounts, under prefers-reduced-motion, and in the (very
 * unlikely) case WebGL isn't available.
 */
export default function SiteBackground() {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  return (
    <div className="fixed inset-0 -z-10 bg-background" aria-hidden>
      {!reduceMotion && (
        <WebGLBoundary>
          <ChromaWaves
            backgroundColor="#8B5CF6"
            color="#FFFFFF"
            speed={0.5}
            waveFrequency={0.2}
            waveAmplitude={0.3}
            distortion={1.5}
            chromaShift={0.25}
            noiseLevel={0.1}
            flatness={1.0}
            opacity={1.0}
            quality="low"
          />
        </WebGLBoundary>
      )}
    </div>
  );
}
