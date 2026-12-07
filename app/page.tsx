import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import AwardsHero from "@/components/home/AwardsHero";
import ArrivalIntro from "@/components/home/ArrivalIntro";
import CustomCursor from "@/components/react-bits/custom-cursor";

export const dynamic = "force-dynamic";

/**
 * Awards-season homepage. The Spotlight Connects summer homepage (Facade +
 * SeasonBill) now lives at /connects.
 *
 * ArrivalIntro plays the chrome-rings intro over the hero (full on a first
 * visit, 1.5s for repeat visitors) and zooms into it on Enter.
 *
 * CustomCursor renders a smooth spring-physics Cosmic Noir circle + center dot
 * cursor across the homepage hero (replacing the old GlyphStream trail).
 */
export default function Home() {
  return (
    <>
      <CustomCursor
        circleSize={42}
        dotSize={7}
        circleColor="rgba(213, 10, 231, 0.85)"
        dotColor="#f5d0fe"
        circleStiffness={190}
        circleDamping={22}
        elastic
      />
      <SiteMenu />
      <main className="flex-1">
        <ArrivalIntro>
          <div className="min-h-[100dvh]">
            <AwardsHero />
          </div>
        </ArrivalIntro>
      </main>
      <Footer />
    </>
  );
}
