import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download, Database, ShieldCheck, MessageSquare, GitPullRequest, Inbox } from "lucide-react";
import { getDiaOperator } from "@/lib/server/auth";
import { getOrgId } from "@/lib/server/org";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { Card } from "@/components/backstage/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buckets DIA · Chorus Longitudinal Archive",
  robots: { index: false, follow: false },
};

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Standalone Buckets DIA Console — completely separate from Backstage.
 * Sequestered strictly to `env.diaAdminEmails` (`dmstest49@gmail.com`).
 * Returns 404 to everyone else (including client org owners and staff) so
 * the surface is neither discoverable nor accessible outside DIA.
 */
export default async function DiaChorusArchivePage() {
  const operator = await getDiaOperator();
  if (!operator) {
    notFound();
  }

  const orgId = await getOrgId();
  const admin = getSupabaseAdmin();

  let conversationCount = 0;
  let messageCount = 0;
  let devRequestCount = 0;
  let inquiryCount = 0;
  let recentConversations: Array<{
    id: string;
    title: string | null;
    surface: string;
    user_role: string | null;
    user_display_name: string | null;
    screen_name: string | null;
    screen_path: string | null;
    updated_at: string;
  }> = [];
  let recentInquiries: Array<{
    id: string;
    interest_type: string | null;
    source_page: string | null;
    status: string | null;
    created_at: string;
    message: string | null;
  }> = [];

  if (admin && orgId) {
    const [convCountRes, msgCountRes, devCountRes, inqCountRes, recentConvRes, recentInqRes] =
      await Promise.all([
        admin
          .from("chorus_conversations")
          .select("id", { count: "exact", head: true })
          .eq("org_id", orgId),
        admin
          .from("chorus_messages")
          .select("id", { count: "exact", head: true })
          .eq("org_id", orgId),
        admin
          .from("inquiries")
          .select("id", { count: "exact", head: true })
          .eq("interest_type", "dev_request"),
        admin.from("inquiries").select("id", { count: "exact", head: true }),
        admin
          .from("chorus_conversations")
          .select(
            "id, title, surface, user_role, user_display_name, screen_name, screen_path, updated_at",
          )
          .eq("org_id", orgId)
          .order("updated_at", { ascending: false })
          .limit(15),
        admin
          .from("inquiries")
          .select("id, interest_type, source_page, status, created_at, message")
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

    conversationCount = convCountRes.count ?? 0;
    messageCount = msgCountRes.count ?? 0;
    devRequestCount = devCountRes.count ?? 0;
    inquiryCount = inqCountRes.count ?? 0;
    recentConversations = (recentConvRes.data ?? []) as typeof recentConversations;
    recentInquiries = (recentInqRes.data ?? []) as typeof recentInquiries;
  }

  return (
    <div className="min-h-screen bg-black text-neutral-200 selection:bg-[#D50AE7] selection:text-white">
      <header className="border-b border-purple-900/40 bg-neutral-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#D50AE7] shadow-[0_0_12px_rgba(213,10,231,0.8)]" />
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-purple-300">
              Buckets DIA · Internal Training Console
            </span>
          </div>
          <span className="font-mono text-xs text-neutral-400">
            Operator: <strong className="text-white">{operator.email}</strong>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/40 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-purple-300">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D50AE7]" />
            Sequestered DIA Surface · Not Accessible to Public or Client Org Staff
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Chorus Longitudinal History &amp; Training Archive
          </h1>
          <p className="max-w-3xl text-sm text-neutral-400">
            Longitudinal user history database recording all Chorus AI chats, editorial rewrites,
            dev update plans, and community inquiries across surfaces. Database privileges are
            revoked from <code className="font-mono text-xs text-purple-300">anon</code> and{" "}
            <code className="font-mono text-xs text-purple-300">authenticated</code> roles; access
            is sequestered exclusively to DIA operator allowlist ({operator.email}).
          </p>
        </div>

        {/* Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                Chorus Threads
              </span>
              <MessageSquare className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">{conversationCount}</p>
            <p className="mt-1 text-xs text-neutral-500">Longitudinal sessions across surfaces</p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                Recorded Turns
              </span>
              <Database className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">{messageCount}</p>
            <p className="mt-1 text-xs text-neutral-500">Chats, editorial edits &amp; dev drafts</p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                Dev Requests
              </span>
              <GitPullRequest className="h-4 w-4 text-[#D50AE7]" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-purple-300">{devRequestCount}</p>
            <p className="mt-1 text-xs text-neutral-500">Formatted agent-ready update plans</p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                User Inquiries
              </span>
              <Inbox className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">{inquiryCount}</p>
            <p className="mt-1 text-xs text-neutral-500">Forms, performers &amp; category ideas</p>
          </Card>
        </div>

        {/* Export Controls */}
        <Card title="Download DIA Chorus History & Training Datasets">
          <p className="text-sm text-neutral-400">
            All exports follow the{" "}
            <code className="rounded bg-neutral-900 px-1.5 py-0.5 font-mono text-xs text-purple-300">
              chorus-dia-v1
            </code>{" "}
            schema and include every Chorus conversation, editorial rewrite, dev request plan, and
            community inquiry recorded in Supabase. Every download is audit-logged.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-xl border border-purple-500/35 bg-purple-950/15 p-4">
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-widest text-purple-300">
                  Recommended for AI Training
                </span>
                <h3 className="text-sm font-semibold text-white">Training Dataset (JSONL)</h3>
                <p className="text-xs text-neutral-400">
                  One structured JSON record per line with normalized chat turns and salted user
                  hashes. Emails and phone numbers are automatically redacted.
                </p>
              </div>
              <a
                href="/api/dia/chorus-export?format=jsonl&redact=1"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-purple-500"
              >
                <Download className="h-3.5 w-3.5" />
                Download .jsonl (Redacted)
              </a>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                  Structured Bundle
                </span>
                <h3 className="text-sm font-semibold text-white">Full Archive (JSON · Redacted)</h3>
                <p className="text-xs text-neutral-400">
                  Single JSON file with nested conversation threads, metadata, counts, and inquiries
                  with PII stripped for downstream DIA analytics.
                </p>
              </div>
              <a
                href="/api/dia/chorus-export?format=json&redact=1"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-purple-500/40 bg-purple-950/30 px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-purple-200 transition hover:bg-purple-900/40"
              >
                <Download className="h-3.5 w-3.5" />
                Download .json (Redacted)
              </a>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                  DIA Internal Backup
                </span>
                <h3 className="text-sm font-semibold text-white">Unredacted Archive (JSON)</h3>
                <p className="text-xs text-neutral-400">
                  Complete internal backup preserving original display names and inquiry contact
                  fields. Keep strictly inside secure DIA storage.
                </p>
              </div>
              <a
                href="/api/dia/chorus-export?format=json&redact=0"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900 px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-neutral-200 transition hover:border-neutral-500 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Download .json (Full)
              </a>
            </div>
          </div>
        </Card>

        {/* Recent Longitudinal Activity Preview */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Recent Chorus Sessions">
            {recentConversations.length === 0 ? (
              <p className="py-4 text-sm text-neutral-500">
                No server-recorded Chorus sessions yet. Every new chat, editorial assist, and dev
                request will appear here automatically.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-800/80">
                {recentConversations.map((c) => (
                  <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {c.title || "Chorus Session"}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                          {c.user_display_name || "Staff"} ({c.user_role || "staff"}) ·{" "}
                          {c.screen_name || c.screen_path || c.surface}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-neutral-500">
                        {fmtDate(c.updated_at)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Recent Recorded Inquiries & Dev Requests">
            {recentInquiries.length === 0 ? (
              <p className="py-4 text-sm text-neutral-500">No inquiries recorded yet.</p>
            ) : (
              <ul className="divide-y divide-neutral-800/80">
                {recentInquiries.map((inq) => (
                  <li key={inq.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded border border-purple-800/60 bg-purple-950/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-purple-300">
                        {inq.interest_type || "inquiry"}
                      </span>
                      <span className="font-mono text-[10px] text-neutral-500">
                        {fmtDate(inq.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-neutral-300">
                      {inq.message || "(No message body)"}
                    </p>
                    {inq.source_page ? (
                      <p className="mt-1 font-mono text-[10px] text-neutral-500">
                        Source: {inq.source_page} · Status: {inq.status || "new"}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
