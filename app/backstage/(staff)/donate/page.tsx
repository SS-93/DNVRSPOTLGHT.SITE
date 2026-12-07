import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import DonateManager from "./DonateManager";
import { DEFAULT_DONATE_CONFIG, normalizeDonateConfig } from "@/lib/donate-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donate Page & Portals · Denver Spotlight Backstage",
};

export default async function BackstageDonatePage() {
  const staff = await requireStaff("content");
  const admin = getSupabaseAdmin();

  let config = DEFAULT_DONATE_CONFIG;
  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    config = normalizeDonateConfig(overrides.donate_cms);
  }

  return <DonateManager config={config} />;
}
