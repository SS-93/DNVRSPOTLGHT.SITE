import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import SponsorsManager from "./SponsorsManager";
import { DEFAULT_SPONSORS_CMS, normalizeSponsorsCms } from "@/lib/sponsors-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sponsors & Partners · Denver Spotlight Backstage",
};

export default async function BackstageSponsorsPage() {
  const staff = await requireStaff("content");
  const admin = getSupabaseAdmin();

  let config = DEFAULT_SPONSORS_CMS;
  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    config = normalizeSponsorsCms(overrides.sponsors_cms);
  }

  return <SponsorsManager config={config} />;
}
