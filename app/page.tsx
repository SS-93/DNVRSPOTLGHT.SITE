import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import AwardsHero from "@/components/home/AwardsHero";
import ArrivalIntro from "@/components/home/ArrivalIntro";
import GlyphStream from "@/components/ui/glyph-stream";

export const dynamic = "force-dynamic";

/**
 * Awards-season homepage. The Spotlight Connects summer homepage (Facade +
 * SeasonBill) now lives at /connects.
 *
 * ArrivalIntro plays the chrome-rings intro over the hero (full on a first
 * visit, 1.5s for repeat visitors) and zooms into it on Enter.
 *
 * GlyphStream paints a violet glyph trail over the hero: it follows the cursor
 * on desktop, wanders on its own (autoplay) when idle / on touch, and splashes
 * on click/tap. Its canvas is pointer-events:none, so the form and buttons stay
 * fully clickable; it renders nothing under prefers-reduced-motion.
 */
export default function Home() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <ArrivalIntro>
          <GlyphStream
            className="min-h-screen"
            colors={["#D50AE7", "#F262FF"]}
            characters="VOTE NOW"
            cellSize={12}
            cellRadius={0}
            edgeSoftness={0}
            breakup={0.8}
            autoplay
          >
            <AwardsHero />
          </GlyphStream>
        </ArrivalIntro>
      </main>
      <Footer />
    </>
  );
}
