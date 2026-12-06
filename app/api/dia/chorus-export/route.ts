import { NextResponse, type NextRequest } from "next/server";
import { getDiaOperator } from "@/lib/server/auth";
import {
  buildChorusTrainingExport,
  formatChorusExportAsJsonl,
} from "@/lib/server/chorus-archive";
import { getOrgId } from "@/lib/server/org";
import { getFingerprint } from "@/lib/server/request";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

export const dynamic = "force-dynamic";

/**
 * Buckets DIA — Sequestered Chorus Training Archive download endpoint.
 *
 * Completely separate from Backstage. Strictly gated to `env.diaAdminEmails`
 * (default `dmstest49@gmail.com` only). Client org owners, staff, and public
 * users receive HTTP 403.
 */
export async function GET(request: NextRequest) {
  const operator = await getDiaOperator();
  if (!operator) {
    return NextResponse.json({ error: "Forbidden — DIA operator access required." }, { status: 403 });
  }

  const orgId = await getOrgId();
  if (!orgId) {
    return NextResponse.json({ error: "Organization not initialized." }, { status: 503 });
  }

  const { searchParams } = request.nextUrl;
  const format = searchParams.get("format") === "json" ? "json" : "jsonl";
  const redactPii = searchParams.get("redact") !== "0";
  const includeInquiries = searchParams.get("inquiries") !== "0";

  const bundle = await buildChorusTrainingExport({
    orgId,
    redactPii,
    includeInquiries,
  });

  // Audit every DIA archive export for governance traceability.
  const admin = getSupabaseAdmin();
  if (admin) {
    try {
      const fp = await getFingerprint();
      await admin.rpc("write_audit", {
        p_org: orgId,
        p_actor_type: "staff",
        p_actor_id: operator.userId,
        p_action: "dia.chorus_archive_exported",
        p_entity: "chorus_conversations",
        p_entity_id: null,
        p_before: null,
        p_after: {
          operatorEmail: operator.email,
          format,
          redactPii,
          includeInquiries,
          counts: bundle.counts,
        },
        p_ip_hash: fp.ipHash,
      });
    } catch (err) {
      console.error("[dia/chorus-export] audit log failed:", err);
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const suffix = redactPii ? "redacted" : "internal-full";
  const filename = `buckets-dia-chorus-${stamp}-${suffix}.${format}`;

  const body =
    format === "jsonl"
      ? formatChorusExportAsJsonl(bundle)
      : JSON.stringify(bundle, null, 2);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type":
        format === "jsonl"
          ? "application/x-ndjson; charset=utf-8"
          : "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
