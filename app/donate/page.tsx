import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import DonateClient from "./DonateClient";
import { DEFAULT_DONATE_CONFIG, normalizeDonateConfig } from "@/lib/donate-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donate · Support Denver Spotlight",
  description:
    "Support independent Denver artists, live cultural showcases, and the Denver Spotlight Awards.",
};

export default async function DonatePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const { preview } = await searchParams;
  const admin = getSupabaseAdmin();
  let config = DEFAULT_DONATE_CONFIG;

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    config = normalizeDonateConfig(overrides.donate_cms);
  }

  const isPreviewMode = preview === "1" && !config.isPublished;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />
      <main className="flex-1">
        <DonateClient config={config} isPreviewMode={isPreviewMode} />
      </main>
      <Footer />
    </div>
  );
}
