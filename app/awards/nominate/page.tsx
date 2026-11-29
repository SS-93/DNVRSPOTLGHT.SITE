import type { Metadata } from "next";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import NominateForm from "./NominateForm";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getOrgId } from "@/lib/server/org";

export const metadata: Metadata = {
  title: "Nominate · Denver Spotlight Awards 2027",
  description: "Nominate an artist, musician, creator, or community hero for the 4th Annual Denver Spotlight Awards.",
};

export default async function NominatePage() {
  const admin = getSupabaseAdmin();
  const orgId = await getOrgId();

  let categories: { id: string; name: string; description: string | null }[] = [];

  if (admin && orgId) {
    const { data } = await admin
      .from("award_categories")
      .select("id, name, description")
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
      <main className="min-h-screen bg-black px-6 py-20 text-white sm:px-10 lg:px-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <span className="font-mono text-xs uppercase tracking-widest text-[#fb923c]">
              4th Annual Denver Spotlight Awards
            </span>
            <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Artist &amp; Creator Nomination
            </h1>
            <p className="mt-4 text-base text-zinc-400">
              Celebrate the individuals and collectives shaping Denver’s creative culture. Every nomination is reviewed under uniform guidelines by our committee.
            </p>
          </div>

          <NominateForm categories={categories} />
        </div>
      </main>
      <Footer />
    </>
  );
}
