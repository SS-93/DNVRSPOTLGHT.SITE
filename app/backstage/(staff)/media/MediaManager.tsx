"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Loader2, MapPin, Pencil, Trash2, FolderOpen, Upload, X } from "lucide-react";
import {
  createMediaSignedUploadAction,
  commitMediaAssetAction,
  approveMediaAction,
  updateMediaAction,
  deleteMediaAction,
  createAlbumAction,
  updateAlbumAction,
  deleteAlbumAction,
  type GalleryAlbum,
  type AlbumActionState,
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
  location: string;
  altText: string;
  caption: string;
  tags: string[];
  createdAt: string;
  uploadedBy: string | null;
}

function fmtBytes(bytes?: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function cleanFilenameCaption(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function putFileToSignedUrl(signedUrl: string, file: File): Promise<void> {
  const res = await fetch(signedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "x-upsert": "true",
      "cache-control": "max-age=3600",
    },
    body: file,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const text = await res.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as { message?: string; error?: string };
          detail = parsed.message || parsed.error || text.slice(0, 180);
        } catch {
          detail = text.slice(0, 180);
        }
      }
    } catch {
      // ignore body read failure
    }
    throw new Error(`Storage upload failed (${detail})`);
  }
}

function AlbumEditRow({
  album,
  photoCount,
  canDelete,
  onDone,
}: {
  album: GalleryAlbum;
  photoCount: number;
  canDelete: boolean;
  onDone: () => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState<AlbumActionState, FormData>(
    async (prev, fd) => {
      const res = await updateAlbumAction(prev, fd);
      if (!res.error) {
        setEditing(false);
        router.refresh();
        onDone();
      }
      return res;
    },
    {}
  );

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-white">{album.title}</h3>
            <span className="rounded bg-neutral-900 px-2 py-0.5 font-mono text-[11px] text-[#d8b4fe] border border-purple-500/30">
              {album.slug}
            </span>
            <span className="rounded bg-neutral-900 px-2 py-0.5 font-mono text-[11px] text-neutral-400 border border-neutral-800">
              Order #{album.sortOrder}
            </span>
          </div>
          {album.description ? (
            <p className="text-xs text-neutral-400">{album.description}</p>
          ) : (
            <p className="text-xs text-neutral-600 italic">No description set.</p>
          )}
          <p className="font-mono text-[11px] text-neutral-500 pt-1">
            {photoCount} {photoCount === 1 ? "asset" : "assets"} in this album
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#d8b4fe] hover:text-white transition"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? "Close" : "Edit"}
          </button>

          {canDelete ? (
            photoCount === 0 ? (
              <form
                action={async (fd) => {
                  await deleteAlbumAction(fd);
                  router.refresh();
                }}
              >
                <input type="hidden" name="id" value={album.id} />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-400"
                  onClick={(e) => {
                    if (!confirm(`Delete album "${album.title}"?`)) e.preventDefault();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </form>
            ) : (
              <span
                className="text-[11px] text-neutral-600 cursor-not-allowed"
                title="Re-tag or delete assets in this album before deleting it"
              >
                In use
              </span>
            )
          ) : null}
        </div>
      </div>

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state.message ? <Alert tone="success">{state.message}</Alert> : null}

      {editing ? (
        <form action={formAction} className="pt-4 border-t border-neutral-800 space-y-3">
          <input type="hidden" name="id" value={album.id} />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="Album Title" name="title" defaultValue={album.title} required />
            </div>
            <Field
              label="Display Order"
              name="sort_order"
              type="number"
              defaultValue={album.sortOrder}
              required={false}
            />
          </div>
          <Field
            label="Description"
            name="description"
            defaultValue={album.description}
            placeholder="Short editorial subtitle shown on the gallery tab"
            required={false}
          />
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-neutral-500 font-mono">
              Album URL <strong className="text-neutral-300">/{album.slug}</strong> stays stable so existing photos remain linked.
            </span>
            <Submit pending={pending}>Save Album</Submit>
          </div>
        </form>
      ) : null}
    </Card>
  );
}

export default function MediaManager({
  assets,
  albums,
  role,
}: {
  assets: MediaAssetItem[];
  albums: GalleryAlbum[];
  role: string;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const createAlbumFormRef = useRef<HTMLFormElement | null>(null);

  const [tab, setTab] = useState<"all" | "approved" | "pending" | "albums">("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Direct batch upload form state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [tag, setTag] = useState<string>(albums[0]?.slug ?? "gala-2026");
  const [credit, setCredit] = useState("");
  const [location, setLocation] = useState("");
  const [caption, setCaption] = useState("");
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadPercent, setUploadPercent] = useState<number>(0);
  const [uploadNotice, setUploadNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  // Create Album action state
  const [albumCreateState, albumCreateAction, albumCreatePending] = useActionState<
    AlbumActionState,
    FormData
  >(async (prev, fd) => {
    const res = await createAlbumAction(prev, fd);
    if (!res.error) {
      createAlbumFormRef.current?.reset();
      router.refresh();
    }
    return res;
  }, {});

  const albumBySlug = new Map(albums.map((a) => [a.slug, a]));
  const albumCounts = new Map<string, number>();
  for (const a of albums) albumCounts.set(a.slug, 0);
  for (const asset of assets) {
    for (const t of asset.tags) {
      albumCounts.set(t, (albumCounts.get(t) ?? 0) + 1);
    }
  }

  const filtered = assets.filter((a) => {
    if (tab === "approved") return a.bucket === "media-public";
    if (tab === "pending") return a.bucket === "media-private";
    return true;
  });

  const approvedCount = assets.filter((a) => a.bucket === "media-public").length;
  const pendingCount = assets.filter((a) => a.bucket === "media-private").length;
  const canManageAll = role === "owner" || role === "editor";

  function handleSelectFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    setSelectedFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}:${f.lastModified}`));
      const next = [...prev];
      for (const f of incoming) {
        const key = `${f.name}:${f.size}:${f.lastModified}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(f);
        }
      }
      return next;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeSelectedFile(idx: number) {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleDirectUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploadNotice(null);

    if (selectedFiles.length === 0) {
      setUploadNotice({ tone: "error", text: "Please select one or more image or video files to upload." });
      return;
    }

    const total = selectedFiles.length;
    const isBatch = total > 1;
    const targetTag = tag || albums[0]?.slug || "";

    setUploading(true);
    setUploadPercent(0);

    let succeeded = 0;
    const failures: string[] = [];

    try {
      for (let i = 0; i < total; i++) {
        const file = selectedFiles[i]!;
        const stepLabel = isBatch ? `[${i + 1}/${total}] ` : "";

        try {
          setUploadProgress(`${stepLabel}Preparing upload for ${file.name}…`);
          const signed = await createMediaSignedUploadAction({
            filename: file.name,
            contentType: file.type,
            bytes: file.size,
          });

          if (
            signed.error ||
            !signed.signedUrl ||
            !signed.id ||
            !signed.bucket ||
            !signed.storagePath ||
            !signed.kind
          ) {
            failures.push(`${file.name}: ${signed.error || "Could not prepare upload."}`);
            continue;
          }

          setUploadProgress(`${stepLabel}Uploading ${file.name} (${fmtBytes(file.size)})…`);
          await putFileToSignedUrl(signed.signedUrl, file);

          setUploadProgress(`${stepLabel}Saving metadata for ${file.name}…`);
          const trimmedCaption = caption.trim();
          const itemCaption = isBatch
            ? trimmedCaption
              ? `${trimmedCaption} #${i + 1}`
              : cleanFilenameCaption(file.name)
            : trimmedCaption;

          const itemAlt = isBatch
            ? altText.trim() || itemCaption || file.name
            : altText.trim();

          const commit = await commitMediaAssetAction({
            id: signed.id,
            bucket: signed.bucket,
            storagePath: signed.storagePath,
            kind: signed.kind,
            mime: file.type,
            bytes: file.size,
            credit,
            location,
            caption: itemCaption,
            altText: itemAlt,
            tag: targetTag,
          });

          if (commit.error) {
            failures.push(`${file.name}: ${commit.error}`);
            continue;
          }

          succeeded += 1;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "Upload failed.";
          failures.push(`${file.name}: ${msg}`);
        } finally {
          setUploadPercent(Math.round(((i + 1) / total) * 100));
        }
      }

      if (succeeded > 0 && failures.length === 0) {
        setUploadNotice({
          tone: "success",
          text:
            succeeded === 1
              ? "Media uploaded successfully!"
              : `Batch complete — uploaded ${succeeded} of ${total} media assets! You can edit albums, captions, or tags per photo below.`,
        });
        setSelectedFiles([]);
        setCaption("");
        setAltText("");
      } else if (succeeded > 0 && failures.length > 0) {
        setUploadNotice({
          tone: "error",
          text: `Uploaded ${succeeded} of ${total} assets. ${failures.length} failed: ${failures.slice(0, 3).join(" · ")}`,
        });
        setSelectedFiles([]);
      } else {
        setUploadNotice({
          tone: "error",
          text: failures.slice(0, 3).join(" · ") || "Upload failed.",
        });
      }

      if (succeeded > 0) {
        router.refresh();
      }
    } finally {
      setUploading(false);
      setUploadProgress(null);
      setUploadPercent(0);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Media Library</h1>
          <p className="text-sm text-neutral-400">
            Upload ceremony photos and videos, tag venues &amp; photographers, and manage public Gallery albums.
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
              <span className="font-mono text-xs uppercase tracking-wider text-[#d8b4fe]">Pending Review</span>
              <p className="font-mono text-2xl font-bold text-[#d8b4fe]">{pendingCount}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Upload Card */}
      <Card title="Upload Media to Gallery (Single or Batch)">
        <form onSubmit={handleDirectUpload} className="space-y-4">
          {uploadNotice ? <Alert tone={uploadNotice.tone}>{uploadNotice.text}</Alert> : null}

          {uploadProgress ? (
            <div className="space-y-2 rounded-md border border-purple-500/40 bg-purple-950/40 px-3.5 py-2.5 text-xs text-[#d8b4fe]">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Loader2 className="h-4 w-4 animate-spin text-[#a855f7] shrink-0" />
                  <span className="font-mono truncate">{uploadProgress}</span>
                </div>
                <span className="font-mono text-[11px] text-white shrink-0">{uploadPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-900">
                <div
                  className="h-full bg-gradient-to-r from-[#a855f7] to-[#D50AE7] transition-[width] duration-200"
                  style={{ width: `${Math.max(4, uploadPercent)}%` }}
                />
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-sm text-neutral-300 mb-1.5">
                Drag &amp; Drop or Select Photo(s) / Video(s) <span className="text-[#a855f7]">*</span>
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!uploading) setIsDragging(true);
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!uploading) setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  if (!uploading && e.dataTransfer?.files?.length) {
                    handleSelectFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => {
                  if (!uploading) fileInputRef.current?.click();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !uploading) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
                  isDragging
                    ? "border-[#D50AE7] bg-purple-950/35 shadow-[0_0_24px_rgba(213,10,231,0.25)]"
                    : "border-neutral-700 bg-neutral-900/70 hover:border-[#a855f7]/70 hover:bg-neutral-900"
                } ${uploading ? "pointer-events-none opacity-60" : ""}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  disabled={uploading}
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime"
                  onChange={(e) => handleSelectFiles(e.target.files)}
                  className="sr-only"
                />
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-purple-500/40 bg-purple-950/50 text-[#d8b4fe] transition group-hover:border-[#D50AE7] group-hover:text-white">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-white">
                  {isDragging ? "Drop files to add to batch" : "Drag & drop photos or videos here"}
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  or <span className="font-semibold text-[#d8b4fe] underline underline-offset-4">browse multiple files</span> from your device
                </p>
                <span className="mt-2 block text-[11px] text-neutral-500">
                  JPEG, PNG, WEBP, AVIF up to 15 MB each · MP4/MOV up to 50 MB · Edit album, location &amp; tags per photo after upload
                </span>
              </div>

              {selectedFiles.length > 0 ? (
                <div className="mt-3 rounded-lg border border-purple-500/30 bg-neutral-950/80 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#d8b4fe]">
                      {selectedFiles.length} {selectedFiles.length === 1 ? "file" : "files"} queued ·{" "}
                      {fmtBytes(selectedFiles.reduce((acc, f) => acc + f.size, 0))} total
                    </span>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setSelectedFiles([])}
                      className="text-[11px] text-neutral-400 hover:text-white disabled:opacity-40"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {selectedFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${f.size}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-[11px] text-neutral-200"
                      >
                        <span className="max-w-[180px] truncate">{f.name}</span>
                        <span className="font-mono text-[10px] text-neutral-500">{fmtBytes(f.size)}</span>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => removeSelectedFile(idx)}
                          className="text-neutral-500 hover:text-white disabled:opacity-40"
                          aria-label={`Remove ${f.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div>
              <label className="block text-sm text-neutral-300 mb-1.5">Album / Collection</label>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                disabled={uploading}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
              >
                {albums.length === 0 ? (
                  <option value="connects">Spotlight Connects</option>
                ) : (
                  albums.map((a) => (
                    <option key={a.id} value={a.slug}>
                      {a.title}
                    </option>
                  ))
                )}
              </select>
              <span className="mt-1 block text-[11px] text-neutral-500">
                Manage or add albums in the Albums tab below.
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm text-neutral-300">Photographer Credit</span>
              <input
                type="text"
                value={credit}
                onChange={(e) => setCredit(e.target.value)}
                disabled={uploading}
                placeholder="e.g. Devon Miller"
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
              <span className="block text-xs text-neutral-500">
                Defaults to your staff display name if left blank.
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm text-neutral-300 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#a855f7]" />
                Location / Venue
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                disabled={uploading}
                placeholder="e.g. Number 38 · RiNo, Ogden Theatre"
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
              <span className="block text-xs text-neutral-500">
                Displayed alongside photographer credit in the public Gallery.
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm text-neutral-300">
                {selectedFiles.length > 1 ? "Shared Caption Prefix (Optional)" : "Caption / Title"}
              </span>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                disabled={uploading}
                placeholder={
                  selectedFiles.length > 1
                    ? "Leave blank to use each photo's filename, or enter a prefix"
                    : "e.g. Stage Lighting at the Ogden Theatre"
                }
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm text-neutral-300">
                {selectedFiles.length > 1 ? "Default Alt Text (Optional)" : "Alt Text"}
              </span>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                disabled={uploading}
                placeholder="Visual description for screen readers"
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={uploading || selectedFiles.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading…
                </>
              ) : selectedFiles.length > 1 ? (
                `Upload ${selectedFiles.length} Assets`
              ) : (
                "Upload Media Asset"
              )}
            </button>
            <span className="text-xs text-neutral-500">
              {canManageAll
                ? "Auto-published to public gallery"
                : "Lands as draft pending owner/editor approval"}
            </span>
          </div>
        </form>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-neutral-800">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "all" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          All Assets ({assets.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("approved")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "approved" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Live in Gallery ({approvedCount})
        </button>
        <button
          type="button"
          onClick={() => setTab("pending")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "pending" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Pending Review ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setTab("albums")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition inline-flex items-center gap-1.5 ${
            tab === "albums" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5 text-[#a855f7]" />
          Albums ({albums.length})
        </button>
      </div>

      {/* Tab Content */}
      {tab === "albums" ? (
        <div className="space-y-6">
          {/* Create Album Card */}
          <Card
            title={
              <span className="inline-flex items-center gap-1.5">
                <FolderPlus className="h-3.5 w-3.5 text-[#a855f7]" />
                Create New Gallery Album
              </span>
            }
          >
            <form ref={createAlbumFormRef} action={albumCreateAction} className="space-y-4">
              {albumCreateState.error ? <Alert tone="error">{albumCreateState.error}</Alert> : null}
              {albumCreateState.message ? <Alert tone="success">{albumCreateState.message}</Alert> : null}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Field
                    label="Album Title"
                    name="title"
                    placeholder="e.g. Summer Showcase 2026"
                    required
                  />
                </div>
                <Field
                  label="Display Order"
                  name="sort_order"
                  type="number"
                  defaultValue={albums.length + 1}
                  required={false}
                  hint="Lower numbers appear first"
                />
              </div>

              <Field
                label="Description (Optional)"
                name="description"
                placeholder="e.g. Live sets, cyphers, and portraits from Denver Spotlight's summer series."
                required={false}
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-neutral-500">
                  A clean hyphenated web address is generated automatically from the album title.
                </span>
                <Submit pending={albumCreatePending}>Create Album</Submit>
              </div>
            </form>
          </Card>

          {/* Existing Albums */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Existing Albums ({albums.length})
            </h2>
            {albums.length === 0 ? (
              <Card>
                <div className="py-10 text-center text-neutral-400">
                  <p>No gallery albums configured yet.</p>
                  <p className="mt-1 text-xs text-neutral-500">Create your first album above.</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-3">
                {albums.map((album) => (
                  <AlbumEditRow
                    key={album.id}
                    album={album}
                    photoCount={albumCounts.get(album.slug) ?? 0}
                    canDelete={canManageAll}
                    onDone={() => {}}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : filtered.length === 0 ? (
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
            const primaryTag = item.tags[0] ?? "";
            const matchedAlbum = primaryTag ? albumBySlug.get(primaryTag) : undefined;
            const eventName = matchedAlbum?.title ?? (primaryTag || "Gallery");
            const hasOrphanTag = Boolean(primaryTag && !matchedAlbum);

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
                          : "bg-purple-950/90 text-[#d8b4fe] border border-purple-700/70"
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
                      <span className="rounded bg-neutral-900 px-2 py-0.5 text-[11px] font-mono text-[#d8b4fe] border border-purple-900/50">
                        {eventName}
                      </span>
                      <span className="text-[11px] text-neutral-500 font-mono">
                        {fmtBytes(item.bytes)}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1">
                      <p className="text-xs text-neutral-400">
                        Photo by <strong className="text-neutral-200">{item.credit}</strong>
                      </p>
                      {item.location ? (
                        <p className="flex items-center gap-1 text-xs text-[#d8b4fe]">
                          <MapPin className="h-3 w-3 text-[#a855f7] shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-900 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!isApproved && canManageAll ? (
                      <form
                        action={async (fd) => {
                          await approveMediaAction(fd);
                          router.refresh();
                        }}
                      >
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
                      {editingId === item.id ? "Close" : "Edit Details"}
                    </button>
                  </div>

                  {canManageAll && (
                    <form
                      action={async (fd) => {
                        await deleteMediaAction(fd);
                        router.refresh();
                      }}
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <button
                        type="submit"
                        className="text-xs text-red-500 hover:text-red-400"
                        onClick={(e) => {
                          if (!confirm("Are you sure you want to delete this media asset?")) {
                            e.preventDefault();
                          }
                        }}
                      >
                        Delete
                      </button>
                    </form>
                  )}
                </div>

                {editingId === item.id ? (
                  <form
                    action={async (fd) => {
                      await updateMediaAction(fd);
                      setEditingId(null);
                      router.refresh();
                    }}
                    className="mt-4 pt-4 border-t border-neutral-800 space-y-3"
                  >
                    <input type="hidden" name="id" value={item.id} />
                    <Field label="Photographer Credit" name="credit" defaultValue={item.credit} required={false} />
                    <Field
                      label="Location / Venue"
                      name="location"
                      defaultValue={item.location}
                      placeholder="e.g. Number 38 · RiNo, Ogden Theatre"
                      required={false}
                    />
                    <Field label="Caption" name="caption" defaultValue={item.caption} required={false} />
                    <Field label="Alt Text" name="alt_text" defaultValue={item.altText} required={false} />
                    <div>
                      <label className="block text-xs text-neutral-400 mb-1">Album / Collection</label>
                      <select
                        name="tag"
                        defaultValue={primaryTag || albums[0]?.slug || "connects"}
                        className="w-full rounded border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#a855f7]"
                      >
                        {hasOrphanTag ? (
                          <option value={primaryTag}>{primaryTag} (Archived)</option>
                        ) : null}
                        {albums.map((a) => (
                          <option key={a.id} value={a.slug}>
                            {a.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <Submit>Save Details</Submit>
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
