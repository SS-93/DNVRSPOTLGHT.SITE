"use client";

import { useActionState, useMemo, useState } from "react";
import {
  Plus,
  X,
  Award,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Globe,
  Compass,
  LayoutGrid,
  FolderPlus,
  Pencil,
  Copy,
  Check,
  Sparkles,
  Layers,
} from "lucide-react";
import {
  inviteHofArtistAction,
  approveHofInducteeAction,
  deleteHofInducteeAction,
  saveHofCollectionAction,
  deleteHofCollectionAction,
  createHofInducteeDirectAction,
  assignHofInducteeCollectionAction,
  type HallOfFameCollection,
  type HallOfFameInductee,
  type HallOfFameViewTheme,
  type HofActionState,
} from "@/lib/actions/hall-of-fame";
import { getMysteryPortraitUrl } from "@/lib/hall-of-fame-placeholders";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";
import EditorialImproveButton from "@/components/backstage/EditorialImproveButton";

const THEME_OPTIONS: {
  id: HallOfFameViewTheme;
  label: string;
  description: string;
  icon: typeof Globe;
}[] = [
  {
    id: "globe",
    label: "3D Globe",
    description: "Interactive WebGL2 sphere you drag & spin",
    icon: Globe,
  },
  {
    id: "passage",
    label: "Passage Tunnel",
    description: "Three.js 3D photo tunnel with click-to-focus flight",
    icon: Compass,
  },
  {
    id: "grid",
    label: "Editorial Grid",
    description: "Clean Cosmic Noir glass gallery cards",
    icon: LayoutGrid,
  },
];

function slugifyTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export default function HallOfFameManager({
  inductees,
  collections,
}: {
  inductees: HallOfFameInductee[];
  collections: HallOfFameCollection[];
}) {
  const [activeTab, setActiveTab] = useState<"albums" | "inductees">("albums");
  const [groupByMode, setGroupByMode] = useState<"album" | "year">("album");

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isDirectOpen, setIsDirectOpen] = useState(false);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<HallOfFameCollection | null>(null);
  const [colTitleDraft, setColTitleDraft] = useState("");
  const [colSlugDraft, setColSlugDraft] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [colThemeDraft, setColThemeDraft] = useState<HallOfFameViewTheme>("globe");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const [inviteState, inviteAction, invitePending] = useActionState<HofActionState, FormData>(
    inviteHofArtistAction,
    {},
  );
  const [directState, directAction, directPending] = useActionState<HofActionState, FormData>(
    createHofInducteeDirectAction,
    {},
  );
  const [collectionState, collectionAction, collectionPending] = useActionState<
    HofActionState,
    FormData
  >(async (prev, fd) => {
    const res = await saveHofCollectionAction(prev, fd);
    if (res.message) {
      setIsCollectionModalOpen(false);
      setEditingCollection(null);
    }
    return res;
  }, {});

  const [reviewingItem, setReviewingItem] = useState<HallOfFameInductee | null>(null);
  const [editedBio, setEditedBio] = useState("");

  const pendingReview = inductees.filter((i) => i.status === "pending_review");
  const published = inductees.filter((i) => i.status === "published");

  const collectionMap = useMemo(() => {
    const map = new Map<string, HallOfFameCollection>();
    for (const c of collections) map.set(c.id, c);
    return map;
  }, [collections]);

  const groupedPublished = useMemo(() => {
    if (groupByMode === "year") {
      const byYear = new Map<string, HallOfFameInductee[]>();
      for (const item of published) {
        const key = String(item.year);
        const arr = byYear.get(key) ?? [];
        arr.push(item);
        byYear.set(key, arr);
      }
      return Array.from(byYear.entries())
        .sort((a, b) => Number(b[0]) - Number(a[0]))
        .map(([label, items]) => ({
          key: label,
          label: `Award Year ${label}`,
          slug: undefined as string | undefined,
          items,
        }));
    }

    const byAlbum = new Map<string, { label: string; slug?: string; items: HallOfFameInductee[] }>();
    for (const c of collections) {
      byAlbum.set(c.id, { label: c.title, slug: c.slug, items: [] });
    }
    const unassigned: HallOfFameInductee[] = [];
    for (const item of published) {
      if (item.collectionId && byAlbum.has(item.collectionId)) {
        byAlbum.get(item.collectionId)!.items.push(item);
      } else {
        unassigned.push(item);
      }
    }
    const groups = Array.from(byAlbum.entries())
      .filter(([, g]) => g.items.length > 0)
      .map(([key, g]) => ({ key, label: g.label, slug: g.slug, items: g.items }));
    if (unassigned.length > 0) {
      groups.push({ key: "unassigned", label: "General Hall of Fame (Unassigned)", slug: undefined, items: unassigned });
    }
    return groups;
  }, [published, groupByMode, collections]);

  const openCreateCollection = () => {
    setEditingCollection(null);
    setColTitleDraft("");
    setColSlugDraft("");
    setSlugTouched(false);
    setColThemeDraft("globe");
    setIsCollectionModalOpen(true);
  };

  const openEditCollection = (col: HallOfFameCollection) => {
    setEditingCollection(col);
    setColTitleDraft(col.title);
    setColSlugDraft(col.slug);
    setSlugTouched(true);
    setColThemeDraft(col.defaultTheme);
    setIsCollectionModalOpen(true);
  };

  const openReview = (item: HallOfFameInductee) => {
    setReviewingItem(item);
    setEditedBio(item.bio ?? "");
  };

  const copyRelativeUrl = (slug: string) => {
    const full =
      typeof window !== "undefined"
        ? `${window.location.origin}/awards/hall-of-fame/${slug}`
        : `/awards/hall-of-fame/${slug}`;
    void navigator.clipboard.writeText(full);
    setCopiedSlug(slug);
    window.setTimeout(() => setCopiedSlug(null), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Hall of Fame &amp; Series Archives</h1>
          <p className="text-sm text-neutral-400">
            Organize honorees by Album, Award Year, or Series — create custom URLs, preload view themes (3D Globe, Passage Tunnel, Editorial Grid), and manage inductees.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/awards/hall-of-fame/preview"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-purple-500/40 bg-purple-950/30 px-3 py-1.5 text-xs font-semibold text-purple-200 transition-colors hover:border-purple-400 hover:bg-purple-900/40 hover:text-white"
          >
            Preview All Archives
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={openCreateCollection}
            className="inline-flex items-center gap-1.5 rounded border border-purple-500/60 bg-purple-900/40 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-purple-800/60"
          >
            <FolderPlus className="h-3.5 w-3.5 text-[#d8b4fe]" />
            New Album / Series URL
          </button>
          <button
            type="button"
            onClick={() => setIsDirectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-purple-500 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Hall of Fame Member
          </button>
          <button
            type="button"
            onClick={() => setIsInviteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Invite Artist
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {collectionState.message ? <Alert tone="success">{collectionState.message}</Alert> : null}
      {collectionState.error ? <Alert>{collectionState.error}</Alert> : null}
      {directState.message ? <Alert tone="success">{directState.message}</Alert> : null}
      {directState.error ? <Alert>{directState.error}</Alert> : null}
      {inviteState.message ? <Alert tone="success">{inviteState.message}</Alert> : null}
      {inviteState.error ? <Alert>{inviteState.error}</Alert> : null}
      {inviteState.inviteLink ? (
        <div className="flex items-center justify-between rounded-lg border border-purple-500/40 bg-purple-950/30 p-3 text-xs text-purple-200">
          <span className="mr-2 truncate font-mono">Artist Portal Link: {inviteState.inviteLink}</span>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(inviteState.inviteLink!)}
            className="shrink-0 rounded bg-purple-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-purple-500"
          >
            Copy Link
          </button>
        </div>
      ) : null}

      {/* Pending Reviews Queue */}
      {pendingReview.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D50AE7] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#D50AE7]" />
            </span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#d8b4fe]">
              Pending Artist Bio Submissions ({pendingReview.length})
            </h2>
          </div>

          <div className="grid gap-4">
            {pendingReview.map((item, idx) => (
              <Card key={item.id} className="border-purple-500/35 bg-purple-950/15">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMysteryPortraitUrl(item, idx)}
                      alt={item.artistName}
                      className="h-16 w-16 rounded-full border border-purple-500/50 object-cover"
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">{item.artistName}</h3>
                        <span className="rounded border border-purple-700 bg-purple-950 px-2 py-0.5 font-mono text-[10px] text-[#d8b4fe]">
                          Bio Submitted
                        </span>
                      </div>
                      <p className="font-mono text-xs text-neutral-400">
                        {item.categoryName} · {item.year}
                      </p>
                      <p className="line-clamp-2 max-w-xl text-xs text-neutral-300">{item.bio}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openReview(item)}
                    className="rounded bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
                  >
                    Review with Chorus AI &rarr;
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Tabs: Albums & Custom URLs vs Inductees */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("albums")}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              activeTab === "albums"
                ? "border-[#a855f7] text-white"
                : "border-transparent text-neutral-400 hover:text-white"
            }`}
          >
            Albums, Series &amp; URLs ({collections.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("inductees")}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              activeTab === "inductees"
                ? "border-[#a855f7] text-white"
                : "border-transparent text-neutral-400 hover:text-white"
            }`}
          >
            Published Inductees ({published.length})
          </button>
        </div>

        {activeTab === "inductees" ? (
          <div className="mb-2 flex items-center gap-1 rounded-full border border-neutral-800 bg-neutral-950 p-1">
            <button
              type="button"
              onClick={() => setGroupByMode("album")}
              className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                groupByMode === "album"
                  ? "bg-purple-600 font-semibold text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              By Album / Series
            </button>
            <button
              type="button"
              onClick={() => setGroupByMode("year")}
              className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                groupByMode === "year"
                  ? "bg-purple-600 font-semibold text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              By Award Year
            </button>
          </div>
        ) : null}
      </div>

      {/* TAB 1: ALBUMS / SERIES / CUSTOM URLS / VIEW THEMES */}
      {activeTab === "albums" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-purple-500/25 bg-purple-950/15 p-4 text-xs text-neutral-300">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D50AE7]" />
              <div className="space-y-1">
                <p className="font-semibold text-white">
                  Custom Series URLs &amp; Preloaded View Themes
                </p>
                <p className="text-neutral-400">
                  Create titled Hall of Fame albums for Award Years or any other series (like{" "}
                  <span className="text-[#d8b4fe]">Spotlight Connects</span>). Each album gets its own
                  shareable URL at <code className="text-[#d8b4fe]">/awards/hall-of-fame/[album-name]</code> and
                  preloads your chosen view theme (<strong>3D Globe</strong>, <strong>Passage Tunnel</strong>, or{" "}
                  <strong>Editorial Grid</strong>) while keeping all three view toggles available to visitors.
                </p>
              </div>
            </div>
          </div>

          {collections.length === 0 ? (
            <Card>
              <div className="space-y-3 py-10 text-center">
                <Layers className="mx-auto h-8 w-8 text-purple-400" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">No custom Hall of Fame albums created yet</p>
                  <p className="mx-auto max-w-md text-xs text-neutral-400">
                    Create your first album or series (for example, &ldquo;Denver Spotlight Awards 2026&rdquo; or &ldquo;Spotlight Connects Series&rdquo;) to generate its custom URL and assign its default 3D theme.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateCollection}
                  className="inline-flex items-center gap-1.5 rounded bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  Create First Album / Series
                </button>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {collections.map((col) => {
                const count = published.filter((i) => i.collectionId === col.id).length;
                const themeMeta =
                  THEME_OPTIONS.find((t) => t.id === col.defaultTheme) ?? THEME_OPTIONS[0]!;
                const ThemeIcon = themeMeta.icon;
                const href =
                  col.status === "draft"
                    ? `/awards/hall-of-fame/${col.slug}?preview=1`
                    : `/awards/hall-of-fame/${col.slug}`;

                return (
                  <Card key={col.id} className="space-y-4 border-neutral-800 bg-neutral-950/90">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-white">{col.title}</h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                              col.status === "published"
                                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                                : "border-neutral-700 bg-neutral-900 text-neutral-400"
                            }`}
                          >
                            {col.status}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-neutral-400">
                          {col.seriesType === "award_year"
                            ? "Award Year"
                            : col.seriesType === "series"
                              ? "Series"
                              : "Album"}
                          {col.yearLabel ? ` · ${col.yearLabel}` : ""} · {count}{" "}
                          {count === 1 ? "inductee" : "inductees"}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditCollection(col)}
                          className="rounded border border-neutral-700 p-1.5 text-neutral-300 hover:border-purple-500 hover:text-white"
                          title="Edit album"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <form action={deleteHofCollectionAction}>
                          <input type="hidden" name="id" value={col.id} />
                          <button
                            type="submit"
                            onClick={(e) => {
                              if (!confirm(`Delete album "${col.title}"? Inductees will remain saved.`)) {
                                e.preventDefault();
                              }
                            }}
                            className="rounded border border-neutral-800 p-1.5 text-neutral-500 hover:border-red-700 hover:text-red-400"
                            title="Delete album"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      </div>
                    </div>

                    {col.description ? (
                      <p className="line-clamp-2 text-xs text-neutral-400">{col.description}</p>
                    ) : null}

                    {/* Theme & Intro Pills */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-950/35 px-2.5 py-1 font-mono text-[#d8b4fe]">
                        <ThemeIcon className="h-3 w-3 text-[#D50AE7]" />
                        Theme: {themeMeta.label}
                      </span>
                      <span className="rounded-full border border-neutral-800 bg-neutral-900 px-2.5 py-1 font-mono text-neutral-400">
                        Intro: {col.showIntro ? "Astral Shell (7.7s)" : "Direct Open"}
                      </span>
                    </div>

                    {/* Custom URL Box */}
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-black/70 px-3 py-2">
                      <code className="truncate font-mono text-[11px] text-[#d8b4fe]">
                        /awards/hall-of-fame/{col.slug}
                      </code>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyRelativeUrl(col.slug)}
                          className="inline-flex items-center gap-1 rounded border border-neutral-700 px-2 py-1 font-mono text-[10px] text-neutral-300 hover:border-purple-500 hover:text-white"
                        >
                          {copiedSlug === col.slug ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-purple-600 px-2.5 py-1 font-mono text-[10px] font-semibold text-white hover:bg-purple-500"
                        >
                          Open
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: PUBLISHED INDUCTEES (GROUPED BY ALBUM OR YEAR) */
        <div className="space-y-6">
          {published.length === 0 ? (
            <Card>
              <div className="space-y-2 py-12 text-center text-neutral-500">
                <Award className="mx-auto h-8 w-8 text-neutral-600" />
                <p>No Hall of Fame inductees published yet.</p>
                <p className="text-xs">
                  Use <strong className="text-neutral-300">Add Inductee</strong> or{" "}
                  <strong className="text-neutral-300">Invite Artist</strong> above to start populating your albums.
                  Until portraits are added, preview archives show glossy mystery &ldquo;?&rdquo; cards.
                </p>
              </div>
            </Card>
          ) : (
            groupedPublished.map((group) => (
              <div key={group.key} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-[#d8b4fe]">
                      {group.label}
                    </h2>
                    <span className="rounded-full bg-neutral-900 px-2 py-0.5 font-mono text-[10px] text-neutral-400">
                      {group.items.length}
                    </span>
                  </div>
                  {group.slug ? (
                    <a
                      href={`/awards/hall-of-fame/${group.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-purple-300 hover:text-white"
                    >
                      /awards/hall-of-fame/{group.slug}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item, idx) => (
                    <Card key={item.id} className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-purple-500">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getMysteryPortraitUrl(item, idx)}
                            alt={item.artistName}
                            className={`h-full w-full object-cover ${item.blurGloss ? "blur-sm" : ""}`}
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-white">{item.artistName}</h3>
                          <p className="truncate font-mono text-xs text-purple-400">
                            {item.categoryName} · {item.year}
                          </p>
                        </div>
                      </div>

                      {item.bio ? (
                        <p className="line-clamp-2 text-xs text-neutral-400">{item.bio}</p>
                      ) : null}

                      {/* Album assignment + Blur-Gloss quick form */}
                      {collections.length > 0 ? (
                        <form
                          action={assignHofInducteeCollectionAction}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input type="hidden" name="id" value={item.id} />
                          <select
                            name="collection_id"
                            defaultValue={item.collectionId ?? ""}
                            onChange={(e) => e.currentTarget.form?.requestSubmit()}
                            className="w-full rounded border border-neutral-800 bg-neutral-900 px-2 py-1 text-[11px] text-neutral-200 outline-none focus:border-purple-500"
                          >
                            <option value="">General Hall of Fame</option>
                            {collections.map((c) => (
                              <option key={c.id} value={c.id}>
                                Album: {c.title}
                              </option>
                            ))}
                          </select>
                        </form>
                      ) : null}

                      <div className="flex items-center justify-between border-t border-neutral-900 pt-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Live
                          </span>
                          {item.collectionId && collectionMap.has(item.collectionId) ? (
                            <span className="truncate font-mono text-[10px] text-neutral-500">
                              {collectionMap.get(item.collectionId)!.slug}
                            </span>
                          ) : null}
                        </div>
                        <form action={deleteHofInducteeAction}>
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="text-neutral-500 hover:text-red-400"
                            onClick={(e) => {
                              if (!confirm(`Remove ${item.artistName} from the Hall of Fame?`)) {
                                e.preventDefault();
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create / Edit Album & Series Modal */}
      {isCollectionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {editingCollection ? `Edit Album: ${editingCollection.title}` : "New Hall of Fame Album / Series"}
                </h2>
                <p className="text-xs text-neutral-400">
                  Creates a dedicated custom URL and preloads your chosen view theme.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCollectionModalOpen(false);
                  setEditingCollection(null);
                }}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={collectionAction} className="space-y-4">
              {editingCollection ? (
                <input type="hidden" name="id" value={editingCollection.id} />
              ) : null}

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Album / Series Title <span className="text-[#a855f7]">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={colTitleDraft}
                  onChange={(e) => {
                    const next = e.target.value;
                    setColTitleDraft(next);
                    if (!slugTouched) setColSlugDraft(slugifyTitle(next));
                  }}
                  placeholder="e.g. Denver Spotlight Awards 2026 or Spotlight Connects"
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Custom Web Address (URL) <span className="text-[#a855f7]">*</span>
                </label>
                <div className="flex items-center overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900 focus-within:border-purple-500">
                  <span className="border-r border-neutral-800 bg-black/60 px-3 py-2 font-mono text-xs text-neutral-500">
                    /awards/hall-of-fame/
                  </span>
                  <input
                    type="text"
                    name="slug"
                    required
                    value={colSlugDraft}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setColSlugDraft(slugifyTitle(e.target.value));
                    }}
                    placeholder="2026-awards"
                    className="w-full bg-transparent px-3 py-2 font-mono text-xs text-[#d8b4fe] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                    Collection Type
                  </label>
                  <select
                    name="series_type"
                    defaultValue={editingCollection?.seriesType ?? "album"}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                  >
                    <option value="album">Album</option>
                    <option value="award_year">Award Year</option>
                    <option value="series">Series (e.g. Connects)</option>
                  </select>
                </div>

                <Field
                  label="Year / Season Label"
                  name="year_label"
                  defaultValue={editingCollection?.yearLabel ?? "2026"}
                  placeholder="e.g. 2026 or 2025–2026"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Description (Optional)
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={editingCollection?.description ?? ""}
                  placeholder="Short editorial overview for this Hall of Fame album..."
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              {/* Preloaded View Theme Selector */}
              <div className="space-y-2">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Preloaded View Theme (All 3 remain toggleable by visitors)
                </label>
                <input type="hidden" name="default_theme" value={colThemeDraft} />
                <div className="grid gap-2 sm:grid-cols-3">
                  {THEME_OPTIONS.map((t) => {
                    const Icon = t.icon;
                    const active = colThemeDraft === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setColThemeDraft(t.id)}
                        className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-[#D50AE7] bg-purple-950/50 text-white shadow-[0_0_18px_rgba(213,10,231,0.3)]"
                            : "border-neutral-800 bg-neutral-900/60 text-neutral-400 hover:border-purple-500/40 hover:text-white"
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? "text-[#D50AE7]" : "text-neutral-500"}`} />
                        <span className="text-xs font-bold">{t.label}</span>
                        <span className="text-[10px] leading-snug text-neutral-400">{t.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2.5 rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2.5 text-xs text-neutral-200">
                  <input
                    type="checkbox"
                    name="show_intro"
                    defaultChecked={editingCollection?.showIntro ?? true}
                    className="h-4 w-4 accent-[#D50AE7]"
                  />
                  Show 7.7s Astral Shell intro first
                </label>

                <select
                  name="status"
                  defaultValue={editingCollection?.status ?? "published"}
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-500"
                >
                  <option value="published">Published (Live URL)</option>
                  <option value="draft">Draft (Preview Only)</option>
                </select>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800 pt-3">
                <Submit pending={collectionPending}>
                  {editingCollection ? "Save Album Changes" : "Create Album & Custom URL"}
                </Submit>
                <button
                  type="button"
                  onClick={() => {
                    setIsCollectionModalOpen(false);
                    setEditingCollection(null);
                  }}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Direct Add Inductee Modal */}
      {isDirectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">Add Hall of Fame Inductee</h2>
                <p className="text-xs text-neutral-400">
                  Leave portrait blank for an automatic Cosmic Noir &ldquo;?&rdquo; mystery card, or upload an image with optional blur-gloss.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDirectOpen(false)}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await directAction(fd);
                setIsDirectOpen(false);
              }}
              className="space-y-4"
            >
              <Field label="Honoree / Artist Name" name="artist_name" placeholder="e.g. Artist Name or Honoree Unveiling Soon" required />
              <Field label="Award Category or Honor" name="category_name" placeholder="e.g. Artist of the Year" required />

              <div className="grid grid-cols-2 gap-4">
                <Field label="Award Year" name="year" type="number" defaultValue={2026} />
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                    Album / Series
                  </label>
                  <select
                    name="collection_id"
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                  >
                    <option value="">General Hall of Fame</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Portrait Image (Optional — leave empty for glossy ? card)
                </label>
                <input
                  type="file"
                  name="portrait_file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-xs text-neutral-200">
                <input type="checkbox" name="blur_gloss" className="h-4 w-4 accent-[#D50AE7]" />
                Apply frosted blur-gloss + &ldquo;?&rdquo; veil over portrait (teaser mode)
              </label>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Short Bio (Optional)
                </label>
                <textarea
                  name="bio"
                  rows={3}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <Field label="Quote (Optional)" name="quote" placeholder='"Honoring the sound of Denver."' />

              <div className="flex items-center justify-between pt-2">
                <Submit pending={directPending}>Save &amp; Publish Inductee</Submit>
                <button
                  type="button"
                  onClick={() => setIsDirectOpen(false)}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review & Chorus AI Modal */}
      {reviewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl space-y-6 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">Review Bio: {reviewingItem.artistName}</h2>
                <p className="font-mono text-xs text-purple-400">
                  {reviewingItem.categoryName} ({reviewingItem.year})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingItem(null)}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await approveHofInducteeAction(fd);
                setReviewingItem(null);
              }}
              className="space-y-4"
            >
              <input type="hidden" name="id" value={reviewingItem.id} />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    Artist Bio (Submitted by Artist)
                  </label>
                  <EditorialImproveButton
                    getText={() => editedBio}
                    onApply={(improved) => setEditedBio(improved)}
                    context={`Artist biography for Denver Spotlight Hall of Fame: ${reviewingItem.artistName}, Winner of ${reviewingItem.categoryName}`}
                  />
                </div>
                <textarea
                  name="bio"
                  rows={6}
                  value={editedBio}
                  onChange={(e) => setEditedBio(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 font-sans text-sm leading-relaxed text-white outline-none focus:border-purple-400"
                />
              </div>

              <Field
                label="Winner Quote / Statement"
                name="quote"
                defaultValue={reviewingItem.quote ?? ""}
                placeholder='"Keep building the room you wish existed."'
              />

              <div className="flex items-center justify-between border-t border-neutral-800 pt-3">
                <Submit>Approve &amp; Publish to Hall of Fame &rarr;</Submit>
                <button
                  type="button"
                  onClick={() => setReviewingItem(null)}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg space-y-6 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h2 className="text-lg font-bold text-white">Invite Artist to Hall of Fame</h2>
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await inviteAction(fd);
                setIsInviteOpen(false);
              }}
              className="space-y-4"
            >
              <Field label="Artist or Collective Name" name="artist_name" placeholder="e.g. Maya Lin" required />
              <Field label="Artist Email (For Automated Invitation)" name="invite_email" type="email" placeholder="artist@example.com" />
              <Field label="Award Category Won" name="category_name" placeholder="e.g. Artist of the Year" required />

              <div className="grid grid-cols-2 gap-4">
                <Field label="Year Awarded" name="year" type="number" defaultValue={2026} />
                <Field label="Discipline" name="discipline" defaultValue="Music & Sound" />
              </div>

              {collections.length > 0 ? (
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                    Assign to Album / Series
                  </label>
                  <select
                    name="collection_id"
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                  >
                    <option value="">General Hall of Fame</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="flex items-center justify-between pt-3">
                <Submit pending={invitePending}>Create &amp; Dispatch Invite</Submit>
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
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
