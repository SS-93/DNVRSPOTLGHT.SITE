import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfStat,
  WfTable,
  WfTabs,
} from "@/components/wireframe";
import { ballotRule, phaseWindow } from "../../_data";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B5 Vote Integrity" };

/** Duplicate-cluster signal types. IP is a soft signal (L9). */
const SIGNALS = [
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "ip", label: "IP hash" },
  { key: "device", label: "Device" },
] as const;
type Signal = (typeof SIGNALS)[number]["key"];

/** Sample clusters only. */
const CLUSTERS: { id: string; signal: Signal; key: string; ballots: number; category: string; detail: string; strength: "weak" | "moderate" | "strong" }[] = [
  { id: "cl-01", signal: "ip", key: "ip#a91f…", ballots: 16, category: "Artist of the Year", detail: "Shared IP hash (venue Wi-Fi during a show)", strength: "weak" },
  { id: "cl-02", signal: "device", key: "ua#77c0…", ballots: 9, category: "Breakout Act", detail: "Same device hash across 9 verified phones", strength: "strong" },
  { id: "cl-03", signal: "email", key: "*+n@mail.test", ballots: 6, category: "DJ of the Year", detail: "Plus-addressed variants of one inbox", strength: "strong" },
  { id: "cl-04", signal: "phone", key: "+1 720 •••-01xx", ballots: 5, category: "Breakout Act", detail: "Sequential VoIP numbers", strength: "moderate" },
];

const SPIKES = [
  { at: "Jan 24 · 21:40–21:41", category: "Breakout Act", nominee: "Lila Frost", ballots: 24, baseline: "≈2/min" },
  { at: "Jan 25 · 12:02–12:10", category: "Artist of the Year", nominee: "Sofia Vega", ballots: 31, baseline: "≈3/min", note: "Matches her IG post — likely organic" },
];

const FLAGGED = [
  { id: "bal-7f21", voter: "j•••@mail.test · •••-0117", category: "DJ of the Year", signals: "email cluster cl-03", at: "Jan 24 · 21:40" },
  { id: "bal-7f22", voter: "j•••@mail.test · •••-0118", category: "DJ of the Year", signals: "email cluster cl-03, velocity", at: "Jan 24 · 21:40" },
  { id: "bal-80a4", voter: "m•••@gmail.com · •••-4410", category: "Breakout Act", signals: "device cluster cl-02", at: "Jan 24 · 21:41" },
];

const actionBtn = "rounded border border-zinc-700 bg-black px-2 py-1 font-mono text-[11px] text-zinc-300 hover:border-zinc-400";

export default async function B5Integrity({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const by = one(sp.by, "all");
  const clusters = by === "all" ? CLUSTERS : CLUSTERS.filter((c) => c.signal === by);

  const clusterRows = clusters.map((c) => ({
    _id: c.id,
    cluster: (
      <div>
        <span className="font-mono text-xs font-medium text-zinc-100">
          {c.id} · {SIGNALS.find((s) => s.key === c.signal)?.label}
        </span>
        <span className="block font-mono text-[10px] text-zinc-500">{c.key}</span>
        <span className="block text-caption text-zinc-400">{c.detail}</span>
      </div>
    ),
    category: <span className="text-zinc-200">{c.category}</span>,
    ballots: <span className="font-mono font-medium text-zinc-100">{c.ballots}</span>,
    strength: (
      <span
        className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
          c.strength === "strong" ? "border-zinc-200 text-zinc-100" : c.strength === "moderate" ? "border-zinc-500 text-zinc-300" : "border-dashed border-zinc-700 text-zinc-500"
        }`}
      >
        {c.strength}
      </span>
    ),
    actions: (
      <div className="flex items-center gap-2">
        <button type="button" className={actionBtn}>Inspect</button>
        <button type="button" className={`${actionBtn} border-dashed`}>Void cluster&hellip;</button>
      </div>
    ),
  }));

  const flaggedRows = FLAGGED.map((f) => ({
    _id: f.id,
    ballot: <span className="font-mono text-xs text-zinc-100">{f.id}</span>,
    voter: <span className="font-mono text-[11px] text-zinc-400">{f.voter}</span>,
    category: <span className="text-zinc-200">{f.category}</span>,
    signals: <span className="text-caption text-zinc-400">{f.signals}</span>,
    at: <span className="font-mono text-[11px] text-zinc-500">{f.at}</span>,
    actions: (
      <div className="flex items-center gap-2">
        <button type="button" className={actionBtn}>Clear</button>
        <button type="button" className={`${actionBtn} border-dashed`}>Void&hellip;</button>
      </div>
    ),
  }));

  return (
    <>
      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Committee · Integrity"
            title="Vote Integrity"
            description={`Duplicate clusters, velocity spikes and flagged ballots for the voting window (${phaseWindow("voting")}). Rule: ${ballotRule()}. Nothing is voided automatically.`}
          />
          <div className="shrink-0 flex gap-2">
            <WfButton href="/wf/backstage/integrity?recount=done" variant="secondary" size="sm">
              Recount tallies &rarr;
            </WfButton>
          </div>
        </div>

        {one(sp.recount, "") === "done" && (
          <p role="status" className="mb-6 rounded border border-zinc-500 bg-zinc-900 p-3 font-mono text-caption text-zinc-200">
            Recount complete &middot; tallies recomputed excluding voided votes &middot; logged to audit_log.
          </p>
        )}

        {/* METRICS */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <WfStat label="Verified voters" value="14,289" hint="Email + SMS verified" />
          <WfStat label="Votes counted" value="98,104" hint="Excludes voided" />
          <WfStat label="Flagged ballots" value={String(FLAGGED.length)} hint={`Across ${CLUSTERS.length} clusters`} />
          <WfStat label="Voided votes" value="0" hint="Each void needs a reason" />
        </div>

        {/* CLUSTERS */}
        <div className="mt-8">
          <WfBox label={`Duplicate clusters (${clusters.length})`}>
            <div className="mb-4">
              <WfTabs
                label="Group clusters by signal"
                items={[
                  { label: "All", href: "/wf/backstage/integrity", active: by === "all" },
                  ...SIGNALS.map((s) => ({ label: s.label, href: `/wf/backstage/integrity?by=${s.key}`, active: by === s.key })),
                ]}
              />
            </div>
            {clusters.length > 0 ? (
              <WfTable
                caption="Duplicate clusters"
                columns={[
                  { key: "cluster", label: "Cluster" },
                  { key: "category", label: "Category" },
                  { key: "ballots", label: "Ballots" },
                  { key: "strength", label: "Strength" },
                  { key: "actions", label: "Actions" },
                ]}
                rows={clusterRows}
              />
            ) : (
              <p className="rounded border border-dashed border-zinc-700 p-6 text-center text-caption text-zinc-400">
                No clusters for this signal.
              </p>
            )}
          </WfBox>
        </div>

        {/* VELOCITY */}
        <div className="mt-8">
          <WfBox label="Velocity spikes">
            <ul className="divide-y divide-zinc-800 text-caption">
              {SPIKES.map((s) => (
                <li key={s.at} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <span className="font-mono text-[11px] text-zinc-500">{s.at}</span>
                    <p className="text-zinc-200">
                      {s.ballots} votes for {s.nominee} ({s.category}) &middot; baseline {s.baseline}
                    </p>
                    {s.note && <p className="text-zinc-500">{s.note}</p>}
                  </div>
                  <button type="button" className={actionBtn}>Flag ballots in window</button>
                </li>
              ))}
            </ul>
          </WfBox>
        </div>

        {/* FLAGGED BALLOTS */}
        <div className="mt-8">
          <WfBox label={`Flagged ballots (${FLAGGED.length})`}>
            <WfTable
              caption="Flagged ballots"
              columns={[
                { key: "ballot", label: "Ballot" },
                { key: "voter", label: "Voter (masked)" },
                { key: "category", label: "Category" },
                { key: "signals", label: "Signals" },
                { key: "at", label: "Flagged at" },
                { key: "actions", label: "Actions" },
              ]}
              rows={flaggedRows}
              selectable
            />
            <div className="mt-4 max-w-xl">
              <WfField
                as="textarea"
                name="void_reason"
                label="Void reason (required)"
                hint="Stored on the vote and in audit_log. Voids are reversible by an owner."
              />
            </div>
          </WfBox>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <WfNote kind="security">
            L9: IP is a soft signal only &mdash; shared Wi-Fi at venues, dorms and coffee shops is normal. A void needs
            a strong signal (device / email / phone cluster) or two moderate ones, plus a human reason.
          </WfNote>
          <WfNote kind="data">
            Planned Phase 4 migration (<code>voting_awards</code>): vote signals, invalidation (voided at / reason /
            by), integrity views and <code>cast_ballot</code>. Recount recomputes tallies from non-voided votes. Every
            void, clear and recount writes <code>audit_log</code>. Committee + owner only (L10).
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
