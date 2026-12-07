"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Activity,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  Download,
  Loader2,
  Mail,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  AudienceDirectoryData,
  AudienceSegment,
  AudienceUserRecord,
} from "@/lib/server/audience";
import { queryAudienceWithChorusAction } from "@/lib/actions/audience-chorus";
import { Card } from "@/components/backstage/ui";

const SEGMENT_LABELS_UI: Record<AudienceSegment, string> = {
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

const QUICK_CHORUS_PROMPTS = [
  "Summarize our community usage behavior breakdown and biggest growth opportunities",
  "Who are our most engaged multi-channel users across voting, nominating, and inquiries?",
  "Highlight sponsor, vendor, and performer leads we should follow up with first",
  "Draft an outreach message for our Hall of Fame Notify & email signup waitlist",
];

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export default function UsersDirectoryClient({
  data,
}: {
  data: AudienceDirectoryData;
}) {
  const [segmentFilter, setSegmentFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [expandedEmail, setExpandedEmail] = useState<string | null>(null);
  const [copiedEmails, setCopiedEmails] = useState(false);

  // Chorus AI Audience Query state
  const [chorusQuestion, setChorusQuestion] = useState("");
  const [chorusAnswer, setChorusAnswer] = useState<string | null>(null);
  const [chorusError, setChorusError] = useState<string | null>(null);
  const [chorusConvId, setChorusConvId] = useState<string | null>(null);
  const [chorusPending, startChorusTransition] = useTransition();

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.users.filter((u) => {
      if (segmentFilter === "signups_all") {
        if (!u.segments.includes("signups") && !u.segments.includes("hof_notify")) return false;
      } else if (segmentFilter !== "all") {
        if (!u.segments.includes(segmentFilter as AudienceSegment)) return false;
      }
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.organization ?? "").toLowerCase().includes(q) ||
        u.recentHighlights.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [data.users, segmentFilter, search]);

  const maxSegmentUsers = useMemo(
    () => Math.max(1, ...data.breakdown.map((b) => b.uniqueUsers)),
    [data.breakdown],
  );

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("segment", segmentFilter);
    if (search.trim()) params.set("q", search.trim());
    return `/api/backstage/users-export?${params.toString()}`;
  }, [segmentFilter, search]);

  const handleCopyFilteredEmails = () => {
    const list = filteredUsers.map((u) => u.email).join(", ");
    if (!list) return;
    void navigator.clipboard.writeText(list);
    setCopiedEmails(true);
    window.setTimeout(() => setCopiedEmails(false), 2000);
  };

  const askChorus = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    setChorusQuestion(trimmed);
    setChorusError(null);
    startChorusTransition(async () => {
      const res = await queryAudienceWithChorusAction({
        question: trimmed,
        segmentFilter,
        conversationId: chorusConvId,
      });
      if (res.error) {
        setChorusError(res.error);
      } else {
        setChorusAnswer(res.answer ?? null);
        if (res.conversationId) setChorusConvId(res.conversationId);
      }
    });
  };

  const renderUserMetrics = (u: AudienceUserRecord) => {
    const pills: string[] = [];
    if (u.votesCount > 0) pills.push(`${u.votesCount} vote${u.votesCount === 1 ? "" : "s"}`);
    if (u.nominationsCount > 0)
      pills.push(`${u.nominationsCount} nom${u.nominationsCount === 1 ? "" : "s"}`);
    if (u.categorySuggestionsCount > 0)
      pills.push(`${u.categorySuggestionsCount} cat suggestion${u.categorySuggestionsCount === 1 ? "" : "s"}`);
    if (u.sponsorCount > 0) pills.push("Sponsor");
    if (u.performerCount > 0) pills.push("Performer");
    if (u.vendorCount > 0) pills.push("Vendor");
    if (u.volunteerCount > 0) pills.push("Volunteer");
    if (u.hofNotifyCount > 0) pills.push("HOF Notify");
    if (u.newsletterCount > 0) pills.push("Email Signup");
    if (u.playlistMusicCount > 0) pills.push("Spotify Pitch");
    if (u.contactCount > 0) pills.push("Contact");
    return pills;
  };

  return (
    <div className="space-y-8">
      {/* Page Header & Primary Exports */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Users, Behavior Breakdown &amp; Exports
          </h1>
          <p className="text-sm text-neutral-400">
            Unified directory of every community email across voting, nominating, category suggestions, sponsors, performers, contact, Hall of Fame notify requests, and signups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyFilteredEmails}
            disabled={filteredUsers.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-semibold text-neutral-200 transition hover:border-purple-500 hover:text-white disabled:opacity-40"
          >
            {copiedEmails ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied {filteredUsers.length} Emails
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#a855f7]" />
                Copy Emails ({filteredUsers.length})
              </>
            )}
          </button>

          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/50 bg-purple-950/50 px-3.5 py-2 text-xs font-semibold text-[#d8b4fe] transition hover:bg-purple-800/60 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Export Filtered CSV ({filteredUsers.length})
          </a>

          <a
            href="/api/backstage/users-export?segment=all"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D50AE7] px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(213,10,231,0.35)] transition hover:bg-[#a855f7]"
          >
            <Download className="h-3.5 w-3.5" />
            Export All Emails CSV
          </a>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-purple-500/25 bg-neutral-950/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
              Unique Users / Emails
            </span>
            <Users className="h-4 w-4 text-[#D50AE7]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {data.totals.uniqueUsers}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500">
            Deduplicated across all public forms &amp; awards
          </p>
        </Card>

        <Card className="border-purple-500/25 bg-neutral-950/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
              Total Interactions
            </span>
            <Activity className="h-4 w-4 text-[#a855f7]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {data.totals.totalActions}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500">
            {data.totals.multiChannelUsers} active in 2+ channels
          </p>
        </Card>

        <Card className="border-purple-500/25 bg-neutral-950/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
              Waitlist &amp; Signups
            </span>
            <Mail className="h-4 w-4 text-[#d8b4fe]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {data.totals.totalSignupsAndNotify}
          </p>
          <a
            href="/api/backstage/users-export?segment=signups_all"
            className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[#a855f7] hover:underline"
          >
            Export waitlist CSV &rarr;
          </a>
        </Card>

        <Card className="border-purple-500/25 bg-neutral-950/90">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
              Votes &amp; Nominations
            </span>
            <BarChart3 className="h-4 w-4 text-[#D50AE7]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {data.totals.totalVotes} <span className="text-base text-neutral-500">/</span>{" "}
            {data.totals.totalNominations}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500">
            Total votes cast / total nominations
          </p>
        </Card>
      </div>

      {/* Usage Behavior Breakdown + Chorus AI Audience Analyst */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Behavior Breakdown Chart */}
        <Card className="space-y-4 border-neutral-800 bg-neutral-950/90">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">Usage Behavior Breakdown</h2>
              <p className="text-xs text-neutral-400">
                Click any channel to filter the directory and export that cohort.
              </p>
            </div>
            {segmentFilter !== "all" ? (
              <button
                type="button"
                onClick={() => setSegmentFilter("all")}
                className="cursor-pointer font-mono text-[11px] text-[#a855f7] hover:underline"
              >
                Reset filter
              </button>
            ) : null}
          </div>

          <div className="space-y-2.5">
            {data.breakdown.map((row) => {
              const active = segmentFilter === row.segment;
              const widthPct =
                row.uniqueUsers > 0
                  ? Math.max(6, Math.round((row.uniqueUsers / maxSegmentUsers) * 100))
                  : 0;
              return (
                <button
                  key={row.segment}
                  type="button"
                  onClick={() =>
                    setSegmentFilter((prev) => (prev === row.segment ? "all" : row.segment))
                  }
                  className={`block w-full cursor-pointer rounded-xl border p-2.5 text-left transition ${
                    active
                      ? "border-[#D50AE7] bg-purple-950/45"
                      : "border-neutral-900 bg-black/50 hover:border-purple-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-white">{row.label}</span>
                    <span className="font-mono text-[11px] text-[#d8b4fe]">
                      {row.uniqueUsers} user{row.uniqueUsers === 1 ? "" : "s"} · {row.totalEvents}{" "}
                      event{row.totalEvents === 1 ? "" : "s"} ({row.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-900">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#f0abfc] transition-all duration-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Chorus AI Audience Query & Insights */}
        <Card className="flex flex-col justify-between space-y-4 border-purple-500/35 bg-gradient-to-b from-purple-950/25 via-neutral-950 to-black">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D50AE7]/50 bg-[#D50AE7]/20 text-[#f5d0fe]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-white">Chorus AI Audience Analyst</h2>
                <p className="text-xs text-neutral-400">
                  Query live usage behavior, spot super-fans, or generate outreach recommendations.
                </p>
              </div>
            </div>

            {/* Preset Queries */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CHORUS_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={chorusPending}
                  onClick={() => askChorus(prompt)}
                  className="cursor-pointer rounded-full border border-purple-500/30 bg-black/70 px-3 py-1 text-left text-[11px] text-purple-200 transition hover:border-[#D50AE7] hover:bg-purple-950/60 hover:text-white disabled:opacity-40"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chorus Answer Output */}
            <div className="min-h-[210px] rounded-xl border border-white/10 bg-black/70 p-4 text-xs leading-relaxed text-neutral-200">
              {chorusPending ? (
                <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 text-[#d8b4fe]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#D50AE7]" />
                  <span className="font-mono text-[11px] uppercase tracking-wider">
                    Chorus is analyzing live community behavior…
                  </span>
                </div>
              ) : chorusError ? (
                <p className="text-red-300">{chorusError}</p>
              ) : chorusAnswer ? (
                <div className="whitespace-pre-wrap">{chorusAnswer}</div>
              ) : (
                <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center text-neutral-500">
                  <Sparkles className="mb-2 h-6 w-6 text-purple-500/60" />
                  <p className="max-w-sm text-xs">
                    Click any prompt above or ask Chorus a question below to analyze your live user breakdown, sponsor leads, and waitlist segments.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Custom Query Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askChorus(chorusQuestion);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={chorusQuestion}
              onChange={(e) => setChorusQuestion(e.target.value)}
              placeholder="Ask Chorus about users, sponsors, voting, or signups..."
              className="flex-1 rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-[#D50AE7]"
            />
            <button
              type="submit"
              disabled={chorusPending || !chorusQuestion.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D50AE7] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#a855f7] disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </button>
          </form>
        </Card>
      </div>

      {/* Quick Export Chips by Segment */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-950/80 p-3.5 text-xs">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
          Quick CSV Exports:
        </span>
        {[
          { seg: "all", label: "All Users" },
          { seg: "signups_all", label: "All Signups & HOF Notify" },
          { seg: "voting", label: "Voters" },
          { seg: "nominating", label: "Nominators" },
          { seg: "categories", label: "Category Suggesters" },
          { seg: "sponsors", label: "Sponsors" },
          { seg: "performers", label: "Performers" },
          { seg: "playlists", label: "Spotify Submissions" },
          { seg: "contact", label: "Contact Inquiries" },
        ].map((item) => (
          <a
            key={item.seg}
            href={`/api/backstage/users-export?segment=${item.seg}`}
            className="inline-flex items-center gap-1 rounded-full border border-neutral-800 bg-black px-3 py-1 font-mono text-[10px] text-neutral-300 transition hover:border-[#a855f7] hover:text-white"
          >
            <Download className="h-2.5 w-2.5 text-[#a855f7]" />
            {item.label}
          </a>
        ))}
      </div>

      {/* Searchable User Directory Table */}
      <Card className="space-y-4 border-neutral-800 bg-neutral-950/90">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">
              Audience Directory ({filteredUsers.length})
            </h2>
            <p className="text-xs text-neutral-400">
              {segmentFilter === "all"
                ? "Showing every recorded user across all behaviors"
                : segmentFilter === "signups_all"
                  ? "Filtered to Email Signups & Hall of Fame Notify requests"
                  : `Filtered to: ${SEGMENT_LABELS_UI[segmentFilter as AudienceSegment] ?? segmentFilter}`}
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, org..."
              className="w-full rounded-lg border border-neutral-800 bg-black py-2 pl-9 pr-3 text-xs text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
            />
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-xs text-neutral-500">
            No users match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-neutral-900">
            {filteredUsers.map((u) => {
              const isOpen = expandedEmail === u.email;
              const metricPills = renderUserMetrics(u);

              return (
                <div key={u.email} className="py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedEmail(isOpen ? null : u.email)}
                    className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white text-sm">{u.displayName}</span>
                        <span className="truncate font-mono text-xs text-[#d8b4fe]">{u.email}</span>
                        {u.organization ? (
                          <span className="rounded bg-neutral-900 px-2 py-0.5 font-mono text-[10px] text-neutral-400">
                            {u.organization}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {metricPills.map((pill) => (
                          <span
                            key={pill}
                            className="rounded-full border border-purple-500/30 bg-purple-950/30 px-2 py-0.5 font-mono text-[10px] text-purple-200"
                          >
                            {pill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4 text-right">
                      <div>
                        <p className="font-mono text-xs font-bold text-white">
                          {u.totalActions} {u.totalActions === 1 ? "action" : "actions"}
                        </p>
                        <p className="font-mono text-[10px] text-neutral-500">
                          Last: {fmtDate(u.lastSeenAt)}
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-neutral-500 transition-transform ${
                          isOpen ? "rotate-180 text-[#D50AE7]" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen ? (
                    <div className="mt-3 grid gap-3 rounded-xl border border-neutral-800 bg-black/70 p-4 text-xs sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                          Contact &amp; Timeline
                        </p>
                        <p className="text-neutral-300">
                          <span className="text-neutral-500">Email:</span> {u.email}
                        </p>
                        {u.phone ? (
                          <p className="text-neutral-300">
                            <span className="text-neutral-500">Phone:</span> {u.phone}
                          </p>
                        ) : null}
                        <p className="text-neutral-300">
                          <span className="text-neutral-500">First seen:</span> {fmtDate(u.firstSeenAt)}{" "}
                          · <span className="text-neutral-500">Last active:</span>{" "}
                          {fmtDate(u.lastSeenAt)}
                        </p>
                        {u.sourcePages.length > 0 ? (
                          <p className="font-mono text-[11px] text-neutral-400">
                            Pages: {u.sourcePages.join(", ")}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                          Recent Behavior Highlights
                        </p>
                        {u.recentHighlights.length > 0 ? (
                          <ul className="space-y-1 text-neutral-300">
                            {u.recentHighlights.map((h, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#D50AE7]" />
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-neutral-500">No detailed notes logged.</p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
