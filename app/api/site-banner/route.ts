import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { DEFAULT_SITE_BANNER, normalizeSiteBanner } from "@/lib/site-banner";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(DEFAULT_SITE_BANNER, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();

    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    const banner = normalizeSiteBanner(overrides.site_banner);
    return NextResponse.json(banner, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(DEFAULT_SITE_BANNER, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}
