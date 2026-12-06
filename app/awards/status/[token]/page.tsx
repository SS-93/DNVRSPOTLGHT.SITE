import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import DenverSpotlightReceipt, { type LedgerTransaction } from "@/components/awards/DenverSpotlightReceipt";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { hmac } from "@/lib/server/crypto";

export const metadata: Metadata = {
  title: "Nomination Status & Ledger · Denver Spotlight Awards 2027",
  description: "Track the committee review status and view your official awards ledger.",
};

const STAGES = [
  { key: "submitted", label: "01 · Submitted", desc: "Received and queued for committee review" },
  { key: "under_review", label: "02 · Under Review", desc: "Portfolio and eligibility under review" },
  { key: "decision", label: "03 · Ballot Decision", desc: "Finalist selection for public vote" },
];

export default async function StatusTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        <p>Status tracking is temporarily unavailable. Please try again shortly.</p>
      </div>
    );
  }

  const tokenHash = hmac("status-token", token);

  // 1. Resolve token
  const { data: tokenRow } = await admin
    .from("status_tokens")
    .select("nomination_id, org_id")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  const nominationId = tokenRow?.nomination_id ?? token;

  // 2. Fetch nomination details
  const { data: nomination, error: nomErr } = await admin
    .from("nominations")
    .select(`
      id,
      status,
      public_note,
      submitted_at,
      reviewed_at,
      nominated_by_participant_id,
      nominee_profiles (
        display_name,
        discipline,
        bio,
        city,
        links
      ),
      nomination_categories (
        award_categories (
          name
        )
      )
    `)
    .eq("id", nominationId)
    .maybeSingle();

  if (nomErr || !nomination) {
    notFound();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profile = nomination.nominee_profiles as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawCats = (nomination.nomination_categories as any[]) ?? [];
  const categories = rawCats
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((nc: any) => nc.award_categories?.name)
    .filter((n: unknown): n is string => Boolean(n));

  // 3. Fetch all nominations from this participant to build personal ledger
  let allParticipantNominations: LedgerTransaction[] = [];
  if (nomination.nominated_by_participant_id) {
    const { data: siblingNoms } = await admin
      .from("nominations")
      .select(`
        id,
        status,
        submitted_at,
        nominee_profiles (display_name, discipline)
      `)
      .eq("nominated_by_participant_id", nomination.nominated_by_participant_id);

    if (siblingNoms && siblingNoms.length > 0) {
      allParticipantNominations = siblingNoms.map((sn) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const p = sn.nominee_profiles as any;
        return {
          id: sn.id,
          type: "nomination",
          title: p?.display_name || "Nominee",
          details: `${p?.discipline || "Creative"} · Status: ${sn.status.replace("_", " ").toUpperCase()}`,
          timestamp: sn.submitted_at,
          categoryCount: 1,
          maxCategories: 3,
        };
      });
    }
  }

  if (allParticipantNominations.length === 0) {
    allParticipantNominations = [
      {
        id: nomination.id,
        type: "nomination",
        title: profile?.display_name || "Nominee",
        details: `${profile?.discipline || "Creative"} · ${categories.join(", ") || "General"}`,
        timestamp: nomination.submitted_at,
        categoryCount: categories.length || 1,
        maxCategories: 3,
      },
    ];
  }

  const currentStatus = nomination.status;
  const isFinalist = currentStatus === "finalist";
  const isRejected = currentStatus === "rejected";

  let activeStageIdx = 0;
  if (currentStatus === "under_review" || currentStatus === "needs_info") activeStageIdx = 1;
  if (isFinalist || isRejected) activeStageIdx = 2;

  const currentTransaction: LedgerTransaction = {
    id: nomination.id,
    type: "nomination",
    title: profile?.display_name || "Nominee",
    details: `${profile?.discipline || "Creative"} · Status: ${currentStatus.replace("_", " ").toUpperCase()}`,
    timestamp: nomination.submitted_at,
    categoryCount: categories.length || 1,
    maxCategories: 3,
  };

  return (
    <>
      <SiteMenu />
      <main className="min-h-screen bg-black px-6 py-20 text-white sm:px-10 lg:px-16">
        <div className="mx-auto max-w-3xl">
          {/* Back link */}
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white transition-colors"
          >
            ← Awards Home
          </Link>

          {/* Header */}
          <div className="mb-10 text-center sm:text-left">
            <span className="font-mono text-xs uppercase tracking-widest text-[#a855f7]">
              Verified Nomination Status
            </span>
            <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {profile?.display_name || "Nominee"}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              {profile?.discipline || "Creative Artist"} {profile?.city ? `· ${profile.city}` : ""}
            </p>
          </div>

          {/* PERFORMANCE CANDIDATE BADGE */}
          {((profile?.links as any[]) ?? []).some((l: any) => l.label === "Performance Request" && l.url === "yes") || nomination.public_note?.includes("[PERFORMANCE REQUESTED]") ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-card border border-purple-500/40 bg-purple-950/30 p-5 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-600/30 text-purple-300 font-bold text-base">
                  🎵
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs uppercase tracking-wider text-purple-300 font-bold">
                      Live Performance Candidate
                    </span>
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    This artist is officially registered for Denver Spotlight live performance showcases &amp; awards gala booking review.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-purple-500/20 px-3 py-1 font-mono text-xs font-semibold text-purple-300 border border-purple-500/40">
                Showcase Candidate
              </span>
            </div>
          ) : null}

          {/* STATUS STEPPER */}
          <div className="mb-12 rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md sm:p-8">
            <h2 className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-6">
              Committee Review Stage
            </h2>

            <div className="grid gap-6 sm:grid-cols-3">
              {STAGES.map((s, idx) => {
                const isPast = idx < activeStageIdx;
                const isCurrent = idx === activeStageIdx;

                return (
                  <div
                    key={s.key}
                    className={`relative rounded-card border p-4 transition-all ${
                      isCurrent
                        ? "border-[#a855f7] bg-[#a855f7]/10 text-white shadow-[0_0_15px_rgba(168, 85, 247,0.15)]"
                        : isPast
                        ? "border-emerald-500/40 bg-emerald-950/20 text-zinc-300"
                        : "border-white/10 bg-black/40 text-zinc-500"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-wider font-semibold">
                        {s.label}
                      </span>
                      {isPast && <span className="text-emerald-400 font-bold">✓</span>}
                      {isCurrent && (
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#a855f7] opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#a855f7]" />
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-zinc-400">{s.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Current Status Banner */}
            <div className="mt-6 rounded border border-white/10 bg-zinc-950/80 p-4">
              <span className="font-mono text-[10px] uppercase text-zinc-500">Current Status Note</span>
              <p className="mt-1 text-sm text-zinc-200">
                {isFinalist
                  ? "🎉 Congratulations! This artist has been officially selected as a finalist and will appear on the 2027 public ballot."
                  : isRejected
                  ? "Thank you for this submission. The artist was not selected as a finalist for this season."
                  : currentStatus === "needs_info"
                  ? "The committee has requested additional portfolio links or verification info."
                  : currentStatus === "under_review"
                  ? "This nomination is actively being evaluated alongside candidates in this category."
                  : "Submission successfully received and queued for committee review."}
              </p>
              {nomination.public_note && (
                <div className="mt-3 border-t border-white/10 pt-3">
                  <span className="font-mono text-[10px] uppercase text-zinc-500">Public Note / Statement:</span>
                  <p className="mt-1 text-xs text-zinc-300 italic">“{nomination.public_note}”</p>
                </div>
              )}
            </div>
          </div>

          {/* Categories Nominated */}
          {categories.length > 0 && (
            <div className="mb-12 rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md">
              <span className="font-mono text-xs uppercase tracking-wider text-[#a855f7]">
                Applied Categories ({categories.length})
              </span>
              <div className="mt-3 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-white"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Thermal Receipt Printer & Ledger */}
          <div className="rounded-card border border-white/10 bg-black/80 p-6 backdrop-blur-md sm:p-10">
            <h2 className="font-heading text-xl font-bold text-white text-center mb-6">
              Official Session Ledger &amp; Receipt
            </h2>
            <DenverSpotlightReceipt currentTransaction={currentTransaction} token={token} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
