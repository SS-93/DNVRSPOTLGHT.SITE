import Navigation6 from "@/components/blocks/navigation-6";
import Footer from "@/components/site/Footer";
import Facade from "@/components/home/Facade";
import SeasonBill from "@/components/home/SeasonBill";

/**
 * Which show reads as "next" is derived from the clock, so this page can't be
 * frozen at build time. It changes four times a season — hourly is plenty.
 */
export const revalidate = 3600;

export default function Home() {
  return (
    <>
      <Navigation6 />
      <main className="flex-1">
        <Facade />
        <SeasonBill />
      </main>
      <Footer />
    </>
  );
}
