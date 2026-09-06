"use client";

import { org } from "@/config/organization";
import { spotlightConnectsBody } from "@/config/content";
import Section from "@/components/ui/Section";
import Eyebrow from "@/components/ui/Eyebrow";
import Button from "@/components/ui/Button";
import { useMediaQuery } from "@/lib/useMediaQuery";

/**
 * Homepage promo reel — copy on the left, muted looping video on the right.
 * Renders nothing if the deployment has no featured video configured
 * (white-label: media is optional per org).
 */
export default function FeaturedVideo() {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const video = org.media.featuredVideo;

  if (!video) return null;

  return (
    <Section className="border-t border-line">
      <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="text-center md:text-left">
          <Eyebrow className="mb-4 justify-center md:justify-start">
            Spotlight Connects
          </Eyebrow>
          <h2 className="font-impact text-display-sm uppercase text-ink">
            Meet the Headliners
          </h2>
          <p className="mx-auto mt-4 max-w-md text-body text-ink-muted md:mx-0">
            {spotlightConnectsBody}
          </p>
          <div className="mt-8 flex justify-center md:justify-start">
            <Button href="/events/spotlight-connects">See Upcoming Dates</Button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-sm overflow-hidden rounded-card border border-line bg-[#050505] md:mx-0 md:max-w-none">
          <video
            className="aspect-[9/16] w-full object-cover md:max-h-[640px]"
            src={video}
            autoPlay={!reduceMotion}
            muted
            loop
            playsInline
            controls={reduceMotion}
            aria-label="Spotlight Connects headliners promo"
          />
        </div>
      </div>
    </Section>
  );
}
