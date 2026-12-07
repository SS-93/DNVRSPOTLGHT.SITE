import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/server/auth";
import {
  buildAudienceCsv,
  loadAudienceDirectory,
  type AudienceSegment,
} from "@/lib/server/audience";

export const dynamic = "force-dynamic";

const VALID_SEGMENTS = new Set<string>([
  "all",
  "voting",
  "nominating",
  "categories",
  "sponsors",
  "performers",
  "vendors",
  "volunteers",
  "contact",
  "hof_notify",
  "signups",
  "playlists",
  "hall_of_fame",
  "signups_all",
]);

export async function GET(req: Request) {
  const staff = await requireStaff("overview");
  const { searchParams } = new URL(req.url);
  const rawSeg = (searchParams.get("segment") ?? "all").trim().toLowerCase();
  const segment = VALID_SEGMENTS.has(rawSeg) ? rawSeg : "all";
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();

  const directory = await loadAudienceDirectory(staff.orgId);

  let filtered = directory.users;
  if (segment === "signups_all") {
    filtered = filtered.filter(
      (u) => u.segments.includes("signups") || u.segments.includes("hof_notify"),
    );
  } else if (segment !== "all") {
    filtered = filtered.filter((u) => u.segments.includes(segment as AudienceSegment));
  }

  if (q) {
    filtered = filtered.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.organization ?? "").toLowerCase().includes(q) ||
        u.recentHighlights.some((h) => h.toLowerCase().includes(q)),
    );
  }

  const csv = buildAudienceCsv(filtered);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `denver-spotlight-users-${segment}-${dateStamp}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
