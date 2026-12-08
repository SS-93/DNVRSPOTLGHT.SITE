import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import {
  REPORT_DATASETS,
  REPORT_DATASET_MAP,
  type ReportDatasetKey,
} from "@/lib/reports-config";

export const dynamic = "force-dynamic";

interface ReportRequestBody {
  reportTitle?: string;
  datasets?: ReportDatasetKey[];
  columnsByDataset?: Partial<Record<ReportDatasetKey, string[]>>;
  dateFrom?: string;
  dateTo?: string;
  statusFilter?: string;
  categoryId?: string;
}

const SIGNUP_TYPES = new Set([
  "newsletter_signup",
  "hall_of_fame_notify",
  "donate_notify",
  "playlist_music_submission",
]);

function extractLink(links: unknown, label: string): string {
  if (!Array.isArray(links)) return "";
  const hit = (links as Array<{ label?: string; url?: string }>).find(
    (l) => String(l?.label ?? "").toLowerCase() === label.toLowerCase(),
  );
  return hit?.url ? String(hit.url) : "";
}

function fmtDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-US", {
      timeZone: "America/Denver",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

function inDateRange(iso: string | null | undefined, from?: string, to?: string): boolean {
  if (!from && !to) return true;
  if (!iso) return false;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return false;
  if (from) {
    const start = new Date(`${from}T00:00:00`).getTime();
    if (!Number.isNaN(start) && ts < start) return false;
  }
  if (to) {
    const end = new Date(`${to}T23:59:59.999`).getTime();
    if (!Number.isNaN(end) && ts > end) return false;
  }
  return true;
}

async function generateWorkbookBuffer(orgId: string, cfg: ReportRequestBody) {
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error("Database client unavailable");

  const requestedKeys: ReportDatasetKey[] =
    cfg.datasets && cfg.datasets.length > 0
      ? cfg.datasets.filter((k): k is ReportDatasetKey => k in REPORT_DATASET_MAP)
      : REPORT_DATASETS.map((d) => d.key);

  const [nomsRes, catsRes, inqRes, partsRes] = await Promise.all([
    admin
      .from("nominations")
      .select(`
        id,
        status,
        public_note,
        submitted_at,
        nominated_by_participant_id,
        nominee_profiles (
          display_name,
          pronouns,
          discipline,
          city,
          bio,
          photo_path,
          links
        ),
        nomination_categories (
          category_id,
          award_categories (
            id,
            name
          )
        )
      `)
      .eq("org_id", orgId)
      .order("submitted_at", { ascending: false }),
    admin
      .from("award_categories")
      .select("id, name, slug, group_tag, description, eligibility, sort_order, is_open")
      .eq("org_id", orgId)
      .order("sort_order", { ascending: true }),
    admin
      .from("inquiries")
      .select("id, created_at, name, email, phone, organization, interest_type, message, status, source_page, consent_to_contact")
      .order("created_at", { ascending: false }),
    admin
      .from("participants")
      .select("id, email, display_name, phone_e164, created_at")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
  ]);

  const participantsById = new Map(
    (partsRes.data ?? []).map((p) => [p.id as string, p]),
  );

  // Build submission rows
  const categoryCountMap = new Map<string, number>();
  const allSubmissionRows = (nomsRes.data ?? []).map((n) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prof = (n.nominee_profiles as any) ?? {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawCats = (n.nomination_categories as any[]) ?? [];
    const catIds: string[] = [];
    const catNames: string[] = [];
    for (const nc of rawCats) {
      const cid = nc?.category_id as string | undefined;
      const cname = nc?.award_categories?.name as string | undefined;
      if (cid) {
        catIds.push(cid);
        categoryCountMap.set(cid, (categoryCountMap.get(cid) ?? 0) + 1);
      }
      if (cname) catNames.push(cname);
    }

    const part = n.nominated_by_participant_id
      ? participantsById.get(n.nominated_by_participant_id as string)
      : undefined;

    return {
      _catIds: catIds,
      _rawDate: n.submitted_at as string,
      _rawStatus: n.status as string,
      id: n.id,
      status: n.status,
      candidate_name: prof.display_name ?? "",
      pronouns: prof.pronouns ?? "",
      discipline: prof.discipline ?? "",
      city: prof.city ?? "",
      instagram: extractLink(prof.links, "Instagram"),
      website: extractLink(prof.links, "Website"),
      music_video: extractLink(prof.links, "Music Video"),
      epk: extractLink(prof.links, "EPK"),
      spotify: extractLink(prof.links, "Spotify"),
      tiktok: extractLink(prof.links, "TikTok"),
      categories: catNames.join(", "),
      category_count: catNames.length,
      bio: prof.bio ?? "",
      public_note: n.public_note ?? "",
      photo_url: prof.photo_path ?? "",
      submitter_name: part?.display_name ?? "",
      submitter_email: part?.email ?? "",
      submitter_phone: part?.phone_e164 ?? "",
      submitted_at: fmtDate(n.submitted_at as string),
    };
  });

  const filteredSubmissions = allSubmissionRows.filter((row) => {
    if (!inDateRange(row._rawDate, cfg.dateFrom, cfg.dateTo)) return false;
    if (cfg.statusFilter && cfg.statusFilter !== "all" && row._rawStatus !== cfg.statusFilter) {
      return false;
    }
    if (cfg.categoryId && cfg.categoryId !== "all" && !row._catIds.includes(cfg.categoryId)) {
      return false;
    }
    return true;
  });

  const categoryRows = (catsRes.data ?? []).map((c) => ({
    name: c.name ?? "",
    group_tag: c.group_tag ?? "",
    is_open: c.is_open ? "Open" : "Closed",
    sort_order: c.sort_order ?? 0,
    submission_count: categoryCountMap.get(c.id as string) ?? 0,
    slug: c.slug ?? "",
    description: c.description ?? "",
    eligibility: c.eligibility ?? "",
  }));

  const inquiriesAll = (inqRes.data ?? []).filter((row) =>
    inDateRange(row.created_at as string, cfg.dateFrom, cfg.dateTo),
  );

  const suggestionRows = inquiriesAll
    .filter((i) => i.interest_type === "category_suggestion")
    .map((i) => ({
      name: i.name ?? "",
      email: i.email ?? "",
      message: i.message ?? "",
      status: i.status ?? "",
      created_at: fmtDate(i.created_at as string),
    }));

  const signupRows = inquiriesAll
    .filter((i) => SIGNUP_TYPES.has(String(i.interest_type ?? "")))
    .map((i) => ({
      interest_type: i.interest_type ?? "",
      name: i.name ?? "",
      email: i.email ?? "",
      source_page: i.source_page ?? "",
      message: i.message ?? "",
      created_at: fmtDate(i.created_at as string),
    }));

  const inquiryPerformerRows = inquiriesAll
    .filter(
      (i) =>
        i.interest_type !== "category_suggestion" &&
        !SIGNUP_TYPES.has(String(i.interest_type ?? "")),
    )
    .map((i) => ({
      interest_type: i.interest_type ?? "",
      name: i.name ?? "",
      email: i.email ?? "",
      phone: i.phone ?? "",
      organization: i.organization ?? "",
      message: i.message ?? "",
      source_page: i.source_page ?? "",
      consent_to_contact: i.consent_to_contact ? "Yes" : "No",
      status: i.status ?? "",
      created_at: fmtDate(i.created_at as string),
    }));

  // Master deduplicated users directory
  const userMap = new Map<
    string,
    {
      email: string;
      name: string;
      phone: string;
      activities: Set<string>;
      submission_count: number;
      inquiry_count: number;
      first_seen: string;
    }
  >();

  const touchUser = (
    emailRaw: string | null | undefined,
    name: string,
    phone: string,
    activity: string,
    kind: "submission" | "inquiry",
    dateIso?: string | null,
  ) => {
    const email = (emailRaw ?? "").trim().toLowerCase();
    if (!email) return;
    const existing = userMap.get(email);
    if (existing) {
      if (!existing.name && name) existing.name = name;
      if (!existing.phone && phone) existing.phone = phone;
      existing.activities.add(activity);
      if (kind === "submission") existing.submission_count += 1;
      else existing.inquiry_count += 1;
      if (dateIso && (!existing.first_seen || dateIso < existing.first_seen)) {
        existing.first_seen = dateIso;
      }
    } else {
      userMap.set(email, {
        email,
        name,
        phone,
        activities: new Set([activity]),
        submission_count: kind === "submission" ? 1 : 0,
        inquiry_count: kind === "inquiry" ? 1 : 0,
        first_seen: dateIso ?? "",
      });
    }
  };

  for (const s of filteredSubmissions) {
    touchUser(s.submitter_email, s.submitter_name, s.submitter_phone, "awards_submission", "submission", s._rawDate);
  }
  for (const p of partsRes.data ?? []) {
    if (inDateRange(p.created_at as string, cfg.dateFrom, cfg.dateTo)) {
      touchUser(p.email as string, (p.display_name as string) ?? "", (p.phone_e164 as string) ?? "", "participant_signup", "inquiry", p.created_at as string);
    }
  }
  for (const i of inquiriesAll) {
    touchUser(i.email as string, (i.name as string) ?? "", (i.phone as string) ?? "", String(i.interest_type ?? "inquiry"), "inquiry", i.created_at as string);
  }

  const allUserRows = Array.from(userMap.values()).map((u) => ({
    email: u.email,
    name: u.name,
    phone: u.phone,
    activities: Array.from(u.activities).join(", "),
    submission_count: u.submission_count,
    inquiry_count: u.inquiry_count,
    first_seen: fmtDate(u.first_seen),
  }));

  const dataByKey: Record<ReportDatasetKey, Array<Record<string, unknown>>> = {
    submissions: filteredSubmissions,
    categories: categoryRows,
    category_suggestions: suggestionRows,
    inquiries_performers: inquiryPerformerRows,
    signups_emails: signupRows,
    all_users: allUserRows,
  };

  // Build formatted ExcelJS Workbook
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Denver Spotlight Backstage";
  workbook.created = new Date();

  // 1) Executive Summary cover sheet
  const summarySheet = workbook.addWorksheet("Summary", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  summarySheet.columns = [
    { header: "Report Field", key: "field", width: 32 },
    { header: "Value", key: "value", width: 46 },
  ];
  const summaryHeader = summarySheet.getRow(1);
  summaryHeader.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  summaryHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2E0B46" } };
  summaryHeader.height = 24;

  summarySheet.addRow({ field: "Report Title", value: cfg.reportTitle || "Denver Spotlight Master Report" });
  summarySheet.addRow({ field: "Generated At (Denver Time)", value: fmtDate(new Date().toISOString()) });
  summarySheet.addRow({
    field: "Date Filter",
    value: cfg.dateFrom || cfg.dateTo ? `${cfg.dateFrom || "Start"} → ${cfg.dateTo || "Now"}` : "All Dates",
  });
  summarySheet.addRow({
    field: "Submission Status Filter",
    value: cfg.statusFilter && cfg.statusFilter !== "all" ? cfg.statusFilter : "All Statuses",
  });
  summarySheet.addRow({ field: "", value: "" });
  summarySheet.addRow({ field: "Included Worksheets", value: "Row Count" }).font = { bold: true };

  // 2) Add each selected dataset worksheet
  for (const key of requestedKeys) {
    const def = REPORT_DATASET_MAP[key];
    const rows = dataByKey[key] ?? [];
    summarySheet.addRow({ field: def.title, value: rows.length });

    const requestedCols = cfg.columnsByDataset?.[key];
    const activeColumns =
      requestedCols && requestedCols.length > 0
        ? def.columns.filter((c) => requestedCols.includes(c.key))
        : def.columns;
    const colsToUse = activeColumns.length > 0 ? activeColumns : def.columns;

    const sheet = workbook.addWorksheet(def.sheetName, {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    sheet.columns = colsToUse.map((c) => ({
      header: c.label,
      key: c.key,
      width: c.width ?? 22,
    }));

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2E0B46" } };
    headerRow.alignment = { vertical: "middle", horizontal: "left" };
    headerRow.height = 24;

    for (const row of rows) {
      const cleanRow: Record<string, unknown> = {};
      for (const col of colsToUse) {
        cleanRow[col.key] = row[col.key] ?? "";
      }
      const added = sheet.addRow(cleanRow);
      added.alignment = { vertical: "top", wrapText: true };
    }

    if (colsToUse.length > 0) {
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: Math.max(1, rows.length + 1), column: colsToUse.length },
      };
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function GET() {
  const staff = await assertStaff("overview");
  const buf = await generateWorkbookBuffer(staff.orgId, {
    reportTitle: "Denver Spotlight Complete Export",
  });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="denver-spotlight-full-export-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: Request) {
  const staff = await assertStaff("overview");
  let body: ReportRequestBody = {};
  try {
    body = (await req.json()) as ReportRequestBody;
  } catch {
    body = {};
  }

  const buf = await generateWorkbookBuffer(staff.orgId, body);
  const slug = (body.reportTitle || "denver-spotlight-custom-report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "denver-spotlight-report";
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${slug}-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
