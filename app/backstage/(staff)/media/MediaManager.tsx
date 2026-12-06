"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import {
  uploadMediaAction,
  approveMediaAction,
  updateMediaAction,
  deleteMediaAction,
  type MediaActionState,
} from "@/lib/actions/media";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export interface MediaAssetItem {
  id: string;
  bucket: string;
  storagePath: string;
  url: string;
  kind: string;
  mime: string | null;
  bytes: number | null;
  credit: string;
  altText: string;
  caption: string;
  tags: string[];
  createdAt: string;
  uploadedBy: string | null;
}

const EVENTS = [
  { value: "gala-2026", label: "Awards Gala 2026" },
  { value: "connects", label: "Spotlight Connects" },
  { value: "backstage", label: "Backstage & Studio" },
];

function fmtBytes(bytes?: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaManager({
  assets,
  role,
}: {
  assets: MediaAssetItem[];
  role: string;
}) {
  const [uploadState, uploadAction, uploadPending] = useActionState<MediaActionState, FormData>(uploadMediaAction, {});
  const [tab, setTab] = useState<"all" | "approved" | "pending">("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = assets.filter((a) => {
    if (tab === "approved") return a.bucket === "media-public";
    if (tab === "pending") return a.bucket === "media-private";
    return true;
  });

  const approvedCount = assets.filter((a) => a.bucket === "media-public").length;
  const pendingCount = assets.filter((a) => a.bucket === "media-private").length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Media Library</h1>
          <p className="text-sm text-neutral-400">
            Upload ceremony photos, headshots, and media assets. Approved photos automatically appear in the public Event Gallery.
          </p>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">Total Uploads</span>
            <p className="font-mono text-2xl font-bold text-white">{assets.length}</p>
          </div>
          <div className="border-l border-neutral-800 pl-6">
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">Live in Gallery</span>
            <p className="font-mono text-2xl font-bold text-emerald-400">{approvedCount}</p>
          </div>
          {pendingCount > 0 ? (
            <div className="border-l border-neutral-800 pl-6">
              <span className="font-mono text-xs uppercase tracking-wider text-amber-400">Pending Review</span>
              <p className="font-mono text-2xl font-bold text-amber-400">{pendingCount}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Upload Card */}
      <Card title="Upload Media to Gallery">
        <form action={uploadAction} className="space-y-4">
          {uploadState.message ? <Alert tone="success">{uploadState.message}</Alert> : null}
          {uploadState.error ? <Alert>{uploadState.error}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-sm text-neutral-300 mb-1">
                Select Photo or Video <span className="text-purple-400">*</span>
              </label>
              <input
                type="file"
                name="file"
                required
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime"
                className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-purple-500"
              />
              <span className="mt-1 block text-[11px] text-neutral-500">
                JPEG, PNG, WEBP, AVIF up to 15 MB; MP4/MOV up to 50 MB.
              </span>
            </div>

            <div>
              <label className="block text-sm text-neutral-300 mb-1">Event Collection</label>
              <select
                name="tag"
                defaultValue="gala-2026"
                className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-white"
              >
                {EVENTS.map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Field
                label="Photographer Credit"
                name="credit"
                placeholder="e.g. Devon Miller"
                hint="Required for editorial accreditation"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Caption / Title" name="caption" placeholder="e.g. Stage Lighting at the Ogden Theatre" />
            <Field label="Alt Text" name="alt_text" placeholder="Visual description for screen readers" />
          </div>

          <div className="flex items-center justify-between pt-2">
            <Submit pending={uploadPending}>Upload Media Asset</Submit>
            <span className="text-xs text-neutral-500">
              {role === "owner" || role === "editor"
                ? "Auto-published to public gallery"
                : "Lands as draft pending owner/editor approval"}
            </span>
          </div>
        </form>
      </Card>

      {/* Tabs */}
      <div className="flex border-b border-neutral-800">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "all" ? "border-purple-500 text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          All Assets ({assets.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("approved")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "approved" ? "border-purple-500 text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Live in Gallery ({approvedCount})
        </button>
        <button
          type="button"
          onClick={() => setTab("pending")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "pending" ? "border-purple-500 text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Pending Review ({pendingCount})
        </button>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-neutral-400">
            <p>No media assets found in this view.</p>
            <p className="mt-1 text-xs text-neutral-500">Upload images above to build out the event gallery.</p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isApproved = item.bucket === "media-public";
            const eventName = EVENTS.find((e) => item.tags.includes(e.value))?.label ?? item.tags[0] ?? "Gallery";

            return (
              <Card key={item.id} className="flex flex-col justify-between overflow-hidden">
                <div className="space-y-3">
                  <div className="relative aspect-video w-full overflow-hidden rounded-md bg-neutral-900 border border-neutral-800">
                    {item.kind === "video" ? (
                      <video src={item.url} controls className="h-full w-full object-cover" />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.altText || item.caption}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    )}
                    <span
                      className={`absolute right-2 top-2 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider shadow ${
                        isApproved
                          ? "bg-emerald-950/90 text-emerald-400 border border-emerald-800"
                          : "bg-amber-950/90 text-amber-300 border border-amber-800"
                      }`}
                    >
                      {isApproved ? "Live" : "Draft"}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-semibold text-white text-sm truncate">
                      {item.caption || item.altText || "Untitled Asset"}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-neutral-900 px-2 py-0.5 text-[11px] font-mono text-purple-300 border border-purple-900/50">
                        {eventName}
                      </span>
                      <span className="text-[11px] text-neutral-500 font-mono">
                        {fmtBytes(item.bytes)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-neutral-400">
                      Photo by <strong className="text-neutral-200">{item.credit}</strong>
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-900 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!isApproved && (role === "owner" || role === "editor") ? (
                      <form action={approveMediaAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          Approve for Gallery
                        </button>
                      </form>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setEditingId(editingId === item.id ? null : item.id)}
                      className="text-xs text-neutral-400 hover:text-white underline underline-offset-4"
                    >
                      {editingId === item.id ? "Close" : "Edit Tags"}
                    </button>
                  </div>

                  {(role === "owner" || role === "editor") && (
                    <form action={deleteMediaAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <button
                        type="submit"
                        className="text-xs text-red-500 hover:text-red-400"
                        onClick={(e) => {
                          if (!confirm("Are you sure you want to delete this media asset?")) e.preventDefault();
                        }}
                      >
                        Delete
                      </button>
                    </form>
                  )}
                </div>

                {editingId === item.id ? (
                  <form action={updateMediaAction} className="mt-4 pt-4 border-t border-neutral-800 space-y-3">
                    <input type="hidden" name="id" value={item.id} />
                    <Field label="Credit" name="credit" defaultValue={item.credit} />
                    <Field label="Caption" name="caption" defaultValue={item.caption} />
                    <div>
                      <label className="block text-xs text-neutral-400 mb-1">Collection</label>
                      <select
                        name="tag"
                        defaultValue={item.tags[0] ?? "connects"}
                        className="w-full rounded border border-neutral-800 bg-neutral-900 px-2 py-1 text-xs text-white"
                      >
                        {EVENTS.map((e) => (
                          <option key={e.value} value={e.value}>
                            {e.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <Submit>Save Tags</Submit>
                    </div>
                  </form>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
