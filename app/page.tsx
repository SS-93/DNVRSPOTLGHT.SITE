import Navigation6 from "@/components/blocks/navigation-6";
import Footer from "@/components/site/Footer";
import AwardsHero from "@/components/home/AwardsHero";

/**
 * Awards-season homepage. The Spotlight Connects summer homepage (Facade +
 * SeasonBill) now lives at /connects.
 */
export default function Home() {
  return (
    <>
      <Navigation6 />
      <main className="flex-1">
        <AwardsHero />
      </main>
      <Footer />
    </>
  );
}
