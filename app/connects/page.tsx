import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import Facade from "@/components/home/Facade";
import SeasonBill from "@/components/home/SeasonBill";
import { spotlightConnectsBody } from "@/config/content";

export const metadata: Metadata = {
  title: "Spotlight Connects",
  description: spotlightConnectsBody,
};

/**
 * The Spotlight Connects summer-series homepage (formerly `/`), preserved as
 * its own address now that the homepage belongs to the Awards season.
 * Which show reads as "next" is derived from the clock — hourly is plenty.
 */
export const revalidate = 3600;

export default function ConnectsHome() {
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
