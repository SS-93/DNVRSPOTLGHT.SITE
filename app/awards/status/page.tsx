import type { Metadata } from "next";
import Link from "next/link";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import StatusLookupForm from "./StatusLookupForm";
import SilkWaves from "@/components/ui/silk-waves";

export const metadata: Metadata = {
  title: "Look Up Nomination Status · Denver Spotlight Awards 2027",
  description: "Enter your private access token or code to look up your nomination status.",
};

export default function StatusLookupPage() {
  return (
    <>
      <SiteMenu />
      <main className="relative min-h-screen overflow-hidden bg-black px-6 py-20 text-white sm:px-10 lg:px-16">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={2.5} distortion={1.1} />
        </div>
        <div className="mx-auto max-w-xl text-center">
          <span className="font-mono text-xs uppercase tracking-widest text-[#a855f7]">
            Denver Spotlight Awards 2027
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Track Nomination Status
          </h1>
          <p className="mt-3 text-sm text-zinc-400">
            Enter the private access token provided on your nomination receipt or confirmation email.
          </p>

          <StatusLookupForm />

          <div className="mt-10 border-t border-white/10 pt-6">
            <p className="text-xs text-zinc-500">
              Need to submit a new nomination?{" "}
              <Link href="/awards/nominate" className="text-[#a855f7] hover:underline">
                Start a nomination here
              </Link>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
