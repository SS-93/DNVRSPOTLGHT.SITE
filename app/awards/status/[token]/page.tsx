import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import DenverSpotlightReceipt, { type LedgerTransaction } from "@/components/awards/DenverSpotlightReceipt";
import CreatorProfileEditor from "./CreatorProfileEditor";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { hmac } from "@/lib/server/crypto";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Creator Profile & Submission Status · Denver Spotlight Awards 2027",
  description: "Track your submission status, edit your creator profile, and access your official awards receipt.",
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
      <div className="flex min-h-[100dvh] items-center justify-center bg-black text-white">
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

  // 2. Fetch submission + creator profile details
  const { data: nomination, error: nomErr } = await admin
    .from("nominations")
    .select(`
      id,
      org_id,
      status,
      public_note,
      submitted_at,
      reviewed_at,
      nominated_by_participant_id,
      nominee_profiles (
        display_name,
        pronouns,
        discipline,
        bio,
        city,
        photo_path,
        links
      ),
      nomination_categories (
        category_id,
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
  const profile = (nomination.nominee_profiles as any) ?? {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawCats = (nomination.nomination_categories as any[]) ?? [];
  const categories = rawCats
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((nc: any) => nc.award_categories?.name)
    .filter((n: unknown): n is string => Boolean(n));
  const selectedCategoryIds = rawCats
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((nc: any) => nc.category_id)
    .filter((id: unknown): id is string => typeof id === "string");

  // Fetch open categories so the creator can update up to 10 categories while under review
  const { data: openCatRows } = await admin
    .from("award_categories")
    .select("id, name, group_tag")
    .eq("org_id", nomination.org_id)
    .eq("is_open", true)
    .order("sort_order", { ascending: true });

  const openCategories = (openCatRows ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    group_tag: (c.group_tag as string | null) ?? null,
  }));

  const currentStatus = nomination.status;
  const isFinalist = currentStatus === "finalist";
  const isRejected = currentStatus === "rejected";
  const canEditCategories = !isFinalist && !isRejected;

  let activeStageIdx = 0;
  if (currentStatus === "under_review" || currentStatus === "needs_info") activeStageIdx = 1;
  if (isFinalist || isRejected) activeStageIdx = 2;

  const currentTransaction: LedgerTransaction = {
    id: nomination.id,
    type: "nomination",
    title: profile?.display_name || "Creator Submission",
    details: `${profile?.discipline || "Creative"} · Status: ${currentStatus.replace("_", " ").toUpperCase()}`,
    timestamp: nomination.submitted_at,
    categoryCount: categories.length || 1,
    maxCategories: 10,
  };

  const linksList = Array.isArray(profile?.links)
    ? (profile.links as Array<{ label: string; url: string }>)
    : [];

  return (
    <>
      <SiteMenu />
      <main className="min-h-[100dvh] bg-black px-4 py-12 text-white sm:px-6 sm:py-16 lg:px-16">
        <div className="mx-auto max-w-3xl">
          {/* Back link */}
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-400 transition-colors hover:text-white"
          >
            ← Awards Home
          </Link>

          {/* Editable Creator / Artist Profile */}
          <CreatorProfileEditor
            token={token}
            canEditCategories={canEditCategories}
            initialProfile={{
              displayName: profile?.display_name || "Creator",
              pronouns: profile?.pronouns || "",
              discipline: profile?.discipline || "Music & Sound",
              city: profile?.city || "",
              bio: profile?.bio || "",
              photoUrl: profile?.photo_path || null,
              links: linksList,
              publicNote: nomination.public_note || "",
            }}
            selectedCategoryIds={selectedCategoryIds}
            openCategories={openCategories}
          />

          {/* PERFORMANCE CANDIDATE BADGE */}
          {linksList.some((l) => l.label === "Performance Request" && l.url === "yes") ||
          nomination.public_note?.includes("[PERFORMANCE REQUESTED]") ? (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-card border border-purple-500/40 bg-purple-950/30 p-5 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600/30 text-base font-bold text-purple-300">
                  🎵
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-purple-300">
                      Live Performance Candidate
                    </span>
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Registered for Denver Spotlight live performance showcases &amp; awards gala booking review.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-purple-500/40 bg-purple-500/20 px-3 py-1 font-mono text-xs font-semibold text-purple-300">
                Showcase Candidate
              </span>
            </div>
          ) : null}

          {/* STATUS STEPPER */}
          <div className="mb-10 rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md sm:p-8">
            <h2 className="mb-6 font-mono text-xs uppercase tracking-wider text-zinc-400">
              Committee Review Stage
            </h2>

            <div className="grid gap-4 sm:grid-cols-3 sm:gap-6">
              {STAGES.map((s, idx) => {
                const isPast = idx < activeStageIdx;
                const isCurrent = idx === activeStageIdx;

                return (
                  <div
                    key={s.key}
                    className={`relative rounded-card border p-4 transition-all ${
                      isCurrent
                        ? "border-[#a855f7] bg-[#a855f7]/10 text-white shadow-[0_0_15px_rgba(168,85,247,0.15)]"
                        : isPast
                          ? "border-emerald-500/40 bg-emerald-950/20 text-zinc-300"
                          : "border-white/10 bg-black/40 text-zinc-500"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                        {s.label}
                      </span>
                      {isPast && <span className="font-bold text-emerald-400">✓</span>}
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
            <div className="mt-6 rounded-xl border border-white/10 bg-zinc-950/80 p-4">
              <span className="font-mono text-[10px] uppercase text-zinc-500">Current Status</span>
              <p className="mt-1 text-sm text-zinc-200">
                {isFinalist
                  ? "Congratulations! This creator has been officially selected as a finalist and will appear on the 2027 public ballot."
                  : isRejected
                    ? "Thank you for this submission. This entry was not selected as a finalist for this season."
                    : currentStatus === "needs_info"
                      ? "The committee has requested additional portfolio links or details — use Edit Creator Profile above to update."
                      : currentStatus === "under_review"
                        ? "This submission is actively being evaluated alongside entries in its categories."
                        : "Submission received and queued for committee review. You can edit your creator profile above anytime."}
              </p>
              {nomination.public_note ? (
                <div className="mt-3 border-t border-white/10 pt-3">
                  <span className="font-mono text-[10px] uppercase text-zinc-500">
                    Public Statement:
                  </span>
                  <p className="mt-1 text-xs italic text-zinc-300">&ldquo;{nomination.public_note}&rdquo;</p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Submitted Categories */}
          {categories.length > 0 ? (
            <div className="mb-10 rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md">
              <span className="font-mono text-xs uppercase tracking-wider text-[#a855f7]">
                Submitted Categories ({categories.length} / 10)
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
          ) : null}

          {/* Interactive Thermal Receipt Printer & Ledger */}
          <div className="rounded-card border border-white/10 bg-black/80 p-6 backdrop-blur-md sm:p-10">
            <h2 className="mb-6 text-center font-heading text-xl font-bold text-white">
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
