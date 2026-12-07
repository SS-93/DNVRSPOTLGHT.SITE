"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  X,
  Trash2,
  BookOpen,
  Pencil,
  ExternalLink,
  Loader2,
  FileText,
  Film,
  Images,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  createZineSignedUploadAction,
  saveZineIssueAction,
  deleteZineIssueAction,
  type ZineIssue,
} from "@/lib/actions/zine";
import { Alert, Card } from "@/components/backstage/ui";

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
    throw new Error(`Upload failed (${detail})`);
  }
}

async function uploadZineFileDirect(params: {
  issueId: string;
  file: File;
  role: "cover" | "asset" | "page";
  pageIndex?: number;
}): Promise<string> {
  const signed = await createZineSignedUploadAction({
    issueId: params.issueId,
    filename: params.file.name,
    contentType: params.file.type,
    role: params.role,
    pageIndex: params.pageIndex,
  });

  if (signed.error || !signed.signedUrl || !signed.publicUrl) {
    throw new Error(signed.error || "Could not prepare storage upload.");
  }

  await putFileToSignedUrl(signed.signedUrl, params.file);
  return signed.publicUrl;
}

function fmtSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ZineManager({
  issues,
  role: _role,
}: {
  issues: ZineIssue[];
  role: string;
}) {
  void _role;
  const router = useRouter();

  const [banner, setBanner] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [modalMode, setModalMode] = useState<"closed" | "create" | "edit">("closed");
  const [editingIssue, setEditingIssue] = useState<ZineIssue | null>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [issueNumber, setIssueNumber] = useState<number>(1);
  const [season, setSeason] = useState("2026 / 2027");
  const [kind, setKind] = useState<"carousel" | "pdf" | "video">("carousel");
  const [description, setDescription] = useState("");

  // Existing URLs (edit mode)
  const [existingCoverUrl, setExistingCoverUrl] = useState("");
  const [existingAssetUrl, setExistingAssetUrl] = useState<string | undefined>(undefined);
  const [removeExistingAsset, setRemoveExistingAsset] = useState(false);
  const [existingPages, setExistingPages] = useState<string[]>([]);

  // New file selections
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [assetFile, setAssetFile] = useState<File | null>(null);
  const [newPageFiles, setNewPageFiles] = useState<File[]>([]);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  function openCreateModal() {
    const nextNum =
      issues.length > 0
        ? Math.max(...issues.map((i) => i.issueNumber || 0)) + 1
        : 1;
    setEditingIssue(null);
    setTitle("");
    setIssueNumber(nextNum);
    setSeason("2026 / 2027");
    setKind("carousel");
    setDescription("");
    setExistingCoverUrl("");
    setExistingAssetUrl(undefined);
    setRemoveExistingAsset(false);
    setExistingPages([]);
    setCoverFile(null);
    setAssetFile(null);
    setNewPageFiles([]);
    setModalError(null);
    setProgressText(null);
    setModalMode("create");
  }

  function openEditModal(issue: ZineIssue) {
    setEditingIssue(issue);
    setTitle(issue.title);
    setIssueNumber(issue.issueNumber || 1);
    setSeason(issue.season || "2026 / 2027");
    setKind(issue.kind || "carousel");
    setDescription(issue.description || "");
    setExistingCoverUrl(issue.coverUrl || "");
    setExistingAssetUrl(issue.assetUrl);
    setRemoveExistingAsset(false);
    setExistingPages(Array.isArray(issue.pages) ? [...issue.pages] : []);
    setCoverFile(null);
    setAssetFile(null);
    setNewPageFiles([]);
    setModalError(null);
    setProgressText(null);
    setModalMode("edit");
  }

  function closeModal() {
    if (submitting) return;
    setModalMode("closed");
    setEditingIssue(null);
    setModalError(null);
    setProgressText(null);
  }

  function moveExistingPage(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= existingPages.length) return;
    const copy = [...existingPages];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setExistingPages(copy);
  }

  function removeExistingPage(index: number) {
    setExistingPages((prev) => prev.filter((_, idx) => idx !== index));
  }

  function removePendingPageFile(index: number) {
    setNewPageFiles((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setModalError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setModalError("Please enter a zine title.");
      return;
    }

    if (modalMode === "create" && !coverFile) {
      setModalError("A cover image is required (JPEG, PNG, WEBP, or AVIF).");
      return;
    }

    if (modalMode === "edit" && !coverFile && !existingCoverUrl) {
      setModalError("A cover image is required.");
      return;
    }

    setSubmitting(true);
    const targetIssueId = editingIssue?.id || crypto.randomUUID();

    try {
      // 1. Upload cover if a new file was selected
      let finalCoverUrl = existingCoverUrl;
      const oldCoverUrl = existingCoverUrl;
      if (coverFile) {
        setProgressText(`Uploading cover (${fmtSize(coverFile.size)})…`);
        finalCoverUrl = await uploadZineFileDirect({
          issueId: targetIssueId,
          file: coverFile,
          role: "cover",
        });
      }

      // 2. Upload primary PDF/video asset if selected
      let finalAssetUrl = removeExistingAsset ? undefined : existingAssetUrl;
      if (assetFile) {
        setProgressText(`Uploading primary asset (${fmtSize(assetFile.size)})…`);
        finalAssetUrl = await uploadZineFileDirect({
          issueId: targetIssueId,
          file: assetFile,
          role: "asset",
        });
      }

      // 3. Build final spread pages list
      let finalPages = [...existingPages];
      // If editing and pages only contained the old cover as placeholder, swap to new cover
      if (
        coverFile &&
        oldCoverUrl &&
        finalPages.length === 1 &&
        finalPages[0] === oldCoverUrl
      ) {
        finalPages = [finalCoverUrl];
      }

      if (newPageFiles.length > 0) {
        for (let i = 0; i < newPageFiles.length; i++) {
          const pageFile = newPageFiles[i];
          setProgressText(
            `Uploading spread ${i + 1} of ${newPageFiles.length} (${fmtSize(pageFile.size)})…`
          );
          const pageUrl = await uploadZineFileDirect({
            issueId: targetIssueId,
            file: pageFile,
            role: "page",
            pageIndex: finalPages.length + i,
          });
          finalPages.push(pageUrl);
        }
      }

      if (finalPages.length === 0 && finalCoverUrl) {
        finalPages = [finalCoverUrl];
      }

      // 4. Persist metadata to organizations.config_overrides.zines
      setProgressText("Saving edition…");
      const result = await saveZineIssueAction({
        id: targetIssueId,
        title: trimmedTitle,
        issueNumber: Number.isFinite(issueNumber) && issueNumber > 0 ? issueNumber : 1,
        season: season.trim() || "2026 / 2027",
        description: description.trim(),
        kind,
        coverUrl: finalCoverUrl,
        assetUrl: finalAssetUrl,
        pages: finalPages,
      });

      if (result.error) {
        setModalError(result.error);
        return;
      }

      setBanner({
        tone: "success",
        text:
          result.message ||
          (modalMode === "edit"
            ? `Updated "${trimmedTitle}"!`
            : `Published "${trimmedTitle}"!`),
      });
      setModalMode("closed");
      setEditingIssue(null);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed. Please try again.";
      setModalError(msg);
    } finally {
      setSubmitting(false);
      setProgressText(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Cultural Zine Publications</h1>
          <p className="text-sm text-neutral-400">
            Publish and update digital magazine issues, multi-page spreads, PDFs, and video editions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-md bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow transition hover:bg-purple-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Publish New Issue
        </button>
      </div>

      {banner ? <Alert tone={banner.tone}>{banner.text}</Alert> : null}

      {/* Issues List */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">
          Published Editions ({issues.length})
        </h2>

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
                    <span className="absolute right-2 top-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[10px] text-[#d8b4fe] font-bold border border-purple-500/40">
                      Issue #{iss.issueNumber}
                    </span>
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 font-mono text-[10px] uppercase text-neutral-200 border border-white/15">
                      {iss.kind === "pdf" ? (
                        <FileText className="h-3 w-3 text-[#a855f7]" />
                      ) : iss.kind === "video" ? (
                        <Film className="h-3 w-3 text-[#a855f7]" />
                      ) : (
                        <Images className="h-3 w-3 text-[#a855f7]" />
                      )}
                      {iss.kind}
                    </span>
                  </div>

                  <div>
                    <span className="font-mono text-[11px] text-[#a855f7]">{iss.season}</span>
                    <h3 className="font-semibold text-white text-base mt-0.5">{iss.title}</h3>
                    <p className="text-xs text-neutral-400 line-clamp-2 mt-1">
                      {iss.description || "No synopsis provided."}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-900 flex items-center justify-between gap-2">
                  <span className="text-xs text-neutral-500 font-mono">
                    {iss.pages?.length ?? 1} {(iss.pages?.length ?? 1) === 1 ? "spread" : "spreads"}
                    {iss.assetUrl ? " · PDF/Media" : ""}
                  </span>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(iss)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#d8b4fe] hover:text-white transition"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <form
                      action={async (fd) => {
                        await deleteZineIssueAction(fd);
                        setBanner({ tone: "success", text: `Deleted "${iss.title}".` });
                        router.refresh();
                      }}
                    >
                      <input type="hidden" name="id" value={iss.id} />
                      <button
                        type="submit"
                        className="text-xs text-red-500 hover:text-red-400 flex items-center gap-1"
                        onClick={(e) => {
                          if (!confirm(`Delete "${iss.title}"? This removes it from /zine.`)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Issue Modal */}
      {modalMode !== "closed" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {modalMode === "edit" ? "Edit Zine Issue" : "Publish New Zine Issue"}
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Files upload directly to Supabase Storage — large PDFs, videos, and hi-res spreads supported.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-full border border-neutral-800 p-1.5 text-neutral-400 hover:text-white disabled:opacity-40"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError ? <Alert tone="error">{modalError}</Alert> : null}

            {progressText ? (
              <div className="flex items-center gap-2.5 rounded-md border border-purple-500/40 bg-purple-950/40 px-3.5 py-2.5 text-xs text-[#d8b4fe]">
                <Loader2 className="h-4 w-4 animate-spin text-[#a855f7] shrink-0" />
                <span className="font-mono">{progressText}</span>
              </div>
            ) : null}

            <form onSubmit={handleSave} className="space-y-5">
              <label className="block space-y-1.5">
                <span className="text-sm text-neutral-300">
                  Issue Title <span className="text-[#a855f7]">*</span>
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={submitting}
                  placeholder="e.g. Issue 02: Neon Nightscapes"
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">Issue Number</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={issueNumber}
                    onChange={(e) => setIssueNumber(parseInt(e.target.value, 10) || 1)}
                    disabled={submitting}
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">Season / Year</span>
                  <input
                    type="text"
                    required
                    value={season}
                    onChange={(e) => setSeason(e.target.value)}
                    disabled={submitting}
                    placeholder="2026 / 2027"
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                  Format Type
                </label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as "carousel" | "pdf" | "video")}
                  disabled={submitting}
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                >
                  <option value="pdf">Digital Flipbook PDF (Auto-turns every PDF page)</option>
                  <option value="carousel">Digital Flipbook from Image Spreads</option>
                  <option value="video">Motion Video Edition (MOV/MP4)</option>
                </select>
              </div>

              {/* Cover Image */}
              <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Cover Image{" "}
                  {modalMode === "create" ? (
                    <span className="text-[#a855f7]">*</span>
                  ) : (
                    <span className="text-neutral-500 normal-case font-normal">(optional replacement)</span>
                  )}
                </label>

                {modalMode === "edit" && existingCoverUrl && !coverFile ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={existingCoverUrl}
                      alt="Current cover"
                      className="h-16 w-24 rounded border border-neutral-700 object-cover"
                    />
                    <div className="text-xs text-neutral-400">
                      <p className="text-neutral-200 font-medium">Current cover active</p>
                      <p className="text-[11px] text-neutral-500">Choose a new file below to replace it.</p>
                    </div>
                  </div>
                ) : null}

                <input
                  type="file"
                  required={modalMode === "create"}
                  disabled={submitting}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-purple-500"
                />
                {coverFile ? (
                  <p className="text-[11px] text-[#d8b4fe] font-mono">
                    Selected: {coverFile.name} ({fmtSize(coverFile.size)})
                  </p>
                ) : null}
              </div>

              {/* Primary Asset (PDF / Video) */}
              <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Primary Asset: PDF / Video{" "}
                  <span className="text-neutral-500 normal-case font-normal">(optional)</span>
                </label>

                {modalMode === "edit" && existingAssetUrl && !assetFile ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs">
                    {removeExistingAsset ? (
                      <span className="text-red-400">Current asset marked for removal on save.</span>
                    ) : (
                      <a
                        href={existingAssetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#d8b4fe] hover:text-white underline underline-offset-4 truncate max-w-[320px]"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        View current PDF / Video asset
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setRemoveExistingAsset((prev) => !prev)}
                      className="text-[11px] font-medium text-neutral-400 hover:text-white"
                    >
                      {removeExistingAsset ? "Undo Remove" : "Remove Asset"}
                    </button>
                  </div>
                ) : null}

                <input
                  type="file"
                  disabled={submitting}
                  accept="application/pdf,video/mp4,video/quicktime"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setAssetFile(f);
                    if (f) setRemoveExistingAsset(false);
                  }}
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-neutral-200 hover:file:bg-neutral-700"
                />
                {assetFile ? (
                  <div className="flex items-center justify-between text-[11px] text-[#d8b4fe] font-mono">
                    <span>
                      New asset: {assetFile.name} ({fmtSize(assetFile.size)})
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setAssetFile(null)}
                      className="text-neutral-400 hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                ) : (
                  <span className="block text-[11px] text-neutral-500">
                    Upload a full-resolution PDF — every page automatically turns in the 3D digital flipbook — or upload an MP4/MOV motion edition.
                  </span>
                )}
              </div>

              {/* Spread Pages */}
              <div className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Carousel Spread Pages{" "}
                  <span className="text-neutral-500 normal-case font-normal">(optional multi-upload)</span>
                </label>

                {existingPages.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-neutral-400">
                      Current spreads ({existingPages.length}) — reorder or remove individual pages:
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {existingPages.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative overflow-hidden rounded border border-neutral-700 bg-neutral-950"
                        >
                          <img
                            src={url}
                            alt={`Spread ${idx + 1}`}
                            className="aspect-[4/3] w-full object-cover"
                          />
                          <span className="absolute left-1 top-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-neutral-200">
                            #{idx + 1}
                          </span>
                          <div className="absolute right-1 top-1 flex items-center gap-0.5">
                            {idx > 0 ? (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => moveExistingPage(idx, -1)}
                                className="rounded bg-black/80 p-1 text-neutral-300 hover:text-white"
                                title="Move earlier"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                            ) : null}
                            {idx < existingPages.length - 1 ? (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => moveExistingPage(idx, 1)}
                                className="rounded bg-black/80 p-1 text-neutral-300 hover:text-white"
                                title="Move later"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            ) : null}
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => removeExistingPage(idx)}
                              className="rounded bg-red-950/90 p-1 text-red-300 hover:bg-red-800 hover:text-white"
                              title="Remove spread"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <input
                  type="file"
                  multiple
                  disabled={submitting}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) {
                      setNewPageFiles((prev) => [...prev, ...files]);
                    }
                    e.target.value = "";
                  }}
                  className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-neutral-200 hover:file:bg-neutral-700"
                />

                {newPageFiles.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono text-[#d8b4fe]">
                      Queued to append ({newPageFiles.length} {newPageFiles.length === 1 ? "page" : "pages"}):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {newPageFiles.map((file, idx) => (
                        <span
                          key={`${file.name}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-950/40 px-2.5 py-0.5 text-[11px] text-[#d8b4fe]"
                        >
                          <span className="truncate max-w-[160px]">{file.name}</span>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => removePendingPageFile(idx)}
                            className="text-neutral-400 hover:text-white"
                            aria-label={`Remove ${file.name}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <span className="block text-[11px] text-neutral-500">
                    Select one or more page images for the carousel flip reader. You can add batches sequentially.
                  </span>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                  Issue Description &amp; Synopsis
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={submitting}
                  placeholder="What stories, artists, and events are featured in this edition?"
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2.5 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                />
              </div>

              <div className="pt-3 border-t border-neutral-800 flex items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {progressText ? "Uploading…" : "Saving…"}
                    </>
                  ) : modalMode === "edit" ? (
                    "Save Changes"
                  ) : (
                    "Publish Edition"
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="text-xs text-neutral-400 hover:text-white disabled:opacity-40"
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
