"use client";

import { useActionState, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  FolderOpen,
  FolderPlus,
  GripVertical,
  LayoutGrid,
  ListOrdered,
  Loader2,
  MapPin,
  Pencil,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createMediaSignedUploadAction,
  commitMediaAssetAction,
  approveMediaAction,
  updateMediaAction,
  deleteMediaAction,
  reorderMediaAssetsAction,
  createAlbumAction,
  updateAlbumAction,
  deleteAlbumAction,
  type GalleryAlbum,
  type AlbumActionState,
} from "@/lib/actions/media";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";
import OrderedCrudTable, { type OrderedCrudItem } from "@/components/backstage/OrderedCrudTable";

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
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [albumFilter, setAlbumFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggingAssetId, setDraggingAssetId] = useState<string | null>(null);
  const [dragOverAssetId, setDragOverAssetId] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [orderedAssets, setOptimisticAssets] = useOptimistic(assets);
  const [reorderPending, startReorder] = useTransition();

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
  for (const asset of orderedAssets) {
    for (const t of asset.tags) {
      albumCounts.set(t, (albumCounts.get(t) ?? 0) + 1);
    }
  }

  const filtered = orderedAssets.filter((a) => {
    if (tab === "approved" && a.bucket !== "media-public") return false;
    if (tab === "pending" && a.bucket !== "media-private") return false;
    if (albumFilter !== "all" && !a.tags.includes(albumFilter)) return false;
    return true;
  });

  const approvedCount = orderedAssets.filter((a) => a.bucket === "media-public").length;
  const pendingCount = orderedAssets.filter((a) => a.bucket === "media-private").length;
  const canManageAll = role === "owner" || role === "editor";
  const editingAsset = editingId ? orderedAssets.find((a) => a.id === editingId) ?? null : null;

  /**
   * Reorder a subset of IDs (e.g., current tab or album filter) while keeping
   * all non-filtered assets in their exact relative slots, then persist full order.
   */
  function commitSubsetOrder(newSubsetIds: string[]) {
    const subsetSet = new Set(newSubsetIds);
    const byId = new Map(orderedAssets.map((a) => [a.id, a]));
    let cursor = 0;
    const nextMaster = orderedAssets.map((item) => {
      if (!subsetSet.has(item.id)) return item;
      const replacementId = newSubsetIds[cursor++];
      return (replacementId ? byId.get(replacementId) : undefined) ?? item;
    });
    const fullIds = nextMaster.map((a) => a.id);

    setOrderNotice("Saving gallery order…");
    startReorder(async () => {
      setOptimisticAssets(nextMaster);
      const res = await reorderMediaAssetsAction(fullIds);
      if (res.error) {
        setOrderNotice(res.error);
      } else {
        setOrderNotice("Gallery photo order saved live!");
        router.refresh();
      }
    });
  }

  function moveFilteredItem(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= filtered.length) return;
    const ids = filtered.map((a) => a.id);
    const [moved] = ids.splice(fromIdx, 1);
    if (!moved) return;
    ids.splice(toIdx, 0, moved);
    commitSubsetOrder(ids);
  }

  function handleGridDrop(targetId: string) {
    if (!draggingAssetId || draggingAssetId === targetId) {
      setDraggingAssetId(null);
      setDragOverAssetId(null);
      return;
    }
    const fromIdx = filtered.findIndex((a) => a.id === draggingAssetId);
    const toIdx = filtered.findIndex((a) => a.id === targetId);
    setDraggingAssetId(null);
    setDragOverAssetId(null);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveFilteredItem(fromIdx, toIdx);
    }
  }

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

      {/* Tabs + View Mode Switcher + Album Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-2">
        <div className="flex flex-wrap">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === "all" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
            }`}
          >
            All Assets ({orderedAssets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("approved")}
            className={`cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === "approved" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
            }`}
          >
            Live in Gallery ({approvedCount})
          </button>
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={`cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === "pending" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
            }`}
          >
            Pending Review ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setTab("albums")}
            className={`cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition inline-flex items-center gap-1.5 ${
              tab === "albums" ? "border-[#a855f7] text-white" : "border-transparent text-neutral-400 hover:text-white"
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#a855f7]" />
            Albums ({albums.length})
          </button>
        </div>

        {tab !== "albums" ? (
          <div className="flex flex-wrap items-center gap-2 pb-1">
            {albums.length > 0 ? (
              <select
                aria-label="Filter by album"
                value={albumFilter}
                onChange={(e) => setAlbumFilter(e.target.value)}
                className="rounded-full border border-white/15 bg-neutral-950 px-3 py-1.5 font-mono text-[11px] text-neutral-200 outline-none focus:border-[#a855f7]"
              >
                <option value="all">All Albums</option>
                {albums.map((a) => (
                  <option key={a.id} value={a.slug}>
                    {a.title} ({albumCounts.get(a.slug) ?? 0})
                  </option>
                ))}
              </select>
            ) : null}

            <div
              role="group"
              aria-label="Media display layout"
              className="inline-flex rounded-full border border-white/15 bg-neutral-950 p-0.5 font-mono text-[10px] uppercase tracking-wider"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 transition ${
                  viewMode === "grid"
                    ? "bg-purple-600 text-white"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                Photo Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 transition ${
                  viewMode === "list"
                    ? "bg-purple-600 text-white"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <ListOrdered className="h-3 w-3" />
                Ordered List
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {orderNotice && tab !== "albums" ? (
        <div className="flex items-center justify-between rounded-xl border border-purple-500/35 bg-purple-950/25 px-4 py-2 font-mono text-xs text-[#d8b4fe]">
          <span>{orderNotice}</span>
          <button
            type="button"
            onClick={() => setOrderNotice(null)}
            className="cursor-pointer text-neutral-400 hover:text-white"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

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
      ) : viewMode === "list" ? (
        <div className="space-y-4">
          <OrderedCrudTable
            title="Gallery Photo Order"
            itemLabel="photos"
            searchPlaceholder="Search captions, photographers, locations, albums..."
            emptyTitle="No media assets found in this view"
            emptyDescription="Upload photos above or switch album filters."
            reorderDisabled={reorderPending}
            items={filtered.map((item): OrderedCrudItem & { raw: MediaAssetItem } => {
              const isApproved = item.bucket === "media-public";
              const primaryTag = item.tags[0] ?? "";
              const matchedAlbum = primaryTag ? albumBySlug.get(primaryTag) : undefined;
              const eventName = matchedAlbum?.title ?? (primaryTag || "Gallery");

              return {
                id: item.id,
                title: item.caption || item.altText || "Untitled Asset",
                subtitle: [
                  `Photo by ${item.credit}`,
                  item.location ? item.location : null,
                  fmtBytes(item.bytes),
                ]
                  .filter(Boolean)
                  .join(" · "),
                badge: eventName,
                status: {
                  label: isApproved ? "Live" : "Draft",
                  active: isApproved,
                },
                thumbnailUrl: item.kind === "video" ? undefined : item.url,
                thumbnailFit: "cover",
                raw: item,
              };
            })}
            onReorder={(orderedIds) => commitSubsetOrder(orderedIds)}
            onEdit={(entry) => setEditingId(entry.id)}
            onDelete={
              canManageAll
                ? async (entry) => {
                    const fd = new FormData();
                    fd.set("id", entry.id);
                    await deleteMediaAction(fd);
                    router.refresh();
                  }
                : undefined
            }
            renderExtraActions={(entry) =>
              entry.raw.bucket !== "media-public" && canManageAll ? (
                <button
                  type="button"
                  onClick={async () => {
                    const fd = new FormData();
                    fd.set("id", entry.id);
                    await approveMediaAction(fd);
                    router.refresh();
                  }}
                  title="Approve for public gallery"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/50 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-600 hover:text-white"
                >
                  <Check className="h-3 w-3" />
                  <span className="hidden sm:inline">Approve</span>
                </button>
              ) : null
            }
          />

          {/* Slide-in / Modal Editor for Ordered List Mode */}
          {editingAsset ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
              onClick={() => setEditingId(null)}
            >
              <div
                className="w-full max-w-lg rounded-2xl border border-purple-500/40 bg-neutral-950 p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Edit Photo Details</h3>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="cursor-pointer rounded-full p-1 text-neutral-400 hover:text-white"
                    aria-label="Close editor"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form
                  action={async (fd) => {
                    await updateMediaAction(fd);
                    setEditingId(null);
                    router.refresh();
                  }}
                  className="space-y-3"
                >
                  <input type="hidden" name="id" value={editingAsset.id} />
                  <Field label="Photographer Credit" name="credit" defaultValue={editingAsset.credit} required={false} />
                  <Field
                    label="Location / Venue"
                    name="location"
                    defaultValue={editingAsset.location}
                    placeholder="e.g. Number 38 · RiNo, Ogden Theatre"
                    required={false}
                  />
                  <Field label="Caption" name="caption" defaultValue={editingAsset.caption} required={false} />
                  <Field label="Alt Text" name="alt_text" defaultValue={editingAsset.altText} required={false} />
                  <div>
                    <label className="mb-1 block text-xs text-neutral-400">Album / Collection</label>
                    <select
                      name="tag"
                      defaultValue={editingAsset.tags[0] || albums[0]?.slug || "connects"}
                      className="w-full rounded border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-xs text-white outline-none focus:border-[#a855f7]"
                    >
                      {albums.map((a) => (
                        <option key={a.id} value={a.slug}>
                          {a.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="cursor-pointer rounded border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 hover:text-white"
                    >
                      Cancel
                    </button>
                    <Submit>Save Details</Submit>
                  </div>
                </form>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-500">
            Drag &amp; drop any photo card (or use arrow buttons) to reorder how images appear on{" "}
            <span className="text-[#d8b4fe]">/gallery</span>.
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item, idx) => {
              const isApproved = item.bucket === "media-public";
              const primaryTag = item.tags[0] ?? "";
              const matchedAlbum = primaryTag ? albumBySlug.get(primaryTag) : undefined;
              const eventName = matchedAlbum?.title ?? (primaryTag || "Gallery");
              const hasOrphanTag = Boolean(primaryTag && !matchedAlbum);
              const isDraggingCard = draggingAssetId === item.id;
              const isDragTarget = dragOverAssetId === item.id && draggingAssetId !== item.id;

              return (
                <div
                  key={item.id}
                  draggable={!reorderPending}
                  onDragStart={() => setDraggingAssetId(item.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverAssetId !== item.id) setDragOverAssetId(item.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverAssetId === item.id) setDragOverAssetId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleGridDrop(item.id);
                  }}
                  onDragEnd={() => {
                    setDraggingAssetId(null);
                    setDragOverAssetId(null);
                  }}
                  className={`rounded-xl transition ${
                    isDraggingCard
                      ? "opacity-45 scale-[0.98]"
                      : isDragTarget
                        ? "ring-2 ring-[#D50AE7] shadow-[0_0_24px_rgba(213,10,231,0.35)]"
                        : ""
                  }`}
                >
                  <Card className="flex h-full flex-col justify-between overflow-hidden">
                    <div className="space-y-3">
                      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
                        {item.kind === "video" ? (
                          <video src={item.url} controls className="h-full w-full object-cover" />
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.url}
                            alt={item.altText || item.caption}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        )}
                        {/* Top-left Drag Handle + Rank Pill */}
                        <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full border border-white/15 bg-black/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f5d0fe] backdrop-blur-md cursor-grab active:cursor-grabbing">
                          <GripVertical className="h-3 w-3 text-[#D50AE7]" />
                          #{String(idx + 1).padStart(2, "0")}
                        </div>
                        <span
                          className={`absolute right-2 top-2 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider shadow ${
                            isApproved
                              ? "border border-emerald-800 bg-emerald-950/90 text-emerald-400"
                              : "border border-purple-700/70 bg-purple-950/90 text-[#d8b4fe]"
                          }`}
                        >
                          {isApproved ? "Live" : "Draft"}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {item.caption || item.altText || "Untitled Asset"}
                          </h3>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={reorderPending || idx === 0}
                              onClick={() => moveFilteredItem(idx, idx - 1)}
                              aria-label="Move earlier"
                              title="Move earlier"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/10 bg-white/5 text-neutral-400 hover:border-purple-400 hover:text-white disabled:opacity-30"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={reorderPending || idx === filtered.length - 1}
                              onClick={() => moveFilteredItem(idx, idx + 1)}
                              aria-label="Move later"
                              title="Move later"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/10 bg-white/5 text-neutral-400 hover:border-purple-400 hover:text-white disabled:opacity-30"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded border border-purple-900/50 bg-neutral-900 px-2 py-0.5 font-mono text-[11px] text-[#d8b4fe]">
                            {eventName}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-500">
                            {fmtBytes(item.bytes)}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1">
                          <p className="text-xs text-neutral-400">
                            Photo by <strong className="text-neutral-200">{item.credit}</strong>
                          </p>
                          {item.location ? (
                            <p className="flex items-center gap-1 text-xs text-[#d8b4fe]">
                              <MapPin className="h-3 w-3 shrink-0 text-[#a855f7]" />
                              <span className="truncate">{item.location}</span>
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-900 pt-3">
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
                          className="cursor-pointer text-xs text-neutral-400 underline underline-offset-4 hover:text-white"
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
                            className="cursor-pointer text-xs text-red-500 hover:text-red-400"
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
                        className="mt-4 space-y-3 border-t border-neutral-800 pt-4"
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
                          <label className="mb-1 block text-xs text-neutral-400">Album / Collection</label>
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
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
