import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import ZineManager from "./ZineManager";
import type { ZineIssue } from "@/lib/actions/zine";

export const metadata: Metadata = {
  title: "Zine Management · Denver Spotlight Backstage",
};

export default async function BackstageZinePage() {
  const staff = await requireStaff("content");
  const admin = getSupabaseAdmin();

  let issues: ZineIssue[] = [];

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.zines)) {
      issues = overrides.zines as ZineIssue[];
    }
  }

  return <ZineManager issues={issues} role={staff.role} />;
}
