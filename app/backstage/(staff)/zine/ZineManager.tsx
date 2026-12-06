"use client";

import { useActionState, useState } from "react";
import { Plus, X, Trash2, BookOpen } from "lucide-react";
import {
  uploadZineIssueAction,
  deleteZineIssueAction,
  type ZineIssue,
  type ZineActionState,
} from "@/lib/actions/zine";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function ZineManager({
  issues,
  role,
}: {
  issues: ZineIssue[];
  role: string;
}) {
  const [state, action, pending] = useActionState<ZineActionState, FormData>(uploadZineIssueAction, {});
  const [isAddOpen, setIsAddOpen] = useState(false);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Cultural Zine Publications</h1>
          <p className="text-sm text-neutral-400">
            Publish digital magazine issues, photo spreads, and PDFs to the public Zine reader.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Publish New Issue
        </button>
      </div>

      {state.message ? <Alert tone="success">{state.message}</Alert> : null}
      {state.error ? <Alert>{state.error}</Alert> : null}

      {/* Issues List */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Published Editions</h2>

        {issues.length === 0 ? (
          <Card>
            <div className="py-12 text-center text-neutral-400 space-y-2">
              <BookOpen className="h-8 w-8 text-neutral-600 mx-auto" />
              <p className="font-medium text-white">No custom zine issues published yet.</p>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Upload your first issue above. The public /zine section is currently displaying the inaugural premiere issue.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {issues.map((iss) => (
              <Card key={iss.id} className="flex flex-col justify-between overflow-hidden">
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-neutral-900 border border-neutral-800">
                    <img src={iss.coverUrl} alt={iss.title} className="h-full w-full object-cover" />
                    <span className="absolute right-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[10px] text-purple-300 font-bold border border-white/20">
                      Issue #{iss.issueNumber}
                    </span>
                  </div>

                  <div>
                    <span className="font-mono text-[11px] text-purple-400">{iss.season}</span>
                    <h3 className="font-semibold text-white text-base mt-0.5">{iss.title}</h3>
                    <p className="text-xs text-neutral-400 line-clamp-2 mt-1">{iss.description}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-900 flex items-center justify-between">
                  <span className="text-xs text-neutral-500 font-mono">
                    {iss.pages?.length ?? 1} spreads {iss.assetUrl ? "· PDF/Media" : ""}
                  </span>

                  <form action={deleteZineIssueAction}>
                    <input type="hidden" name="id" value={iss.id} />
                    <button
                      type="submit"
                      className="text-xs text-red-500 hover:text-red-400 flex items-center gap-1"
                      onClick={(e) => {
                        if (!confirm(`Delete "${iss.title}"?`)) e.preventDefault();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Issue Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-xl rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h2 className="text-lg font-bold text-white">Publish New Zine Issue</h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await action(fd);
                setIsAddOpen(false);
              }}
              className="space-y-4"
            >
              <Field label="Issue Title" name="title" placeholder="e.g. Issue 02: Neon Nightscapes" required />

              <div className="grid grid-cols-2 gap-4">
                <Field label="Issue Number" name="issue_number" type="number" defaultValue={issues.length + 1} />
                <Field label="Season / Year" name="season" defaultValue="2026 / 2027" />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                  Format Type
                </label>
                <select
                  name="kind"
                  defaultValue="carousel"
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white"
                >
                  <option value="carousel">Interactive Slide Carousel (Spreads)</option>
                  <option value="pdf">Document Spread with PDF Download</option>
                  <option value="video">Motion Video Edition (MOV/MP4)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                  Cover Image <span className="text-purple-400">*</span>
                </label>
                <input
                  type="file"
                  name="cover_file"
                  required
                  accept="image/jpeg,image/png,image/webp"
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                  Primary Asset: PDF / Video (Optional)
                </label>
                <input
                  type="file"
                  name="primary_file"
                  accept="application/pdf,video/mp4,video/quicktime"
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-neutral-300"
                />
                <span className="mt-1 block text-[11px] text-neutral-500">
                  Upload PDF document for download or MOV/MP4 video clip.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                  Carousel Spread Pages (Optional Multi-Upload)
                </label>
                <input
                  type="file"
                  name="page_files"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-neutral-300"
                />
                <span className="mt-1 block text-[11px] text-neutral-500">
                  Select multiple page spreads for the carousel flip reader.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                  Issue Description &amp; Synopsis
                </label>
                <textarea
                  name="description"
                  rows={3}
                  placeholder="What stories, artists, and events are featured in this edition?"
                  className="w-full rounded border border-neutral-800 bg-neutral-900 p-2.5 text-sm text-white outline-none focus:border-purple-400"
                />
              </div>

              <div className="pt-3 flex justify-between items-center">
                <Submit pending={pending}>Publish Edition</Submit>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
