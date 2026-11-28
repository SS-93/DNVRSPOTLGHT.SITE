import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import AwardsHero from "@/components/home/AwardsHero";

/**
 * Awards-season homepage. The Spotlight Connects summer homepage (Facade +
 * SeasonBill) now lives at /connects.
 */
export default function Home() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <AwardsHero />
      </main>
      <Footer />
    </>
  );
}
