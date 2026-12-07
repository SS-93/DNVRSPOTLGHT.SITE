import "server-only";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import type { HallOfFameInductee } from "@/lib/actions/hall-of-fame";

export type AudienceSegment =
  | "voting"
  | "nominating"
  | "categories"
  | "sponsors"
  | "performers"
  | "vendors"
  | "volunteers"
  | "contact"
  | "hof_notify"
  | "signups"
  | "playlists"
  | "hall_of_fame";

export interface AudienceUserRecord {
  email: string;
  displayName: string;
  phone: string | null;
  organization: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  totalActions: number;
  segments: AudienceSegment[];
  votesCount: number;
  ballotsCount: number;
  nominationsCount: number;
  categorySuggestionsCount: number;
  sponsorCount: number;
  performerCount: number;
  vendorCount: number;
  volunteerCount: number;
  contactCount: number;
  hofNotifyCount: number;
  newsletterCount: number;
  playlistMusicCount: number;
  hofInducteeCount: number;
  sourcePages: string[];
  recentHighlights: string[];
}

export interface BehaviorBreakdownRow {
  segment: AudienceSegment;
  label: string;
  uniqueUsers: number;
  totalEvents: number;
  sharePct: number;
}

export interface AudienceDirectoryData {
  users: AudienceUserRecord[];
  breakdown: BehaviorBreakdownRow[];
  totals: {
    uniqueUsers: number;
    multiChannelUsers: number;
    totalActions: number;
    totalSignupsAndNotify: number;
    totalVotes: number;
    totalNominations: number;
  };
}

export const SEGMENT_LABELS: Record<AudienceSegment, string> = {
  voting: "Voting",
  nominating: "Nominating",
  categories: "Category Suggestions",
  sponsors: "Sponsors",
  performers: "Performers",
  vendors: "Vendors",
  volunteers: "Volunteers",
  contact: "Contact & General",
  hof_notify: "Hall of Fame Notify",
  signups: "Email Signups",
  playlists: "Spotify Submissions",
  hall_of_fame: "Hall of Fame Inductees",
};

function normEmail(raw: string | null | undefined): string {
  return String(raw ?? "").trim().toLowerCase();
}

function minIso(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return a < b ? a : b;
}

function maxIso(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

export async function loadAudienceDirectory(orgId: string): Promise<AudienceDirectoryData> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      users: [],
      breakdown: [],
      totals: {
        uniqueUsers: 0,
        multiChannelUsers: 0,
        totalActions: 0,
        totalSignupsAndNotify: 0,
        totalVotes: 0,
        totalNominations: 0,
      },
    };
  }

  const [
    participantsRes,
    ballotsRes,
    votesRes,
    nominationsRes,
    inquiriesRes,
    orgRes,
  ] = await Promise.all([
    admin
      .from("participants")
      .select("id, email, email_normalized, display_name, phone_e164, created_at, updated_at")
      .eq("org_id", orgId)
      .limit(5000),
    admin
      .from("award_ballots")
      .select("id, participant_id, pick_count, created_at")
      .eq("org_id", orgId)
      .limit(5000),
    admin
      .from("award_votes")
      .select("id, participant_id, created_at")
      .eq("org_id", orgId)
      .limit(10000),
    admin
      .from("nominations")
      .select("id, nominated_by_participant_id, status, submitted_at")
      .eq("org_id", orgId)
      .limit(5000),
    admin
      .from("inquiries")
      .select("id, created_at, name, email, phone, organization, interest_type, message, status, source_page")
      .order("created_at", { ascending: false })
      .limit(5000),
    admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", orgId)
      .maybeSingle(),
  ]);

  const participants = participantsRes.data ?? [];
  const ballots = ballotsRes.data ?? [];
  const votes = votesRes.data ?? [];
  const nominations = nominationsRes.data ?? [];
  const inquiries = inquiriesRes.data ?? [];

  const overrides = (orgRes.data?.config_overrides as Record<string, unknown>) ?? {};
  const hofInductees = Array.isArray(overrides.hall_of_fame)
    ? (overrides.hall_of_fame as HallOfFameInductee[])
    : [];

  const participantById = new Map<
    string,
    {
      email: string;
      displayName: string | null;
      phone: string | null;
      createdAt: string;
    }
  >();

  const usersMap = new Map<string, AudienceUserRecord>();

  const upsertUser = (params: {
    email: string;
    displayName?: string | null;
    phone?: string | null;
    organization?: string | null;
    seenAt?: string | null;
    sourcePage?: string | null;
  }): AudienceUserRecord | null => {
    const email = normEmail(params.email);
    if (!email || !email.includes("@")) return null;
    const nowIso = params.seenAt || new Date().toISOString();

    let rec = usersMap.get(email);
    if (!rec) {
      rec = {
        email,
        displayName: params.displayName?.trim() || email.split("@")[0] || email,
        phone: params.phone?.trim() || null,
        organization: params.organization?.trim() || null,
        firstSeenAt: nowIso,
        lastSeenAt: nowIso,
        totalActions: 0,
        segments: [],
        votesCount: 0,
        ballotsCount: 0,
        nominationsCount: 0,
        categorySuggestionsCount: 0,
        sponsorCount: 0,
        performerCount: 0,
        vendorCount: 0,
        volunteerCount: 0,
        contactCount: 0,
        hofNotifyCount: 0,
        newsletterCount: 0,
        playlistMusicCount: 0,
        hofInducteeCount: 0,
        sourcePages: [],
        recentHighlights: [],
      };
      usersMap.set(email, rec);
    } else {
      if (
        params.displayName?.trim() &&
        (rec.displayName === rec.email || rec.displayName === rec.email.split("@")[0])
      ) {
        rec.displayName = params.displayName.trim();
      }
      if (!rec.phone && params.phone?.trim()) rec.phone = params.phone.trim();
      if (!rec.organization && params.organization?.trim()) {
        rec.organization = params.organization.trim();
      }
      rec.firstSeenAt = minIso(rec.firstSeenAt, nowIso);
      rec.lastSeenAt = maxIso(rec.lastSeenAt, nowIso);
    }

    if (params.sourcePage?.trim() && !rec.sourcePages.includes(params.sourcePage.trim())) {
      rec.sourcePages.push(params.sourcePage.trim());
    }
    return rec;
  };

  const addSegment = (rec: AudienceUserRecord, seg: AudienceSegment) => {
    if (!rec.segments.includes(seg)) rec.segments.push(seg);
  };

  const addHighlight = (rec: AudienceUserRecord, note: string) => {
    if (rec.recentHighlights.length < 6 && note.trim()) {
      rec.recentHighlights.push(note.trim().slice(0, 140));
    }
  };

  // 1. Participants
  for (const p of participants) {
    const email = normEmail(p.email_normalized || p.email);
    if (!email) continue;
    participantById.set(p.id, {
      email,
      displayName: p.display_name,
      phone: p.phone_e164,
      createdAt: p.created_at,
    });
    upsertUser({
      email,
      displayName: p.display_name,
      phone: p.phone_e164,
      seenAt: p.created_at,
    });
  }

  // 2. Award Ballots & Votes
  const votesByParticipant = new Map<string, number>();
  for (const v of votes) {
    if (!v.participant_id) continue;
    votesByParticipant.set(v.participant_id, (votesByParticipant.get(v.participant_id) ?? 0) + 1);
  }

  for (const b of ballots) {
    const p = b.participant_id ? participantById.get(b.participant_id) : null;
    if (!p) continue;
    const rec = upsertUser({ email: p.email, seenAt: b.created_at, sourcePage: "/vote" });
    if (!rec) continue;
    rec.ballotsCount += 1;
    rec.votesCount += Math.max(1, Number(b.pick_count ?? 0));
    rec.totalActions += 1;
    addSegment(rec, "voting");
    addHighlight(rec, `Cast awards ballot (${b.pick_count ?? 1} picks)`);
  }

  for (const [participantId, vCount] of votesByParticipant.entries()) {
    const p = participantById.get(participantId);
    if (!p) continue;
    const rec = upsertUser({ email: p.email, seenAt: p.createdAt, sourcePage: "/vote" });
    if (!rec) continue;
    if (rec.votesCount < vCount) {
      rec.votesCount = vCount;
    }
    if (!rec.segments.includes("voting")) {
      rec.totalActions += 1;
      addSegment(rec, "voting");
      addHighlight(rec, `Cast ${vCount} award vote${vCount === 1 ? "" : "s"}`);
    }
  }

  // 3. Nominations
  for (const n of nominations) {
    const p = n.nominated_by_participant_id
      ? participantById.get(n.nominated_by_participant_id)
      : null;
    if (!p) continue;
    const rec = upsertUser({
      email: p.email,
      seenAt: n.submitted_at,
      sourcePage: "/awards/nominate",
    });
    if (!rec) continue;
    rec.nominationsCount += 1;
    rec.totalActions += 1;
    addSegment(rec, "nominating");
    addHighlight(rec, `Submitted nomination (${n.status})`);
  }

  // 4. Inquiries (Categories, Sponsors, Performers, Vendors, Volunteers, Contact, Signups, HOF Notify, Playlists)
  for (const inq of inquiries) {
    const rec = upsertUser({
      email: inq.email,
      displayName: inq.name,
      phone: inq.phone,
      organization: inq.organization,
      seenAt: inq.created_at,
      sourcePage: inq.source_page,
    });
    if (!rec) continue;

    const type = String(inq.interest_type ?? "contact").toLowerCase().trim();
    rec.totalActions += 1;

    if (type === "category_suggestion" || type === "category") {
      rec.categorySuggestionsCount += 1;
      addSegment(rec, "categories");
      addHighlight(rec, `Suggested award category`);
    } else if (type === "sponsor" || type === "sponsors") {
      rec.sponsorCount += 1;
      addSegment(rec, "sponsors");
      addHighlight(rec, `Sponsor inquiry${inq.organization ? ` (${inq.organization})` : ""}`);
    } else if (type === "performer" || type === "performers") {
      rec.performerCount += 1;
      addSegment(rec, "performers");
      addHighlight(rec, `Performer interest submission`);
    } else if (type === "vendor" || type === "vendors") {
      rec.vendorCount += 1;
      addSegment(rec, "vendors");
      addHighlight(rec, `Vendor application`);
    } else if (type === "volunteer" || type === "volunteers" || type === "paparazzi") {
      rec.volunteerCount += 1;
      addSegment(rec, "volunteers");
      addHighlight(rec, `${type === "paparazzi" ? "Paparazzi" : "Volunteer"} signup`);
    } else if (type === "hall_of_fame_notify") {
      rec.hofNotifyCount += 1;
      addSegment(rec, "hof_notify");
      addHighlight(rec, `Requested Hall of Fame launch notification`);
    } else if (type === "newsletter_signup" || type === "subscribe") {
      rec.newsletterCount += 1;
      addSegment(rec, "signups");
      addHighlight(rec, `Joined email notification list`);
    } else if (type === "playlist_music") {
      rec.playlistMusicCount += 1;
      addSegment(rec, "playlists");
      addHighlight(rec, `Submitted music for Spotify playlist`);
    } else {
      rec.contactCount += 1;
      addSegment(rec, "contact");
      addHighlight(rec, `${type === "artist-fund" ? "Artist Fund" : "Contact"} inquiry`);
    }
  }

  // 5. Hall of Fame Inductees (with invite emails)
  for (const ind of hofInductees) {
    if (!ind.inviteEmail) continue;
    const rec = upsertUser({
      email: ind.inviteEmail,
      displayName: ind.artistName,
      seenAt: ind.publishedAt || ind.invitedAt,
      sourcePage: "/awards/hall-of-fame",
    });
    if (!rec) continue;
    rec.hofInducteeCount += 1;
    rec.totalActions += 1;
    addSegment(rec, "hall_of_fame");
    addHighlight(rec, `Hall of Fame (${ind.categoryName} · ${ind.year})`);
  }

  const users = Array.from(usersMap.values()).sort((a, b) =>
    b.lastSeenAt.localeCompare(a.lastSeenAt),
  );

  // Build Usage Behavior Breakdown across all 12 segments
  const segmentOrder: AudienceSegment[] = [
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
  ];

  const eventCountFor = (u: AudienceUserRecord, seg: AudienceSegment): number => {
    switch (seg) {
      case "voting":
        return u.votesCount || u.ballotsCount;
      case "nominating":
        return u.nominationsCount;
      case "categories":
        return u.categorySuggestionsCount;
      case "sponsors":
        return u.sponsorCount;
      case "performers":
        return u.performerCount;
      case "vendors":
        return u.vendorCount;
      case "volunteers":
        return u.volunteerCount;
      case "contact":
        return u.contactCount;
      case "hof_notify":
        return u.hofNotifyCount;
      case "signups":
        return u.newsletterCount;
      case "playlists":
        return u.playlistMusicCount;
      case "hall_of_fame":
        return u.hofInducteeCount;
    }
  };

  const uniqueDenominator = Math.max(1, users.length);
  const breakdown: BehaviorBreakdownRow[] = segmentOrder.map((segment) => {
    let uniqueUsers = 0;
    let totalEvents = 0;
    for (const u of users) {
      if (u.segments.includes(segment)) {
        uniqueUsers += 1;
        totalEvents += eventCountFor(u, segment);
      }
    }
    return {
      segment,
      label: SEGMENT_LABELS[segment],
      uniqueUsers,
      totalEvents,
      sharePct: Math.round((uniqueUsers / uniqueDenominator) * 100),
    };
  });

  const totals = {
    uniqueUsers: users.length,
    multiChannelUsers: users.filter((u) => u.segments.length >= 2).length,
    totalActions: users.reduce((sum, u) => sum + u.totalActions, 0),
    totalSignupsAndNotify: users.filter(
      (u) => u.segments.includes("signups") || u.segments.includes("hof_notify"),
    ).length,
    totalVotes: users.reduce((sum, u) => sum + u.votesCount, 0),
    totalNominations: users.reduce((sum, u) => sum + u.nominationsCount, 0),
  };

  return { users, breakdown, totals };
}

function csvEscape(value: string | number | null | undefined): string {
  const s = String(value ?? "");
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildAudienceCsv(users: AudienceUserRecord[]): string {
  const header = [
    "Email",
    "Name",
    "Phone",
    "Organization",
    "Segments",
    "Total Actions",
    "Votes",
    "Ballots",
    "Nominations",
    "Category Suggestions",
    "Sponsors",
    "Performers",
    "Vendors",
    "Volunteers",
    "Contact",
    "Hall of Fame Notify",
    "Email Signups",
    "Spotify Submissions",
    "Source Pages",
    "First Seen",
    "Last Active",
  ];

  const rows = users.map((u) =>
    [
      u.email,
      u.displayName,
      u.phone ?? "",
      u.organization ?? "",
      u.segments.map((s) => SEGMENT_LABELS[s]).join(" | "),
      u.totalActions,
      u.votesCount,
      u.ballotsCount,
      u.nominationsCount,
      u.categorySuggestionsCount,
      u.sponsorCount,
      u.performerCount,
      u.vendorCount,
      u.volunteerCount,
      u.contactCount,
      u.hofNotifyCount,
      u.newsletterCount,
      u.playlistMusicCount,
      u.sourcePages.join(" | "),
      u.firstSeenAt,
      u.lastSeenAt,
    ]
      .map(csvEscape)
      .join(","),
  );

  // Prefix UTF-8 BOM for clean Excel / Google Sheets opening
  return `\uFEFF${[header.join(","), ...rows].join("\r\n")}`;
}
