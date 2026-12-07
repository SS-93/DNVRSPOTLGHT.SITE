import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import HallOfFameManager from "./HallOfFameManager";
import type { HallOfFameCollection, HallOfFameInductee } from "@/lib/actions/hall-of-fame";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hall of Fame Management · Denver Spotlight Backstage",
};

export default async function BackstageHofPage() {
  const staff = await requireStaff("season");
  const admin = getSupabaseAdmin();

  let inductees: HallOfFameInductee[] = [];
  let collections: HallOfFameCollection[] = [];

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.hall_of_fame)) {
      inductees = overrides.hall_of_fame as HallOfFameInductee[];
    }
    if (Array.isArray(overrides.hall_of_fame_collections)) {
      collections = overrides.hall_of_fame_collections as HallOfFameCollection[];
    }
  }

  return <HallOfFameManager inductees={inductees} collections={collections} />;
}
