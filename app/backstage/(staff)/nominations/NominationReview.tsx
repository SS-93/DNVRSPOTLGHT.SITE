"use client";

import { useActionState, useState } from "react";
import { updateNominationStatusAction, type NominationActionState } from "@/lib/actions/nominations";
import { Alert, Card, Submit } from "@/components/backstage/ui";

export interface NominationItem {
  id: string;
  candidate_name: string;
  discipline: string | null;
  bio: string | null;
  status: string;
  submitted_at: string;
  categories: string[];
  public_note: string | null;
  staff_notes: string | null;
  links?: { label: string; url: string }[];
}

const STATUS_PILLS: Record<string, { label: string; style: string }> = {
  submitted: { label: "Submitted", style: "bg-blue-950 text-blue-300 border-blue-800" },
  under_review: { label: "Under Review", style: "bg-amber-950 text-amber-300 border-amber-800" },
  needs_info: { label: "Needs Info", style: "bg-purple-950 text-purple-300 border-purple-800" },
  finalist: { label: "Finalist", style: "bg-emerald-950 text-emerald-300 border-emerald-800" },
  rejected: { label: "Not Selected", style: "bg-neutral-900 text-neutral-400 border-neutral-700" },
  withdrawn: { label: "Withdrawn", style: "bg-neutral-900 text-neutral-500 border-neutral-800" },
};

export default function NominationReview({
  nominations,
}: {
  nominations: NominationItem[];
}) {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [activeItem, setActiveItem] = useState<NominationItem | null>(null);

  const performerCount = nominations.filter((n) =>
    (n.links ?? []).some((l) => l.label === "Performance Request" && l.url === "yes") ||
    n.public_note?.includes("[PERFORMANCE REQUESTED]")
  ).length;

  const filtered =
    filterStatus === "all"
      ? nominations
      : filterStatus === "performers"
      ? nominations.filter(
          (n) =>
            (n.links ?? []).some((l) => l.label === "Performance Request" && l.url === "yes") ||
            n.public_note?.includes("[PERFORMANCE REQUESTED]")
        )
      : nominations.filter((n) => n.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Nominees &amp; Submissions</h1>
          <p className="text-sm text-neutral-400">Review artist submissions and assign finalists.</p>
        </div>
        <div className="font-mono text-sm text-neutral-400">
          Total Submissions: <strong className="text-white">{nominations.length}</strong>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-800 pb-3">
        <button
            type="button"
            onClick={() => setFilterStatus("performers")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
              filterStatus === "performers"
                ? "bg-purple-600 text-white font-bold"
                : "border border-purple-500/40 bg-purple-950/40 text-purple-300 hover:bg-purple-900/50"
            }`}
          >
            🎵 Performance Requests ({performerCount})
          </button>
        {["all", "submitted", "under_review", "finalist", "rejected"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
              filterStatus === st
                ? "bg-white text-black"
                : "bg-neutral-900 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            }`}
          >
            {st === "all" ? "All" : STATUS_PILLS[st]?.label ?? st}
            {st === "all"
              ? ` (${nominations.length})`
              : ` (${nominations.filter((n) => n.status === st).length})`}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card>
            <div className="py-12 text-center text-sm text-neutral-400">
              No submissions found {filterStatus !== "all" ? `under status "${filterStatus}"` : ""}.
            </div>
          </Card>
        ) : (
          filtered.map((nom) => (
            <NominationCard
              key={nom.id}
              nomination={nom}
              isOpen={activeItem?.id === nom.id}
              onToggle={() => setActiveItem(activeItem?.id === nom.id ? null : nom)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function NominationCard({
  nomination,
  isOpen,
  onToggle,
}: {
  nomination: NominationItem;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const [state, action, pending] = useActionState<NominationActionState, FormData>(updateNominationStatusAction, {});
  const pill = STATUS_PILLS[nomination.status] ?? { label: nomination.status, style: "bg-neutral-800 text-neutral-300" };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-white">{nomination.candidate_name}</h3>
            {(nomination.links ?? []).some((l) => l.label === "Performance Request" && l.url === "yes") ||
            nomination.public_note?.includes("[PERFORMANCE REQUESTED]") ? (
              <span className="rounded bg-purple-950 px-2 py-0.5 font-mono text-[10px] font-semibold text-purple-300 border border-purple-800">
                🎵 Performer Candidate
              </span>
            ) : null}
            <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase font-semibold ${pill.style}`}>
              {pill.label}
            </span>
            {nomination.discipline ? (
              <span className="text-xs text-neutral-500">· {nomination.discipline}</span>
            ) : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <span>Categories:</span>
            {nomination.categories.length > 0 ? (
              nomination.categories.map((c) => (
                <span key={c} className="rounded bg-neutral-800 px-1.5 py-0.5 text-neutral-300">
                  {c}
                </span>
              ))
            ) : (
              <span className="italic text-neutral-500">None specified</span>
            )}
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-500">
              Submitted {new Date(nomination.submitted_at).toLocaleDateString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="rounded border border-neutral-700 px-3 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
        >
          {isOpen ? "Close" : "Review"}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 border-t border-neutral-800 pt-4">
          {(nomination.links ?? []).some((l) => ["Music Video", "EPK", "Website", "Instagram"].includes(l.label)) ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {(nomination.links ?? []).map((l) =>
                l.url.startsWith("http") ? (
                  <a
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-300 hover:border-purple-500 hover:text-white"
                  >
                    <span>{l.label === "Music Video" ? "🎬" : l.label === "EPK" ? "📁" : "🔗"}</span>
                    <span>{l.label} &rarr;</span>
                  </a>
                ) : null
              )}
            </div>
          ) : null}

          {nomination.bio ? (
            <div className="mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Bio / Statement</span>
              <p className="mt-1 text-sm text-neutral-300">{nomination.bio}</p>
            </div>
          ) : null}

          <form action={action} className="space-y-4 rounded-lg bg-neutral-900/60 p-4">
            {state.message ? <Alert tone="success">{state.message}</Alert> : null}
            {state.error ? <Alert>{state.error}</Alert> : null}

            <input type="hidden" name="id" value={nomination.id} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Status
                </label>
                <select
                  name="status"
                  defaultValue={nomination.status}
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-neutral-400"
                >
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under review</option>
                  <option value="needs_info">Needs info</option>
                  <option value="finalist">Approve as Finalist</option>
                  <option value="rejected">Not selected (Rejected)</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Staff Notes (Private)
                </label>
                <input
                  type="text"
                  name="staff_notes"
                  defaultValue={nomination.staff_notes ?? ""}
                  placeholder="Internal notes for committee"
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-neutral-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Public Note (Visible to candidate on their status page)
              </label>
              <input
                type="text"
                name="public_note"
                defaultValue={nomination.public_note ?? ""}
                placeholder="e.g. Please upload higher-res work sample"
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-neutral-400"
              />
            </div>

            <div className="flex justify-end pt-1">
              <Submit pending={pending}>Save decision</Submit>
            </div>
          </form>
        </div>
      )}
    </Card>
  );
}
