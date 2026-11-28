import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Facade from "@/components/home/Facade";
import SeasonBill from "@/components/home/SeasonBill";

/**
 * Which show reads as "next" is derived from the clock, so this page can't be
 * frozen at build time. It changes four times a season — hourly is plenty.
 *
 * L1: this flips to the styled Awards home once the /wf wireframes are
 * approved. The Connects experience already lives at /events/spotlight-connects.
 */
export const revalidate = 3600;

export default function Home() {
  return (
    <>
      <SiteMenu />
      <main className="flex-1">
        <Facade />
        <SeasonBill />
      </main>
      <Footer />
    </>
  );
}
