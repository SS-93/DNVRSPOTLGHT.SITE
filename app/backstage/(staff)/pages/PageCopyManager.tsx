"use client";

import { useActionState, useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, FileText, RotateCcw, Save, Search } from "lucide-react";
import {
  EDITABLE_PAGES,
  type EditablePageDef,
  type EditablePageKey,
  type PageCopyEntry,
} from "@/lib/page-copy";
import {
  resetPageCopyAction,
  savePageCopyAction,
  type PageCopyActionState,
} from "@/lib/actions/page-copy";

function PageCopyCard({
  def,
  entry,
}: {
  def: EditablePageDef;
  entry: PageCopyEntry;
}) {
  const [state, action, pending] = useActionState<PageCopyActionState, FormData>(
    savePageCopyAction,
    {},
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-neutral-950/90 p-5 shadow-lg transition hover:border-purple-500/35 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white">{def.label}</h2>
            <code className="rounded-full border border-purple-500/35 bg-purple-950/40 px-2.5 py-0.5 font-mono text-[10px] text-[#d8b4fe]">
              {def.route}
            </code>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500">
            Updates the public eyebrow, main page title, and subtitle/description immediately.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={def.route}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-300 transition hover:border-purple-400 hover:text-white"
          >
            View Live
            <ExternalLink className="h-3 w-3" />
          </a>

          <form action={resetPageCopyAction}>
            <input type="hidden" name="page_key" value={def.key} />
            <button
              type="submit"
              onClick={(e) => {
                if (!confirm(`Reset "${def.label}" copy back to default?`)) e.preventDefault();
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-neutral-800 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-400 transition hover:border-neutral-600 hover:text-white"
              title="Reset to default copy"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </form>
        </div>
      </div>

      {state.message ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{state.message}</span>
        </div>
      ) : null}
      {state.error ? (
        <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200">
          {state.error}
        </div>
      ) : null}

      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="page_key" value={def.key} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              Eyebrow / Kicker Subtitle
            </label>
            <input
              type="text"
              name="eyebrow"
              defaultValue={entry.eyebrow}
              className="w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              Main Page Title <span className="text-[#a855f7]">*</span>
            </label>
            <input
              type="text"
              name="title"
              required
              defaultValue={entry.title}
              className="w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Page Description / Intro Copy
          </label>
          <textarea
            name="description"
            rows={2}
            defaultValue={entry.description}
            className="w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-sm leading-relaxed text-white outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-purple-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {pending ? "Saving..." : `Save ${def.label}`}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function PageCopyManager({
  copyMap,
}: {
  copyMap: Record<EditablePageKey, PageCopyEntry>;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EDITABLE_PAGES;
    return EDITABLE_PAGES.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.route.toLowerCase().includes(q) ||
        copyMap[p.key].title.toLowerCase().includes(q),
    );
  }, [query, copyMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/40 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d8b4fe]">
            <FileText className="h-3.5 w-3.5 text-[#D50AE7]" />
            Site-Wide Copy CMS
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Page Titles, Subtitles &amp; Descriptions
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Edit the public eyebrow, headline title, and intro description on Zine, Gallery, Home, Submission Form, and every live site page.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter pages (e.g. Zine)..."
            className="w-full rounded-full border border-white/15 bg-neutral-950 py-2 pl-9 pr-4 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-purple-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((def) => (
          <PageCopyCard key={def.key} def={def} entry={copyMap[def.key]} />
        ))}
      </div>
    </div>
  );
}
