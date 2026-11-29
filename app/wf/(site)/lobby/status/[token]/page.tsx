import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfImage,
  WfNote,
  WfPageTitle,
  WfPill,
  WfSection,
  WfSetting,
  WfTabs,
} from "@/components/wireframe";
import { phase, sampleNomination, season, verifyChannels } from "../../../../_data";
import { one, type SearchParams } from "../../../../_util";

export const metadata: Metadata = { title: "W5 Candidate Status (Lobby)" };

/** Mirrors `nominations.status` in 0008 (withdrawn omitted: no candidate-facing RPC yet). */
type ReviewState = "submitted" | "under_review" | "needs_info" | "finalist" | "rejected";

const STATES: { key: ReviewState; label: string }[] = [
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Under review" },
  { key: "needs_info", label: "Needs info" },
  { key: "finalist", label: "Finalist" },
  { key: "rejected", label: "Not selected" },
];

const NOTE: Record<ReviewState, string> = {
  submitted: "Submission received and queued for committee review.",
  under_review: "Your submission is with the music subcommittee. Portfolio link verified.",
  needs_info: "Could you send a link to a full live set? The current sample is a 30-second clip.",
  finalist: "Congratulations! You're a finalist and will appear on the public ballot.",
  rejected:
    "Thank you for sharing your work. You weren't selected as a finalist this season, and we hope to see you next year.",
};

export default async function W5CandidateStatus({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: SearchParams;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const raw = one(sp.state, "under_review");
  const state: ReviewState = STATES.some((s) => s.key === raw) ? (raw as ReviewState) : "under_review";
  const decided = state === "finalist" || state === "rejected";
  const { candidate } = sampleNomination;

  const dot = (done: boolean, current = false) =>
    `absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
      done
        ? "bg-zinc-200 text-black"
        : current
          ? "border border-zinc-400 bg-zinc-900 text-zinc-200"
          : "border border-zinc-700 bg-zinc-950 text-zinc-600"
    }`;

  return (
    <>
      <div className="border-b border-zinc-800 px-6 py-3 md:px-10">
        <WfTabs
          label="Preview review status"
          items={STATES.map((s) => ({
            label: s.label,
            href: `/wf/lobby/status/${token}?state=${s.key}`,
            active: s.key === state,
          }))}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Lobby · Candidate status"
            title={candidate.name}
            description={`Your private status page for the ${season.name}.`}
          />
          <div className="flex flex-col items-end gap-1.5 font-mono text-[11px]">
            <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-300">
              Private link · don&rsquo;t share
            </span>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-6">
            {/* TIMELINE */}
            <WfBox label="Review timeline">
              <ol className="relative ml-2 space-y-6 border-l border-zinc-800 pl-6">
                <li className="relative">
                  <span className={dot(true)} aria-hidden="true">
                    ✓
                  </span>
                  <p className="font-heading text-title text-zinc-100">Nomination submitted</p>
                  <p className="font-mono text-caption text-zinc-500">{sampleNomination.submittedAt}</p>
                  <p className="mt-1 text-caption text-zinc-400">
                    {sampleNomination.categories.length} categories · identity verified ({verifyChannels()}).
                  </p>
                </li>

                <li className="relative">
                  <span className={dot(decided, !decided)} aria-hidden="true">
                    {decided ? "✓" : "●"}
                  </span>
                  <p className="font-heading text-title text-zinc-100">Committee review</p>
                  <p className="font-mono text-caption text-zinc-500">
                    {state === "submitted" ? (
                      "In the queue"
                    ) : decided ? (
                      `Completed ${sampleNomination.decidedAt}`
                    ) : (
                      <>
                        Review window{" "}
                        <WfSetting k="phases.review">
                          {phase("review").opens} – {phase("review").closes}
                        </WfSetting>
                      </>
                    )}
                  </p>
                  <div className="mt-2 rounded border border-zinc-800 bg-zinc-900/60 p-3 text-caption text-zinc-300">
                    <p className="font-mono text-[10px] uppercase text-zinc-400">Note from the team</p>
                    <p className="mt-1">{NOTE[state]}</p>
                  </div>
                  {state === "needs_info" && (
                    <div className="mt-3 flex flex-col gap-3 rounded border border-dashed border-zinc-600 p-3">
                      <WfField
                        as="textarea"
                        label="Your reply to the committee"
                        name="needs_info_reply"
                        placeholder="Add the link or details they asked for…"
                      />
                      <WfButton size="sm" disabled>
                        Send reply (proposed)
                      </WfButton>
                      <WfNote kind="behaviour" title="Open question">
                        Replying to &ldquo;Needs info&rdquo; from the status link needs a backend RPC that isn&rsquo;t in
                        the 0008 contract. Until then the email says &ldquo;reply to this email&rdquo; and staff update
                        the nomination in B3.
                      </WfNote>
                    </div>
                  )}
                </li>

                <li className="relative">
                  <span className={dot(false, state === "finalist")} aria-hidden="true">
                    ○
                  </span>
                  <p className="font-heading text-title text-zinc-100">Public voting</p>
                  <p className="font-mono text-caption text-zinc-500">
                    {state === "rejected" ? (
                      "—"
                    ) : (
                      <>
                        Opens <WfSetting k="phases.voting.opens">{phase("voting").opens}</WfSetting>
                      </>
                    )}
                  </p>
                </li>
              </ol>
            </WfBox>

            {/* CATEGORY STATUS */}
            <WfBox label="Your categories">
              <ul className="divide-y divide-zinc-800">
                {sampleNomination.categories.map((c, i) => (
                  <li key={c.slug} className="flex items-center justify-between py-3">
                    <span className="font-medium text-zinc-200">{c.name}</span>
                    {state === "finalist" ? (
                      i === 0 ? (
                        <WfPill strong>Finalist</WfPill>
                      ) : (
                        <WfPill>Not selected</WfPill>
                      )
                    ) : state === "rejected" ? (
                      <WfPill>Not selected</WfPill>
                    ) : state === "needs_info" ? (
                      <WfPill strong>Needs info</WfPill>
                    ) : (
                      <WfPill>{state === "submitted" ? "Submitted" : "Under review"}</WfPill>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-zinc-500">
                Each category is decided separately (<code>nomination_categories.status</code>).
              </p>
            </WfBox>

            {/* ACTIONS — proposed only */}
            <WfBox label="Candidate actions (proposed)" dashed>
              <div className="flex flex-wrap items-center gap-3">
                <WfButton size="sm" disabled>
                  Edit profile
                </WfButton>
                <WfButton size="sm" variant="secondary" disabled>
                  Replace work samples
                </WfButton>
                <WfButton size="sm" variant="ghost" disabled>
                  Withdraw nomination
                </WfButton>
              </div>
              <WfNote kind="behaviour" title="Open question" className="mt-3">
                Profile edits / sample swaps via the status link? 0008 has no edit-via-token RPC. Withdraw exists in{" "}
                <code>transition_nomination</code> (participant actor &rarr; <code>withdrawn</code>) but no server path
                resolves a status token to that participant yet. Shown disabled until the founder decides and
                Middleware publishes the actions.
              </WfNote>
            </WfBox>
          </div>

          {/* SIDEBAR */}
          <div className="flex flex-col gap-6">
            <WfBox label="How you'll appear if selected">
              <WfImage label={`${candidate.name} · Press photo`} ratio="1/1" className="mb-3" />
              <h3 className="font-heading text-title text-zinc-100">{candidate.name}</h3>
              <p className="font-mono text-xs text-zinc-400">{candidate.sub}</p>
              {state === "finalist" && (
                <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3">
                  <span className="font-mono text-[10px] text-zinc-500">Public profile:</span>
                  <Link
                    href={`/wf/awards/nominees/${candidate.slug}`}
                    className="font-mono text-xs text-zinc-300 underline"
                  >
                    /awards/nominees/{candidate.slug}
                  </Link>
                </div>
              )}
            </WfBox>

            <WfNote kind="security">
              L7: the raw token in the URL is the only key; the DB stores <code>hmac(token)</code>. Page is{" "}
              <code>noindex</code>, <code>no-store</code>, <code>Referrer-Policy: no-referrer</code> (next.config). The
              token can be revoked and re-minted from B3; lost links are re-sent from{" "}
              <Link href="/wf/lobby" className="underline">
                /lobby
              </Link>
              .
            </WfNote>

            <WfNote kind="data">
              <code>getStatusByToken(token)</code> → <code>resolve_status_token</code> (0008): profile, per-category
              status, team note. Invalid/revoked token → generic &ldquo;This link has expired&rdquo; page with a
              link to /lobby (no hint whether a nomination exists).
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
