"use client";

import Image from "next/image";
import { org } from "@/config/organization";
import ParticleImage from "@/components/react-bits/particle-image";
import WebGLBoundary from "@/components/site/WebGLBoundary";
import Button from "@/components/ui/Button";
import Eyebrow from "@/components/ui/Eyebrow";
import { useMediaQuery } from "@/lib/useMediaQuery";

/**
 * Home hero. Centerpiece is the current activation's wordmark dissolved into
 * a GPU particle field (React Bits Pro · Particle Image), held in a fixed
 * wide-strip panel (the source art is pre-cropped to just the SPOTLIGHT /
 * CONNECTS lines, edge-to-edge — see spotlight-connects-particle-strip.png)
 * so the shader's cover-crop stays predictable on every viewport.
 *
 * The particle simulation is skipped — falling back to the plain logo — when
 * the visitor prefers reduced motion or is on a small/likely-low-power
 * viewport (<768px). This keeps the WCAG 2.1 AA motion requirement and the
 * mobile-first perf budget without a second hand-authored hero.
 */
export default function Hero() {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isSmallViewport = useMediaQuery("(max-width: 767px)");
  const skipParticles = reduceMotion || isSmallViewport;

  const staticLogo = (
    <div className="relative aspect-[2172/673] w-full overflow-hidden rounded-card">
      <Image
        src={org.logos.particleSource}
        alt={`${org.name} — Spotlight Connects, a summer series`}
        fill
        priority
        className="object-contain"
      />
    </div>
  );

  return (
    <section className="relative overflow-hidden px-6 py-16 md:py-24">
      {/* Brand gradient wash, heavily darkened so the particles stay legible. */}
      <div className="hero-gradient pointer-events-none absolute inset-0 opacity-25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-background" />

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
        <Eyebrow className="mb-6">Community · Culture · Connection</Eyebrow>

        {skipParticles ? (
          staticLogo
        ) : (
          <WebGLBoundary fallback={staticLogo}>
            <ParticleImage
              className="w-full rounded-card"
              imageUrl={org.logos.particleSource}
              width="100%"
              height="auto"
              backgroundColor="transparent"
              particleCount={250000}
              particleSize={2}
              particleOpacity={0.55}
              speed={1}
              noiseScale={0.004}
              noiseStrength={0.04}
              damping={0.98}
              lifespan={400}
              showImage
              imageOpacity={0.9}
              cursorInteraction
              cursorStrength={0.09}
              cursorRadius={110}
              dpr={2}
            >
              {/* Keeps the panel at the logo strip's ratio without a fixed height. */}
              <div className="aspect-[2172/673] w-full" aria-hidden />
              <span className="sr-only">
                {org.name} — Spotlight Connects, a summer series
              </span>
            </ParticleImage>
          </WebGLBoundary>
        )}

        <h1 className="mt-10 font-impact text-display uppercase text-ink">
          Connecting Denver&rsquo;s Creative Community
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-body-lg text-ink-muted">
          {org.name} creates opportunities for local artists, creatives,
          entrepreneurs, and community members to connect, collaborate, and be
          celebrated through events and experiences across Denver.
        </p>

        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Button href="/events">Upcoming Events</Button>
          <Button href="/get-involved" variant="ghost">
            Get Involved
          </Button>
        </div>
      </div>
    </section>
  );
}
