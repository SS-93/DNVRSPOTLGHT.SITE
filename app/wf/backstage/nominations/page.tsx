import type { Metadata } from "next";
import Link from "next/link";
import {
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTable,
  WfTabs,
  WfPill,
} from "@/components/wireframe";
import { categories, season } from "../../_data";
import { SAMPLE } from "../../_nav";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B3 Nominations Queue" };

/** 0008 `nominations.status` check constraint, in workflow order. */
const STATUSES = [
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Under review" },
  { key: "needs_info", label: "Needs info" },
  { key: "finalist", label: "Finalist" },
  { key: "rejected", label: "Not selected" },
  { key: "withdrawn", label: "Withdrawn" },
] as const;
type Status = (typeof STATUSES)[number]["key"];

/** Sample records only (dates sit inside the nominations phase). */
const QUEUE_DATA: { id: string; name: string; categories: string[]; date: string; status: Status }[] = [
  { id: SAMPLE.nomination, name: "Marcus Delray", categories: ["Artist of the Year", "Best Live Performance"], date: "Dec 12", status: "submitted" },
  { id: "nom-0143", name: "Sofia Vega", categories: ["Artist of the Year"], date: "Dec 13", status: "under_review" },
  { id: "nom-0144", name: "North Table Collective", categories: ["Breakout Act"], date: "Dec 14", status: "finalist" },
  { id: "nom-0145", name: "Velvet Room Lounge", categories: ["Venue of the Year"], date: "Dec 15", status: "needs_info" },
  { id: "nom-0146", name: "DJ Plateau", categories: ["DJ of the Year"], date: "Dec 16", status: "finalist" },
  { id: "nom-0147", name: "Denver Cypher Collective", categories: ["Community Champion"], date: "Dec 17", status: "rejected" },
  { id: "nom-0148", name: "Amara Jones", categories: ["Artist of the Year"], date: "Dec 18", status: "withdrawn" },
];

const label = (s: Status) => STATUSES.find((x) => x.key === s)?.label ?? s;

export default async function B3NominationsQueue({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const statusFilter = one(sp.status, "all");
  const categoryFilter = one(sp.category, "all");

  const byCategory =
    categoryFilter === "all"
      ? QUEUE_DATA
      : QUEUE_DATA.filter((r) => r.categories.some((c) => categories.find((x) => x.slug === categoryFilter)?.name === c));
  const filtered = statusFilter === "all" ? byCategory : byCategory.filter((r) => r.status === statusFilter);

  const qs = (status: string, category = categoryFilter) =>
    `/wf/backstage/nominations?status=${status}${category === "all" ? "" : `&category=${category}`}`;

  const columns = [
    { key: "candidate", label: "Candidate" },
    { key: "categories", label: "Categories" },
    { key: "submitted", label: "Submitted" },
    { key: "statusPill", label: "Status" },
    { key: "action", label: "Action" },
  ];

  const rows = filtered.map((r) => ({
    _id: r.id,
    candidate: (
      <div>
        <Link href={`/wf/backstage/nominations/${r.id}`} className="font-medium text-zinc-100 hover:underline">
          {r.name}
        </Link>
        <span className="block font-mono text-[10px] text-zinc-500">{r.id}</span>
      </div>
    ),
    categories: <span className="text-zinc-300">{r.categories.join(", ")}</span>,
    submitted: <span className="font-mono text-caption text-zinc-400">{r.date}</span>,
    statusPill: <WfPill strong={r.status === "finalist" || r.status === "needs_info"}>{label(r.status)}</WfPill>,
    action: (
      <Link
        href={`/wf/backstage/nominations/${r.id}`}
        className="font-mono text-xs text-zinc-300 underline hover:text-white"
        aria-label={`Review ${r.name}`}
      >
        Review &rarr;
      </Link>
    ),
  }));

  const bulk = "rounded border border-zinc-700 bg-black px-2.5 py-1 font-mono text-xs text-zinc-200 hover:border-zinc-500";

  return (
    <>
      <div className="border-b border-zinc-800 bg-zinc-900/40 px-6 py-2.5 md:px-10">
        <WfTabs
          label="Filter by status"
          items={[
            { label: `All (${byCategory.length})`, href: qs("all"), active: statusFilter === "all" },
            ...STATUSES.map((s) => ({
              label: `${s.label} (${byCategory.filter((r) => r.status === s.key).length})`,
              href: qs(s.key),
              active: statusFilter === s.key,
            })),
          ]}
        />
      </div>

      <WfSection>
        <WfPageTitle
          eyebrow={`Committee · ${season.name}`}
          title="Nomination Review Queue"
          description="Filter by status or category, open a submission to review its profile and work samples, then move it forward. Every decision is logged."
        />

        {/* CATEGORY FILTER */}
        <div className="mt-6">
          <WfTabs
            label="Filter by category"
            items={[
              { label: "All categories", href: qs(statusFilter, "all"), active: categoryFilter === "all" },
              ...categories.map((c) => ({ label: c.name, href: qs(statusFilter, c.slug), active: categoryFilter === c.slug })),
            ]}
          />
        </div>

        {/* BULK ACTIONS TOOLBAR */}
        <div className="mt-4 mb-4 rounded border border-zinc-800 bg-zinc-900/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-zinc-400">Bulk actions:</span>
              <button type="button" className={bulk}>Mark under review</button>
              <button type="button" className={bulk}>Approve as finalist</button>
              <button type="button" className={bulk}>Needs info&hellip;</button>
              <button type="button" className={`${bulk} border-dashed`}>Reject&hellip;</button>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              Showing {filtered.length} of {QUEUE_DATA.length} submissions
            </span>
          </div>
          <div className="mt-3 max-w-xl">
            <WfField
              name="bulk-reason"
              label="Reason / note to candidates (required for Needs info and Reject)"
              as="textarea"
              placeholder="Shown on each candidate's status page and in the email."
            />
          </div>
        </div>

        {/* TABLE */}
        {filtered.length > 0 ? (
          <WfTable caption="Nomination submissions queue" columns={columns} rows={rows} selectable />
        ) : (
          <p className="rounded border border-dashed border-zinc-700 p-6 text-center text-caption text-zinc-400">
            No nominations match this filter.
          </p>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <WfNote kind="data">
            Backed by <code>nominations</code> + <code>nomination_categories</code> (per-category pending / finalist /
            rejected) and <code>nominee_profiles</code>. Each action calls <code>transition_nomination</code>, which writes
            a <code>nomination_events</code> row (candidate timeline) and an <code>audit_log</code> row. Legal moves:
            submitted &rarr; under review / needs info / finalist / rejected; needs info &rarr; under review; finalist
            &rarr; rejected (owner only).
          </WfNote>
          <WfNote kind="behaviour" title="Open question">
            &ldquo;Flag&rdquo; has no nomination column in 0008 &mdash; flags live on the participant (e.g.{" "}
            <code>blocked</code>). Proposed: flag = staff-only note on the nomination. Confirm with the founder.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
