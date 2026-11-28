import type { Metadata } from "next";
import Link from "next/link";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfSetting,
  WfTable,
} from "@/components/wireframe";
import { season, categories } from "../../_data";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B4 Season & Rules Editor" };

const rowBtn = "font-mono text-xs text-zinc-300 underline hover:text-white";

/** Checkbox row with an explicit id/htmlFor pair. */
function Toggle({ id, label, checked, hint }: { id: string; label: string; checked: boolean; hint?: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-caption text-zinc-200">
        <input
          id={id}
          type="checkbox"
          defaultChecked={checked}
          className="accent-zinc-200"
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <label htmlFor={id} className="cursor-pointer">
          {label}
        </label>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="ml-6 mt-0.5 font-mono text-[11px] text-zinc-500">
          {hint}
        </p>
      )}
    </div>
  );
}

export default async function B4SeasonRules({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const editing = categories.find((c) => c.slug === one(sp.edit, ""));
  const r = season.rules;

  const categoryColumns = [
    { key: "order", label: "Order" },
    { key: "name", label: "Category" },
    { key: "eligibility", label: "Eligibility" },
    { key: "open", label: "Open" },
    { key: "actions", label: "Actions" },
  ];

  const categoryRows = categories.map((c, i) => ({
    _id: c.slug,
    order: (
      <span className="flex items-center gap-1 font-mono text-zinc-300">
        {i + 1}
        <button type="button" className="px-1 text-zinc-500 hover:text-white" aria-label={`Move ${c.name} up`} disabled={i === 0}>
          ↑
        </button>
        <button
          type="button"
          className="px-1 text-zinc-500 hover:text-white"
          aria-label={`Move ${c.name} down`}
          disabled={i === categories.length - 1}
        >
          ↓
        </button>
      </span>
    ),
    name: (
      <div>
        <span className="font-medium text-zinc-100">{c.name}</span>
        <code className="block font-mono text-[10px] text-zinc-500">{c.slug}</code>
      </div>
    ),
    eligibility: <span className="text-caption text-zinc-400">Season default</span>,
    open: (
      <span className="flex items-center gap-1.5 text-caption text-zinc-300">
        <input id={`open-${c.slug}`} type="checkbox" defaultChecked className="accent-zinc-200" />
        <label htmlFor={`open-${c.slug}`}>Open</label>
      </span>
    ),
    actions: (
      <Link href={`/wf/backstage/season?edit=${c.slug}#category-editor`} className={rowBtn}>
        Edit<span className="sr-only"> {c.name}</span>
      </Link>
    ),
  }));

  return (
    <>
      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Season Governance"
            title="Season Dates, Categories &amp; Voting Rules"
            description={
              <>
                Phase windows, categories and the rules every public page renders from, for{" "}
                <WfSetting k="season.name">{season.name}</WfSetting>.
              </>
            }
          />
          <div className="shrink-0">
            <WfButton href="/wf/backstage/season?saved=true">Save All Changes &rarr;</WfButton>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr] items-start">
          <div className="flex flex-col gap-6">
            {/* SEASON */}
            <WfBox label="Season">
              <div className="grid gap-3 sm:grid-cols-2">
                <WfField label="Season name" name="season_name" defaultValue={season.name} />
                <WfField label="Year" name="season_year" type="number" defaultValue={String(season.year)} />
                <WfField label="Ceremony date" name="ceremony_at" defaultValue={season.ceremonyDate} />
                <WfField label="Venue" name="venue" defaultValue={season.venue} hint="Not in 0008 seasons — proposed field." />
              </div>
            </WfBox>

            {/* PHASE SCHEDULE */}
            <WfBox label="Phase windows">
              <div className="space-y-4">
                {season.phases.map((p, i) => (
                  <div key={p.key} className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-zinc-800 pb-3 items-center">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-zinc-500">Phase 0{i + 1}</span>
                      <h2 className="font-medium text-zinc-100">{p.label}</h2>
                    </div>
                    <WfField label="Opens" name={`phase_${p.key}_opens`} defaultValue={p.opens} />
                    <WfField label="Closes" name={`phase_${p.key}_closes`} defaultValue={p.closes} />
                  </div>
                ))}
              </div>
            </WfBox>

            {/* CATEGORIES CRUD */}
            <WfBox label={`Award categories (${categories.length})`}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <span className="text-caption text-zinc-400">
                  Order sets the display and ballot order. Closed categories stay visible but refuse new nominations.
                </span>
                <Link href="/wf/backstage/season?edit=new#category-editor" className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-200 hover:border-zinc-500">
                  + Add category
                </Link>
              </div>

              <WfTable caption="Award categories" columns={categoryColumns} rows={categoryRows} />

              <div id="category-editor" className="mt-6 scroll-mt-24 rounded border border-dashed border-zinc-700 p-4">
                <span className="font-mono text-[10px] uppercase text-zinc-500">
                  {editing ? `Editing · ${editing.name}` : one(sp.edit, "") === "new" ? "New category" : "Category editor (pick Edit on a row)"}
                </span>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <WfField label="Name" name="cat_name" defaultValue={editing?.name ?? ""} />
                  <WfField label="Slug" name="cat_slug" defaultValue={editing?.slug ?? ""} hint="Lowercase, dashes. Changing it breaks shared links." />
                  <WfField as="textarea" label="Description" name="cat_description" defaultValue={editing?.blurb ?? ""} className="sm:col-span-2" />
                  <WfField
                    as="textarea"
                    label="Eligibility (blank = season default)"
                    name="cat_eligibility"
                    placeholder={r.eligibility}
                    className="sm:col-span-2"
                  />
                </div>
              </div>
            </WfBox>
          </div>

          {/* RULES */}
          <div className="flex flex-col gap-6">
            <WfBox label="Voting rules">
              <div className="space-y-4">
                <WfField
                  as="select"
                  label="Voting frequency"
                  name="frequency"
                  defaultValue={r.frequency}
                  options={[
                    { value: "once", label: "Once per season" },
                    { value: "daily", label: "Once a day" },
                  ]}
                />
                <WfField label="Votes per category" name="votes_per_cat" type="number" defaultValue={String(r.votesPerCategory)} />

                <div className="rounded border border-zinc-800 bg-zinc-900/40 p-3 space-y-3">
                  <span className="font-mono text-[10px] uppercase text-zinc-400">Verification &amp; guards</span>
                  <Toggle id="require-email" label="Require email code" checked={r.requireEmail} />
                  <Toggle id="require-sms" label="Require SMS code" checked={r.requireSms} />
                  <Toggle
                    id="block-self-vote"
                    label="Block candidates from voting for themselves"
                    checked={!r.allowSelfVote}
                    hint="Default OFF (nominees may vote for themselves). Founder decision pending."
                  />
                </div>
                <WfField
                  as="textarea"
                  label="Voter eligibility (shown on rules + ballot)"
                  name="voter_eligibility"
                  defaultValue={r.voterEligibility}
                  hint="Location is a soft signal only (L9) — never a hard block."
                />
              </div>
            </WfBox>

            <WfBox label="Nomination rules">
              <div className="space-y-4">
                <Toggle id="self-nomination-only" label="Self-nomination only" checked={r.selfNominationOnly} />
                <Toggle id="require-review" label="Nominations require committee review" checked />
                <div className="grid gap-3 sm:grid-cols-2">
                  <WfField label="Max categories per nomination" name="max_cats" type="number" defaultValue={String(r.maxCategoriesPerNomination)} hint="Editable; default 3." />
                  <WfField label="Max work images" name="max_images" type="number" defaultValue={String(r.maxImages)} />
                  <WfField label="Max links" name="max_links" type="number" defaultValue={String(r.maxLinks)} />
                  <WfField label="Max image size (MB)" name="max_image_mb" type="number" defaultValue={String(r.maxImageMb)} />
                </div>
                <WfField as="textarea" label="Candidate eligibility (season default)" name="eligibility" defaultValue={r.eligibility} />
              </div>
              <div className="mt-6 pt-3 border-t border-zinc-800">
                <WfButton href="/wf/backstage/season?saved=true" size="sm" className="w-full justify-center">
                  Save rules &rarr;
                </WfButton>
              </div>
            </WfBox>

            <WfNote kind="data">
              Writes <code>seasons</code> (dates + <code>rules jsonb</code>) and <code>award_categories</code> (
              <code>sort_order</code>, <code>is_open</code>, <code>eligibility</code>). Not in 0008 yet: venue, max
              links, max image MB, self-nomination-only, voter/candidate eligibility text &mdash; proposed{" "}
              <code>rules</code> keys for Backend.
            </WfNote>
            <WfNote kind="security">
              L8 + L10: owner-only edits, each written to <code>audit_log</code> with before/after. Changing rules while
              voting is open shows a confirm step.
            </WfNote>
            <WfNote kind="behaviour" title="Open question">
              Self-vote: keep allowing nominees to vote for themselves (toggle OFF), or block it? The wireframe ships
              with it OFF.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
