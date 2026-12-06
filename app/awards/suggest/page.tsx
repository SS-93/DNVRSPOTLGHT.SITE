import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import SuggestForm from "./SuggestForm";
import SilkWaves from "@/components/ui/silk-waves";

export const metadata: Metadata = {
  title: "Submit a Category · Denver Spotlight Awards 2027",
  description: "Propose a new category for the 4th Annual Denver Spotlight Awards.",
};

export default function SuggestPage() {
  return (
    <>
      <SiteMenu />
      <main className="relative min-h-screen overflow-hidden bg-black px-6 py-20 text-white sm:px-10 lg:px-16">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.8} scale={2.5} distortion={1.1} />
        </div>
        <div className="mx-auto max-w-2xl">
          <div className="mb-10 text-center">
            <span className="font-mono text-xs uppercase tracking-widest text-[#a855f7]">
              4th Annual Denver Spotlight Awards
            </span>
            <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Submit a Category
            </h1>
            <p className="mt-4 text-base text-zinc-400">
              Think our awards are missing an important discipline or community distinction? Propose a category and tell us why Denver needs it.
            </p>
          </div>

          <SuggestForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
