import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import NominateForm from "./NominateForm";
import SilkWaves from "@/components/ui/silk-waves";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";
import { getAwardGroupTags } from "@/lib/actions/categories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nominate · Denver Spotlight Awards 2027",
  description: "Nominate an artist, musician, creator, or community hero for the 4th Annual Denver Spotlight Awards.",
};

export default async function NominatePage() {
  const admin = getSupabaseAdmin();
  const orgId = await getOrgId();
  const groupTags = await getAwardGroupTags();

  let categories: { id: string; name: string; description: string | null; group_tag: string | null }[] = [];

  if (admin && orgId) {
    const { data } = await admin
      .from("award_categories")
      .select("id, name, description, group_tag")
      .eq("org_id", orgId)
      .eq("is_open", true)
      .order("sort_order", { ascending: true });

    if (data) {
      categories = data;
    }
  }

  return (
    <>
      <SiteMenu />
      <main className="relative min-h-[100dvh] overflow-hidden bg-black px-4 py-10 text-white sm:px-6 sm:py-16 lg:px-16">
        <div className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={2.5} distortion={1.1} />
        </div>
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <span className="font-mono text-xs uppercase tracking-widest text-[#a855f7]">
              4th Annual Denver Spotlight Awards
            </span>
            <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Artist &amp; Creator Nomination
            </h1>
            <p className="mt-4 text-base text-zinc-400">
              Celebrate the individuals and collectives shaping Denver’s creative culture. Every nomination is reviewed under uniform guidelines by our committee.
            </p>
          </div>

          <NominateForm categories={categories} groupTags={groupTags} />
        </div>
      </main>
      <Footer />
    </>
  );
}
