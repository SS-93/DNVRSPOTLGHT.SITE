import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import ArtistSelfServiceForm from "./ArtistSelfServiceForm";
import type { HallOfFameInductee } from "@/lib/actions/hall-of-fame";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hall of Fame Artist Induction · Denver Spotlight",
  description: "Complete your official Denver Spotlight Hall of Fame artist profile and media links.",
};

export default async function HofInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) notFound();

  const { data: orgData } = await admin.from("organizations").select("config_overrides").limit(1).maybeSingle();
  const overrides = (orgData?.config_overrides as Record<string, any>) ?? {};
  const list = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const inductee = list.find((i) => i.inviteToken === token);
  if (!inductee) notFound();

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteMenu />
      <main className="mx-auto max-w-2xl px-6 py-12 md:py-16">
        <ArtistSelfServiceForm inductee={inductee} token={token} />
      </main>
      <Footer />
    </div>
  );
}
