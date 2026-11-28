import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfImage,
  WfNote,
  WfPageTitle,
  WfSection,
  WfPill,
} from "@/components/wireframe";
import { phase, sampleNomination, season } from "../../../_data";

export const metadata: Metadata = { title: "B3 Nomination Review Detail" };

const btn = "rounded border px-3 py-1 font-mono text-xs uppercase";

/** Sample candidate timeline (`nomination_events`) — newest first. */
const HISTORY = [
  { at: "Dec 14 · 10:05", who: "Elena R. (committee)", what: "submitted → under_review", note: "Public note: “Your submission is with the music subcommittee.”" },
  { at: "Dec 13 · 09:12", who: "System", what: "Status link re-sent (Lobby)", note: null },
  { at: sampleNomination.submittedAt, who: "Candidate", what: "Created · submitted", note: null },
];

export default async function B3NominationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const n = sampleNomination;

  return (
    <>
      <WfSection>
        <div className="mb-4">
          <Link
            href="/wf/backstage/nominations"
            className="font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            &larr; Back to Nominations Queue
          </Link>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow={`Nomination File · ${id}`}
            title={n.candidate.name}
            description={`Submitted ${n.submittedAt} · ${n.candidate.sub} · email + SMS verified`}
          />
          <div className="shrink-0 flex items-center gap-2">
            <WfPill strong>Under review</WfPill>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          <div className="flex flex-col gap-6">
            {/* PROFILE */}
            <WfBox label="Profile (nominee_profiles)">
              <p className="text-body text-zinc-200">
                &ldquo;Blending vintage brass textures with contemporary Denver neo-soul. Headline residency at
                Ophelia&rsquo;s Electric Soapbox. Released the full-length album &lsquo;Five Points Midnight&rsquo; in{" "}
                {season.eligibilityYear}.&rdquo;
              </p>
              <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap gap-4 font-mono text-caption text-zinc-400">
                <span>Email: m•••@delraymusic.com</span>
                <span>Phone: •••-•••-0192</span>
                <span>Web: instagram.com/marcusdelray</span>
              </div>
            </WfBox>

            {/* CATEGORIES */}
            <WfBox label="Categories (per-category decision)">
              <div className="space-y-6">
                {n.categories.map((c) => (
                  <div key={c.slug} className="rounded border border-zinc-800 bg-zinc-900/60 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="font-heading text-title text-zinc-100">{c.name}</h2>
                        <p className="text-caption text-zinc-400">
                          {c.blurb} Eligible work: {season.eligibilityYear}.
                        </p>
                      </div>
                      <WfPill>Pending decision</WfPill>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={`Decision for ${c.name}`}>
                      <button type="button" className={`${btn} border-zinc-500 bg-zinc-100 text-zinc-950 font-medium`}>
                        ✓ Finalist
                      </button>
                      <button type="button" className={`${btn} border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500`}>
                        Keep pending
                      </button>
                      <button type="button" className={`${btn} border-dashed border-zinc-600 bg-zinc-900 text-zinc-400 hover:border-zinc-400`}>
                        ✕ Not selected
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </WfBox>

            {/* WORK SAMPLES */}
            <WfBox label="Work samples">
              <div className="space-y-3 text-caption">
                {[
                  { kind: "Spotify", url: "https://open.spotify.com/album/sample" },
                  { kind: "YouTube", url: "https://www.youtube.com/watch?v=sample" },
                ].map((l) => (
                  <div key={l.kind} className="rounded border border-zinc-800 p-3 flex justify-between items-center gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase text-zinc-400">{l.kind} link</span>
                      <p className="truncate font-medium text-zinc-200">{l.url}</p>
                    </div>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-mono text-xs text-zinc-300 underline"
                    >
                      Open<span className="sr-only"> {l.kind} link (new tab)</span> &#8599;
                    </a>
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <span className="font-mono text-[10px] uppercase text-zinc-500">Proof images (signed URLs)</span>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <WfImage label="Live at Ophelia's · still" ratio="4/3" />
                  <WfImage label="Album artwork" ratio="4/3" />
                </div>
              </div>
              <WfNote kind="security" className="mt-4">
                Proof images live in the private <code>nominee-uploads</code> bucket and render via short-lived signed
                URLs. External links open in a new tab with <code>noopener noreferrer</code>.
              </WfNote>
            </WfBox>

            {/* HISTORY */}
            <WfBox label="History (nomination_events)">
              <ol className="space-y-3 text-caption">
                {HISTORY.map((h) => (
                  <li key={h.at} className="border-b border-zinc-800 pb-2">
                    <span className="font-mono text-[10px] text-zinc-500">
                      {h.at} · {h.who}
                    </span>
                    <p className="mt-1 text-zinc-200">{h.what}</p>
                    {h.note && <p className="text-zinc-400">{h.note}</p>}
                  </li>
                ))}
              </ol>
              <p className="mt-3 font-mono text-[11px] text-zinc-500">
                Staff-side detail (actor, staff notes, before/after) is in{" "}
                <Link href="/wf/backstage/audit" className="underline">
                  the audit log
                </Link>
                .
              </p>
            </WfBox>
          </div>

          {/* SIDEBAR: NOTES & DECISION */}
          <div className="flex flex-col gap-6">
            <WfBox label="Staff notes (internal only)">
              <div className="space-y-3 text-caption text-zinc-300">
                <div className="border-b border-zinc-800 pb-2">
                  <span className="font-mono text-[10px] text-zinc-500">Elena R. (committee) · 2h ago</span>
                  <p className="mt-1">Album released in {season.eligibilityYear}, eligible. Location: soft signal only.</p>
                </div>
                <div className="border-b border-zinc-800 pb-2">
                  <span className="font-mono text-[10px] text-zinc-500">Marcus V. · 45m ago</span>
                  <p className="mt-1">Strong live set. Good fit for Best Live Performance.</p>
                </div>
              </div>
              <div className="mt-4">
                <WfField as="textarea" label="Add staff note" name="staff_note" placeholder="Never shown to the candidate." />
                <button
                  type="button"
                  className="mt-2 rounded border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-200 hover:border-zinc-500"
                >
                  Post note
                </button>
              </div>
            </WfBox>

            <WfBox label="Decision">
              <div className="flex flex-col gap-3">
                <WfField
                  as="select"
                  label="Move nomination to"
                  name="to_status"
                  defaultValue="under_review"
                  options={[
                    { value: "under_review", label: "Under review (note only)" },
                    { value: "needs_info", label: "Needs info" },
                    { value: "finalist", label: "Finalist" },
                    { value: "rejected", label: "Not selected" },
                  ]}
                />
                <WfField
                  as="textarea"
                  label="Note to candidate (status page + email)"
                  name="public_note"
                  hint="Required for Needs info and Not selected."
                  defaultValue="Your submission is with the music subcommittee."
                />
                <WfButton href="/wf/backstage/nominations" className="w-full justify-center">
                  Save decision &rarr;
                </WfButton>
                <WfButton href="/wf/backstage/nominations" variant="secondary" className="w-full justify-center">
                  Cancel
                </WfButton>
              </div>
              <p className="mt-3 font-mono text-[11px] text-zinc-500">
                Finalists are announced when voting opens ({phase("voting").opens}).
              </p>
            </WfBox>

            <WfNote kind="security">
              L10: server-checked roles &mdash; owner and committee can decide; finalist &rarr; not selected is owner
              only. Every save goes through <code>transition_nomination</code> and is written to{" "}
              <code>audit_log</code>.
            </WfNote>
            <WfNote kind="behaviour" title="Open question">
              Should committee members be blocked from reviewing nominations they have a conflict with? Not in any
              contract today &mdash; needs a founder decision before Backend models it.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
