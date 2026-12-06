"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  createTeamPhotoSignedUploadAction,
  deleteFaqItemAction,
  deleteTeamMemberAction,
  reorderFaqItemsAction,
  reorderTeamMembersAction,
  saveAboutContentAction,
  saveFaqItemAction,
  saveTeamMemberAction,
  type AboutCmsContent,
  type FaqCmsItem,
  type TeamMemberItem,
} from "@/lib/actions/about-cms";
import EditorialImproveButton from "@/components/backstage/EditorialImproveButton";
import { Alert, Card } from "@/components/backstage/ui";

type TabId = "about" | "team" | "faq";

const CATEGORY_SUGGESTIONS = ["General", "Events", "Awards", "Performing", "Vendors & Sponsors"];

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

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function fmtSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AboutCmsManager({
  initialAbout,
  initialTeam,
  initialFaqs,
}: {
  initialAbout: AboutCmsContent;
  initialTeam: TeamMemberItem[];
  initialFaqs: FaqCmsItem[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("about");
  const [banner, setBanner] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  // ── Tab 1: About Page State ────────────────────────────────────────────────
  const [eyebrow, setEyebrow] = useState(initialAbout.eyebrow);
  const [title, setTitle] = useState(initialAbout.title);
  const [lead, setLead] = useState(initialAbout.lead);
  const [story, setStory] = useState(initialAbout.story);
  const [mission, setMission] = useState(initialAbout.mission);
  const [showFaq, setShowFaq] = useState(initialAbout.showFaq);
  const [savingAbout, setSavingAbout] = useState(false);

  async function handleSaveAbout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBanner(null);
    setSavingAbout(true);
    try {
      const fd = new FormData();
      fd.set("eyebrow", eyebrow);
      fd.set("title", title);
      fd.set("lead", lead);
      fd.set("story", story);
      fd.set("mission", mission);
      if (showFaq) fd.set("show_faq", "on");

      const res = await saveAboutContentAction({}, fd);
      if (res.error) {
        setBanner({ tone: "error", text: res.error });
      } else {
        setBanner({ tone: "success", text: res.message || "About page updated." });
        router.refresh();
      }
    } catch (err: unknown) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not save About content.",
      });
    } finally {
      setSavingAbout(false);
    }
  }

  // ── Tab 2: Team Members State ──────────────────────────────────────────────
  const [teamModalMode, setTeamModalMode] = useState<"closed" | "create" | "edit">("closed");
  const [editingMember, setEditingMember] = useState<TeamMemberItem | null>(null);
  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState("");
  const [memberBio, setMemberBio] = useState("");
  const [memberInstagram, setMemberInstagram] = useState("");
  const [memberLinkedin, setMemberLinkedin] = useState("");
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | undefined>(undefined);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [memberProgress, setMemberProgress] = useState<string | null>(null);
  const [memberModalError, setMemberModalError] = useState<string | null>(null);
  const [reorderingTeam, setReorderingTeam] = useState(false);

  function selectPhotoFile(file: File | null) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPhotoFile(file);
    if (file) {
      const nextUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextUrl;
      setPhotoPreviewUrl(nextUrl);
      setRemoveExistingPhoto(false);
    } else {
      setPhotoPreviewUrl(null);
    }
  }

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function openCreateMemberModal() {
    setEditingMember(null);
    setMemberName("");
    setMemberRole("");
    setMemberBio("");
    setMemberInstagram("");
    setMemberLinkedin("");
    setExistingPhotoUrl(undefined);
    setRemoveExistingPhoto(false);
    selectPhotoFile(null);
    setMemberModalError(null);
    setMemberProgress(null);
    setTeamModalMode("create");
  }

  function openEditMemberModal(member: TeamMemberItem) {
    setEditingMember(member);
    setMemberName(member.name);
    setMemberRole(member.role);
    setMemberBio(member.bio);
    setMemberInstagram(member.instagram ?? "");
    setMemberLinkedin(member.linkedin ?? "");
    setExistingPhotoUrl(member.photoUrl);
    setRemoveExistingPhoto(false);
    selectPhotoFile(null);
    setMemberModalError(null);
    setMemberProgress(null);
    setTeamModalMode("edit");
  }

  function closeMemberModal() {
    if (savingMember) return;
    setTeamModalMode("closed");
    setEditingMember(null);
    selectPhotoFile(null);
    setMemberModalError(null);
    setMemberProgress(null);
  }

  async function handleSaveMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMemberModalError(null);

    if (!memberName.trim()) {
      setMemberModalError("Please enter the team member's name.");
      return;
    }
    if (!memberRole.trim()) {
      setMemberModalError("Please enter a role or title.");
      return;
    }

    setSavingMember(true);
    const targetMemberId = editingMember?.id || crypto.randomUUID();

    try {
      let finalPhotoUrl = removeExistingPhoto ? undefined : existingPhotoUrl;

      if (photoFile) {
        setMemberProgress(`Uploading portrait (${fmtSize(photoFile.size)})…`);
        const signed = await createTeamPhotoSignedUploadAction({
          memberId: targetMemberId,
          filename: photoFile.name,
          contentType: photoFile.type,
        });

        if (signed.error || !signed.signedUrl || !signed.publicUrl) {
          throw new Error(signed.error || "Could not prepare portrait upload.");
        }

        await putFileToSignedUrl(signed.signedUrl, photoFile);
        finalPhotoUrl = signed.publicUrl;
      }

      setMemberProgress("Saving team member…");
      const res = await saveTeamMemberAction({
        id: targetMemberId,
        name: memberName.trim(),
        role: memberRole.trim(),
        bio: memberBio.trim(),
        photoUrl: finalPhotoUrl,
        instagram: memberInstagram.trim() || undefined,
        linkedin: memberLinkedin.trim() || undefined,
      });

      if (res.error) {
        setMemberModalError(res.error);
        return;
      }

      setBanner({
        tone: "success",
        text: res.message || `Saved ${memberName.trim()}.`,
      });
      setTeamModalMode("closed");
      setEditingMember(null);
      selectPhotoFile(null);
      router.refresh();
    } catch (err: unknown) {
      setMemberModalError(
        err instanceof Error ? err.message : "Could not save team member.",
      );
    } finally {
      setSavingMember(false);
      setMemberProgress(null);
    }
  }

  async function handleMoveTeamMember(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= initialTeam.length) return;
    setReorderingTeam(true);
    setBanner(null);
    try {
      const ids = initialTeam.map((m) => m.id);
      const [moved] = ids.splice(index, 1);
      ids.splice(nextIdx, 0, moved);
      const res = await reorderTeamMembersAction(ids);
      if (res.error) {
        setBanner({ tone: "error", text: res.error });
      } else {
        setBanner({ tone: "success", text: res.message || "Team order updated." });
        router.refresh();
      }
    } finally {
      setReorderingTeam(false);
    }
  }

  // ── Tab 3: FAQ State ───────────────────────────────────────────────────────
  const [newFaqQuestion, setNewFaqQuestion] = useState("");
  const [newFaqAnswer, setNewFaqAnswer] = useState("");
  const [newFaqCategory, setNewFaqCategory] = useState("");
  const [savingNewFaq, setSavingNewFaq] = useState(false);

  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQuestion, setEditFaqQuestion] = useState("");
  const [editFaqAnswer, setEditFaqAnswer] = useState("");
  const [editFaqCategory, setEditFaqCategory] = useState("");
  const [savingEditFaq, setSavingEditFaq] = useState(false);
  const [reorderingFaq, setReorderingFaq] = useState(false);

  function startEditFaq(item: FaqCmsItem) {
    setEditingFaqId(item.id);
    setEditFaqQuestion(item.question);
    setEditFaqAnswer(item.answer);
    setEditFaqCategory(item.category ?? "");
  }

  function cancelEditFaq() {
    setEditingFaqId(null);
    setEditFaqQuestion("");
    setEditFaqAnswer("");
    setEditFaqCategory("");
  }

  async function handleCreateFaq(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBanner(null);
    setSavingNewFaq(true);
    try {
      const fd = new FormData();
      fd.set("question", newFaqQuestion);
      fd.set("answer", newFaqAnswer);
      fd.set("category", newFaqCategory);
      const res = await saveFaqItemAction({}, fd);
      if (res.error) {
        setBanner({ tone: "error", text: res.error });
      } else {
        setBanner({ tone: "success", text: res.message || "FAQ item added." });
        setNewFaqQuestion("");
        setNewFaqAnswer("");
        setNewFaqCategory("");
        router.refresh();
      }
    } finally {
      setSavingNewFaq(false);
    }
  }

  async function handleUpdateFaq(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingFaqId) return;
    setBanner(null);
    setSavingEditFaq(true);
    try {
      const fd = new FormData();
      fd.set("id", editingFaqId);
      fd.set("question", editFaqQuestion);
      fd.set("answer", editFaqAnswer);
      fd.set("category", editFaqCategory);
      const res = await saveFaqItemAction({}, fd);
      if (res.error) {
        setBanner({ tone: "error", text: res.error });
      } else {
        setBanner({ tone: "success", text: res.message || "FAQ item updated." });
        cancelEditFaq();
        router.refresh();
      }
    } finally {
      setSavingEditFaq(false);
    }
  }

  async function handleMoveFaq(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= initialFaqs.length) return;
    setReorderingFaq(true);
    setBanner(null);
    try {
      const ids = initialFaqs.map((item) => item.id);
      const [moved] = ids.splice(index, 1);
      ids.splice(nextIdx, 0, moved);
      const res = await reorderFaqItemsAction(ids);
      if (res.error) {
        setBanner({ tone: "error", text: res.error });
      } else {
        setBanner({ tone: "success", text: res.message || "FAQ order updated." });
        router.refresh();
      }
    } finally {
      setReorderingFaq(false);
    }
  }

  const activePreviewPhoto = photoPreviewUrl ?? (removeExistingPhoto ? null : existingPhotoUrl ?? null);

  return (
    <div className="space-y-6">
      {/* Header + View Live Links */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">About, Team &amp; FAQ</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Edit the public About page copy, manage team portraits &amp; bios, and update the live FAQ accordion.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/about"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-950 px-3 py-1.5 font-mono text-xs text-[#d8b4fe] transition hover:border-[#a855f7]/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            /about
          </a>
          <a
            href="/about/team"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-950 px-3 py-1.5 font-mono text-xs text-[#d8b4fe] transition hover:border-[#a855f7]/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            /about/team
          </a>
          <a
            href="/faq"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-950 px-3 py-1.5 font-mono text-xs text-[#d8b4fe] transition hover:border-[#a855f7]/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            /faq
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-800 pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab("about");
            setBanner(null);
          }}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "about"
              ? "bg-[#9333ea] text-white shadow-[0_0_20px_rgba(168,85,247,0.35)]"
              : "border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:text-white"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          About Page
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("team");
            setBanner(null);
          }}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "team"
              ? "bg-[#9333ea] text-white shadow-[0_0_20px_rgba(168,85,247,0.35)]"
              : "border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:text-white"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Team Members
          <span className="rounded-full bg-black/40 px-1.5 py-0.5 font-mono text-[10px]">
            {initialTeam.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("faq");
            setBanner(null);
          }}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "faq"
              ? "bg-[#9333ea] text-white shadow-[0_0_20px_rgba(168,85,247,0.35)]"
              : "border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:text-white"
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          FAQ
          <span className="rounded-full bg-black/40 px-1.5 py-0.5 font-mono text-[10px]">
            {initialFaqs.length}
          </span>
        </button>
      </div>

      {banner ? <Alert tone={banner.tone}>{banner.text}</Alert> : null}

      {/* ────────────────── TAB 1: ABOUT PAGE ────────────────── */}
      {activeTab === "about" && (
        <Card title="About Page Copy">
          <form onSubmit={handleSaveAbout} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm text-neutral-300">Eyebrow Label</span>
                <input
                  type="text"
                  name="eyebrow"
                  value={eyebrow}
                  onChange={(e) => setEyebrow(e.target.value)}
                  disabled={savingAbout}
                  placeholder="The Creative Pulse"
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm text-neutral-300">
                  Headline <span className="text-[#a855f7]">*</span>
                </span>
                <input
                  type="text"
                  name="title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={savingAbout}
                  placeholder="About Denver Spotlight"
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="about-lead" className="text-sm text-neutral-300">
                  Lead Paragraph <span className="text-[#a855f7]">*</span>
                </label>
                <EditorialImproveButton
                  getText={() => lead}
                  onApply={(improved) => setLead(improved)}
                  context="Denver Spotlight About page hero lead paragraph"
                />
              </div>
              <textarea
                id="about-lead"
                name="lead"
                required
                rows={4}
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                disabled={savingAbout}
                placeholder="Introduce who Denver Spotlight is and what you celebrate..."
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-3 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="about-story" className="text-sm text-neutral-300">
                  Story &amp; Background <span className="text-xs text-neutral-500">(optional)</span>
                </label>
                <EditorialImproveButton
                  getText={() => story}
                  onApply={(improved) => setStory(improved)}
                  context="Denver Spotlight About page origin story and background"
                />
              </div>
              <textarea
                id="about-story"
                name="story"
                rows={5}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                disabled={savingAbout}
                placeholder="Share how Denver Spotlight started, the community behind it, and how the movement has evolved..."
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-3 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="about-mission" className="text-sm text-neutral-300">
                  Mission Statement <span className="text-xs text-neutral-500">(optional)</span>
                </label>
                <EditorialImproveButton
                  getText={() => mission}
                  onApply={(improved) => setMission(improved)}
                  context="Denver Spotlight About page mission statement"
                />
              </div>
              <textarea
                id="about-mission"
                name="mission"
                rows={4}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
                disabled={savingAbout}
                placeholder="Our mission is to amplify local artists, cultural innovators, and independent businesses..."
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-3 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            </div>

            <label className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                name="show_faq"
                checked={showFaq}
                onChange={(e) => setShowFaq(e.target.checked)}
                disabled={savingAbout}
                className="h-4 w-4 rounded border-neutral-600 bg-neutral-950 accent-[#a855f7]"
              />
              <div>
                <span className="block text-sm font-medium text-white">
                  Show FAQ section on About page
                </span>
                <span className="block text-xs text-neutral-400">
                  Displays your live FAQ accordion directly on /about (the standalone /faq page always stays live).
                </span>
              </div>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-800 pt-4">
              <button
                type="submit"
                disabled={savingAbout}
                className="inline-flex items-center gap-2 rounded-md bg-[#9333ea] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#a855f7] disabled:opacity-50"
              >
                {savingAbout ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Save About Page
                  </>
                )}
              </button>

              {initialAbout.updatedAt ? (
                <span className="font-mono text-xs text-neutral-500">
                  Last saved {new Date(initialAbout.updatedAt).toLocaleString()}
                </span>
              ) : (
                <span className="font-mono text-xs text-neutral-500">
                  Showing default copy until first save
                </span>
              )}
            </div>
          </form>
        </Card>
      )}

      {/* ────────────────── TAB 2: TEAM MEMBERS ────────────────── */}
      {activeTab === "team" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
                Public Team Directory ({initialTeam.length})
              </h2>
              <p className="text-xs text-neutral-500">
                Appears on /about/team and previews the top 4 members on /about.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateMemberModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#9333ea] px-3.5 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#a855f7]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Team Member
            </button>
          </div>

          {initialTeam.length === 0 ? (
            <Card>
              <div className="py-12 text-center space-y-2 text-neutral-400">
                <Users className="mx-auto h-8 w-8 text-neutral-600" />
                <p className="font-medium text-white">No team members published yet.</p>
                <p className="mx-auto max-w-sm text-xs text-neutral-500">
                  Add founders, organizers, producers, or community leads to populate the Meet the Team page.
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {initialTeam.map((member, idx) => (
                <Card key={member.id} className="p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-purple-500/30 bg-gradient-to-br from-[#9333ea]/30 via-black to-[#D50AE7]/20 flex items-center justify-center">
                        {member.photoUrl ? (
                          <img
                            src={member.photoUrl}
                            alt={member.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-mono text-sm font-semibold text-[#d8b4fe]">
                            {initialsOf(member.name)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-neutral-500">
                            #{idx + 1}
                          </span>
                          <h3 className="font-semibold text-white">{member.name}</h3>
                          <span className="rounded-full border border-purple-500/30 bg-purple-950/50 px-2.5 py-0.5 font-mono text-[11px] text-[#d8b4fe]">
                            {member.role}
                          </span>
                        </div>
                        {member.bio ? (
                          <p className="text-xs text-neutral-400 line-clamp-2 max-w-2xl">
                            {member.bio}
                          </p>
                        ) : (
                          <p className="text-xs italic text-neutral-600">No bio added.</p>
                        )}
                        {(member.instagram || member.linkedin) && (
                          <div className="flex flex-wrap gap-3 pt-0.5 font-mono text-[11px] text-neutral-500">
                            {member.instagram && <span>IG: {member.instagram}</span>}
                            {member.linkedin && <span>LinkedIn linked</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0 || reorderingTeam}
                        onClick={() => handleMoveTeamMember(idx, -1)}
                        className="rounded border border-neutral-800 bg-neutral-900 p-1.5 text-neutral-300 transition hover:border-neutral-600 hover:text-white disabled:opacity-30"
                        title="Move up"
                        aria-label={`Move ${member.name} up`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === initialTeam.length - 1 || reorderingTeam}
                        onClick={() => handleMoveTeamMember(idx, 1)}
                        className="rounded border border-neutral-800 bg-neutral-900 p-1.5 text-neutral-300 transition hover:border-neutral-600 hover:text-white disabled:opacity-30"
                        title="Move down"
                        aria-label={`Move ${member.name} down`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditMemberModal(member)}
                        className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-[#d8b4fe] transition hover:border-[#a855f7]/50 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <form
                        action={async (fd) => {
                          await deleteTeamMemberAction(fd);
                          setBanner({ tone: "success", text: `Removed ${member.name} from the team.` });
                          router.refresh();
                        }}
                      >
                        <input type="hidden" name="id" value={member.id} />
                        <button
                          type="submit"
                          onClick={(e) => {
                            if (!confirm(`Delete ${member.name} from the public team directory?`)) {
                              e.preventDefault();
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded border border-red-950 bg-red-950/30 px-2.5 py-1.5 text-xs font-medium text-red-400 transition hover:border-red-800 hover:text-red-300"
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
      )}

      {/* ────────────────── TAB 3: FAQ ────────────────── */}
      {activeTab === "faq" && (
        <div className="space-y-6">
          <datalist id="faq-category-suggestions">
            {CATEGORY_SUGGESTIONS.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>

          {/* Add New FAQ Card */}
          <Card title="Add New FAQ Item">
            <form onSubmit={handleCreateFaq} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm text-neutral-300">
                    Question <span className="text-[#a855f7]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={newFaqQuestion}
                    onChange={(e) => setNewFaqQuestion(e.target.value)}
                    disabled={savingNewFaq}
                    placeholder="e.g. How do I nominate someone for the Denver Spotlight Awards?"
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">
                    Category <span className="text-xs text-neutral-500">(optional)</span>
                  </span>
                  <input
                    type="text"
                    list="faq-category-suggestions"
                    value={newFaqCategory}
                    onChange={(e) => setNewFaqCategory(e.target.value)}
                    disabled={savingNewFaq}
                    placeholder="Awards, Events, General..."
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="new-faq-answer" className="text-sm text-neutral-300">
                    Answer <span className="text-[#a855f7]">*</span>
                  </label>
                  <EditorialImproveButton
                    getText={() => newFaqAnswer}
                    onApply={(improved) => setNewFaqAnswer(improved)}
                    context="Denver Spotlight FAQ answer"
                  />
                </div>
                <textarea
                  id="new-faq-answer"
                  required
                  rows={3}
                  value={newFaqAnswer}
                  onChange={(e) => setNewFaqAnswer(e.target.value)}
                  disabled={savingNewFaq}
                  placeholder="Write a clear, concise answer for visitors..."
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-3 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                />
              </div>

              <button
                type="submit"
                disabled={savingNewFaq}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#9333ea] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#a855f7] disabled:opacity-50"
              >
                {savingNewFaq ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {savingNewFaq ? "Adding…" : "Add FAQ Item"}
              </button>
            </form>
          </Card>

          {/* Existing FAQ Items */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">
              Published FAQ Items ({initialFaqs.length})
            </h2>

            {initialFaqs.length === 0 ? (
              <Card>
                <div className="py-10 text-center text-neutral-400 space-y-1.5">
                  <HelpCircle className="mx-auto h-7 w-7 text-neutral-600" />
                  <p className="text-sm font-medium text-white">No FAQ items yet.</p>
                  <p className="text-xs text-neutral-500">Add your first question above.</p>
                </div>
              </Card>
            ) : (
              initialFaqs.map((item, idx) => {
                const isEditing = editingFaqId === item.id;
                return (
                  <Card key={item.id} className="p-4">
                    {isEditing ? (
                      <form onSubmit={handleUpdateFaq} className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <label className="block space-y-1 sm:col-span-2">
                            <span className="text-xs font-medium text-neutral-400">Question</span>
                            <input
                              type="text"
                              required
                              value={editFaqQuestion}
                              onChange={(e) => setEditFaqQuestion(e.target.value)}
                              disabled={savingEditFaq}
                              className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-xs font-medium text-neutral-400">Category</span>
                            <input
                              type="text"
                              list="faq-category-suggestions"
                              value={editFaqCategory}
                              onChange={(e) => setEditFaqCategory(e.target.value)}
                              disabled={savingEditFaq}
                              placeholder="Optional"
                              className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                            />
                          </label>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-neutral-400">Answer</span>
                            <EditorialImproveButton
                              getText={() => editFaqAnswer}
                              onApply={(improved) => setEditFaqAnswer(improved)}
                              context="Denver Spotlight FAQ answer"
                            />
                          </div>
                          <textarea
                            required
                            rows={3}
                            value={editFaqAnswer}
                            onChange={(e) => setEditFaqAnswer(e.target.value)}
                            disabled={savingEditFaq}
                            className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2.5 text-sm text-white outline-none focus:border-[#a855f7]"
                          />
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="submit"
                            disabled={savingEditFaq}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#9333ea] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#a855f7] disabled:opacity-50"
                          >
                            {savingEditFaq ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditFaq}
                            disabled={savingEditFaq}
                            className="text-xs text-neutral-400 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-neutral-500">
                              #{idx + 1}
                            </span>
                            {item.category && (
                              <span className="rounded-full border border-purple-500/30 bg-purple-950/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe]">
                                {item.category}
                              </span>
                            )}
                            <h3 className="font-medium text-white">{item.question}</h3>
                          </div>
                          <p className="text-xs leading-relaxed text-neutral-400 whitespace-pre-line">
                            {item.answer}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0 || reorderingFaq}
                            onClick={() => handleMoveFaq(idx, -1)}
                            className="rounded border border-neutral-800 bg-neutral-900 p-1.5 text-neutral-300 transition hover:border-neutral-600 hover:text-white disabled:opacity-30"
                            title="Move up"
                            aria-label="Move FAQ up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === initialFaqs.length - 1 || reorderingFaq}
                            onClick={() => handleMoveFaq(idx, 1)}
                            className="rounded border border-neutral-800 bg-neutral-900 p-1.5 text-neutral-300 transition hover:border-neutral-600 hover:text-white disabled:opacity-30"
                            title="Move down"
                            aria-label="Move FAQ down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditFaq(item)}
                            className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-[#d8b4fe] transition hover:border-[#a855f7]/50 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <form
                            action={async (fd) => {
                              await deleteFaqItemAction(fd);
                              setBanner({ tone: "success", text: "FAQ item deleted." });
                              router.refresh();
                            }}
                          >
                            <input type="hidden" name="id" value={item.id} />
                            <button
                              type="submit"
                              onClick={(e) => {
                                if (!confirm(`Delete FAQ "${item.question}"?`)) {
                                  e.preventDefault();
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded border border-red-950 bg-red-950/30 px-2.5 py-1.5 text-xs font-medium text-red-400 transition hover:border-red-800 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ────────────────── TEAM MEMBER MODAL ────────────────── */}
      {teamModalMode !== "closed" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {teamModalMode === "edit" ? "Edit Team Member" : "Add Team Member"}
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Portrait photos upload directly to Supabase Storage.
                </p>
              </div>
              <button
                type="button"
                onClick={closeMemberModal}
                disabled={savingMember}
                className="rounded-full border border-neutral-800 p-1.5 text-neutral-400 hover:text-white disabled:opacity-40"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {memberModalError ? <Alert tone="error">{memberModalError}</Alert> : null}

            {memberProgress ? (
              <div className="flex items-center gap-2.5 rounded-md border border-purple-500/40 bg-purple-950/40 px-3.5 py-2.5 text-xs text-[#d8b4fe]">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#a855f7]" />
                <span className="font-mono">{memberProgress}</span>
              </div>
            ) : null}

            <form onSubmit={handleSaveMember} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">
                    Full Name <span className="text-[#a855f7]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    disabled={savingMember}
                    placeholder="e.g. Jordan Rivera"
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">
                    Role / Title <span className="text-[#a855f7]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                    disabled={savingMember}
                    placeholder="e.g. Founder & Creative Director"
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                  />
                </label>
              </div>

              {/* Portrait Photo Upload + Preview */}
              <div className="space-y-2.5 rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    <Upload className="h-3.5 w-3.5 text-[#a855f7]" />
                    Portrait Photo <span className="font-normal normal-case text-neutral-500">(optional)</span>
                  </span>
                  {existingPhotoUrl && !photoFile && (
                    <button
                      type="button"
                      disabled={savingMember}
                      onClick={() => setRemoveExistingPhoto((prev) => !prev)}
                      className="text-[11px] text-neutral-400 hover:text-white"
                    >
                      {removeExistingPhoto ? "Undo Remove" : "Remove Photo"}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-purple-500/40 bg-gradient-to-br from-[#9333ea]/30 via-black to-[#D50AE7]/25 flex items-center justify-center">
                    {activePreviewPhoto ? (
                      <img
                        src={activePreviewPhoto}
                        alt="Portrait preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-sm font-semibold text-[#d8b4fe]">
                        {initialsOf(memberName || "DS")}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input
                      type="file"
                      disabled={savingMember}
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        selectPhotoFile(f);
                      }}
                      className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-[#9333ea] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-[#a855f7]"
                    />
                    {photoFile ? (
                      <div className="flex items-center justify-between font-mono text-[11px] text-[#d8b4fe]">
                        <span className="truncate">{photoFile.name} ({fmtSize(photoFile.size)})</span>
                        <button
                          type="button"
                          onClick={() => selectPhotoFile(null)}
                          className="text-neutral-400 hover:text-white"
                        >
                          Clear
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-neutral-500">
                        JPEG, PNG, WEBP, or AVIF. Without a photo, a purple monogram badge displays.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="member-bio" className="text-sm text-neutral-300">
                    Bio
                  </label>
                  <EditorialImproveButton
                    getText={() => memberBio}
                    onApply={(improved) => setMemberBio(improved)}
                    context={`Team member bio for ${memberName || "a Denver Spotlight team member"} (${memberRole || "team member"})`}
                  />
                </div>
                <textarea
                  id="member-bio"
                  rows={4}
                  value={memberBio}
                  onChange={(e) => setMemberBio(e.target.value)}
                  disabled={savingMember}
                  placeholder="A short bio highlighting their role and connection to Denver's creative community..."
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2.5 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">
                    Instagram <span className="text-xs text-neutral-500">(handle or URL)</span>
                  </span>
                  <input
                    type="text"
                    value={memberInstagram}
                    onChange={(e) => setMemberInstagram(e.target.value)}
                    disabled={savingMember}
                    placeholder="@dnvrspotlight"
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm text-neutral-300">
                    LinkedIn <span className="text-xs text-neutral-500">(URL)</span>
                  </span>
                  <input
                    type="text"
                    value={memberLinkedin}
                    onChange={(e) => setMemberLinkedin(e.target.value)}
                    disabled={savingMember}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-neutral-800 pt-4">
                <button
                  type="submit"
                  disabled={savingMember}
                  className="inline-flex items-center gap-2 rounded-md bg-[#9333ea] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#a855f7] disabled:opacity-50"
                >
                  {savingMember ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : teamModalMode === "edit" ? (
                    "Save Changes"
                  ) : (
                    "Add Member"
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeMemberModal}
                  disabled={savingMember}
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
