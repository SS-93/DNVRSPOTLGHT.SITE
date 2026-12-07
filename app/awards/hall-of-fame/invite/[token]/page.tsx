import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import GlassCoins from "@/components/react-bits/glass-coins";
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
  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const list = (overrides.hall_of_fame as HallOfFameInductee[]) ?? [];

  const inductee = list.find((i) => i.inviteToken === token);
  if (!inductee) notFound();

  return (
    <div className="relative min-h-screen overflow-x-clip bg-black text-white">
      {/* Live WebGL2 Refractive Glass Coins Backdrop */}
      <div className="fixed inset-0 z-0" aria-hidden="true">
        <GlassCoins
          className="h-full w-full"
          pattern="ring"
          colors={["#9333ea", "#f5d0fe"]}
          backgroundColor="#000000"
          count={12}
          size={0.22}
          spacing={1.25}
          speed={0.5}
          glow={0.95}
          intensity={1.05}
          dispersion={0.95}
          frost={0.08}
          interactive
        />
        {/* Subtle radial dark scrim so form inputs stay ultra-legible over refractions */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.48)_0%,rgba(0,0,0,0.82)_100%)]" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteMenu />
        <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12 md:py-16">
          <ArtistSelfServiceForm inductee={inductee} token={token} />
        </main>
        <Footer />
      </div>
    </div>
  );
}
