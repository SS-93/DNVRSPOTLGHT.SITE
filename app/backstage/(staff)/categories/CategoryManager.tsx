"use client";

import { useActionState, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  GripVertical,
  Pencil,
  Plus,
  Tag,
  ToggleLeft,
  ToggleRight,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
  approveSuggestionAction,
  rejectSuggestionAction,
  archiveSuggestionAction,
  deleteSuggestionAction,
  toggleCategorySubmissionsAction,
  reorderCategoriesAction,
  bulkCreateCategoriesAction,
  loadStandardCategoriesAction,
  addAwardGroupTagAction,
  renameAwardGroupTagAction,
  deleteAwardGroupTagAction,
  reorderAwardGroupTagsAction,
  type CategoryFormState,
} from "@/lib/actions/categories";
import { AWARD_GROUP_TAGS, groupCategoriesByTag } from "@/lib/awards-tags";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  eligibility: string | null;
  group_tag: string | null;
  sort_order: number;
  is_open: boolean;
  finalist_count?: number;
}

export interface CategorySuggestionItem {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: string;
  title: string;
  discipline: string;
  why: string;
  example: string;
}

type SuggestionFilter = "pending" | "approved" | "closed" | "all";
type ReorderStatus = "idle" | "saving" | "saved" | "error";

const UNTAGGED_FILTER = "__UNTAGGED__";

function isPendingStatus(status: string): boolean {
  return status === "new" || status === "pending";
}

function isClosedStatus(status: string): boolean {
  return status === "rejected" || status === "archived";
}

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function CategoryManager({
  seasonName,
  categories,
  suggestions = [],
  categorySubmissionsEnabled = true,
  groupTags = [...AWARD_GROUP_TAGS],
}: {
  seasonName: string;
  categories: CategoryItem[];
  suggestions?: CategorySuggestionItem[];
  categorySubmissionsEnabled?: boolean;
  groupTags?: string[];
}) {
  // Slide-over "Add Category" panel: one-at-a-time wizard (single/multi) or bulk paste.
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<"single" | "multi" | "bulk">("single");

  const [bulkState, bulkAction, bulkPending] = useActionState<CategoryFormState, FormData>(
    async (prev, fd) => {
      const res = await bulkCreateCategoriesAction(prev, fd);
      if (res.message) setPanelOpen(false);
      return res;
    },
    {}
  );
  const [stdState, stdAction, stdPending] = useActionState<CategoryFormState, FormData>(loadStandardCategoriesAction, {});
  const [editingId, setEditingId] = useState<string | null>(null);

  // Public category submissions on/off toggle state
  const [submissionsEnabled, setOptimisticSubmissionsEnabled] = useOptimistic(categorySubmissionsEnabled);
  const [togglePending, startToggleTransition] = useTransition();

  const handleToggleSubmissions = () => {
    const nextValue = !submissionsEnabled;
    const fd = new FormData();
    fd.set("enabled", nextValue ? "true" : "false");
    startToggleTransition(async () => {
      setOptimisticSubmissionsEnabled(nextValue);
      await toggleCategorySubmissionsAction(fd);
    });
  };

  // Ordered categories state for optimistic drag-to-reorder
  const [prevCategoriesProp, setPrevCategoriesProp] = useState<CategoryItem[]>(categories);
  const [orderedCategories, setOrderedCategories] = useState<CategoryItem[]>(categories);
  if (prevCategoriesProp !== categories) {
    setPrevCategoriesProp(categories);
    setOrderedCategories(categories);
  }
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [reorderStatus, setReorderStatus] = useState<ReorderStatus>("idle");
  const [reorderError, setReorderError] = useState<string | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Managed group tags state (synced from server prop for optimistic reordering)
  const [prevGroupTagsProp, setPrevGroupTagsProp] = useState<string[]>(groupTags);
  const [managedTags, setManagedTags] = useState<string[]>(groupTags);
  if (prevGroupTagsProp !== groupTags) {
    setPrevGroupTagsProp(groupTags);
    setManagedTags(groupTags);
  }
  const [tagReorderStatus, setTagReorderStatus] = useState<ReorderStatus>("idle");
  const [tagReorderError, setTagReorderError] = useState<string | null>(null);
  const tagSavedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      if (tagSavedTimerRef.current) clearTimeout(tagSavedTimerRef.current);
    };
  }, []);

  // Group tag filter & display layout for Active Categories
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [listMode, setListMode] = useState<"by_tag" | "flat">("by_tag");

  // Pending approval queue sub-filter
  const [suggestionFilter, setSuggestionFilter] = useState<SuggestionFilter>("pending");

  const pendingSuggestionsCount = suggestions.filter((s) => isPendingStatus(s.status)).length;
  const approvedSuggestionsCount = suggestions.filter((s) => s.status === "approved").length;
  const closedSuggestionsCount = suggestions.filter((s) => isClosedStatus(s.status)).length;

  // Tab: default to suggestions if categories is empty but pending suggestions exist
  const [tab, setTab] = useState<"official" | "suggestions" | "tags">(
    categories.length === 0 && pendingSuggestionsCount > 0 ? "suggestions" : "official"
  );

  // Any unrecognized non-empty tags currently used by existing categories
  const customUsedTags = Array.from(
    new Set(
      orderedCategories
        .map((c) => c.group_tag?.trim())
        .filter((t): t is string => Boolean(t && !managedTags.includes(t)))
    )
  );

  const effectiveTagFilter =
    tagFilter === "ALL" ||
    tagFilter === UNTAGGED_FILTER ||
    managedTags.includes(tagFilter) ||
    customUsedTags.includes(tagFilter)
      ? tagFilter
      : "ALL";

  const handleMoveTag = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= managedTags.length || toIdx >= managedTags.length) {
      return;
    }

    const previousTags = managedTags;
    const nextTags = [...managedTags];
    const [moved] = nextTags.splice(fromIdx, 1);
    if (!moved) return;
    nextTags.splice(toIdx, 0, moved);

    setManagedTags(nextTags);
    setTagReorderStatus("saving");
    setTagReorderError(null);
    if (tagSavedTimerRef.current) clearTimeout(tagSavedTimerRef.current);

    try {
      const res = await reorderAwardGroupTagsAction(nextTags);
      if (res.error) {
        setManagedTags(previousTags);
        setTagReorderStatus("error");
        setTagReorderError(res.error);
      } else {
        setTagReorderStatus("saved");
        tagSavedTimerRef.current = setTimeout(() => {
          setTagReorderStatus("idle");
        }, 2500);
      }
    } catch {
      setManagedTags(previousTags);
      setTagReorderStatus("error");
      setTagReorderError("Failed to save tag order. Reverted.");
    }
  };

  const openAddPanel = (mode: "single" | "multi" | "bulk" = "single") => {
    setPanelMode(mode);
    setPanelOpen(true);
  };

  // Filtered categories for display
  const visibleCategories = orderedCategories.filter((c) => {
    if (effectiveTagFilter === "ALL") return true;
    if (effectiveTagFilter === UNTAGGED_FILTER) return !c.group_tag?.trim();
    return c.group_tag?.trim() === effectiveTagFilter;
  });

  // Persist a reorder of the visible list while preserving relative slots of
  // categories outside the current group-tag filter.
  const applyReorder = async (fromVisibleIdx: number, toVisibleIdx: number) => {
    if (fromVisibleIdx === toVisibleIdx) return;
    if (
      fromVisibleIdx < 0 ||
      toVisibleIdx < 0 ||
      fromVisibleIdx >= visibleCategories.length ||
      toVisibleIdx >= visibleCategories.length
    ) {
      return;
    }

    const previousOrder = orderedCategories;
    let nextFullOrder: CategoryItem[];

    if (effectiveTagFilter === "ALL") {
      nextFullOrder = [...orderedCategories];
      const [moved] = nextFullOrder.splice(fromVisibleIdx, 1);
      if (!moved) return;
      nextFullOrder.splice(toVisibleIdx, 0, moved);
    } else {
      const visibleIds = new Set(visibleCategories.map((c) => c.id));
      const subsetIndices: number[] = [];
      const subsetItems: CategoryItem[] = [];
      orderedCategories.forEach((item, idx) => {
        if (visibleIds.has(item.id)) {
          subsetIndices.push(idx);
          subsetItems.push(item);
        }
      });

      const [moved] = subsetItems.splice(fromVisibleIdx, 1);
      if (!moved) return;
      subsetItems.splice(toVisibleIdx, 0, moved);

      nextFullOrder = [...orderedCategories];
      subsetIndices.forEach((slotIdx, i) => {
        const replacement = subsetItems[i];
        if (replacement) nextFullOrder[slotIdx] = replacement;
      });
    }

    const withUpdatedSort = nextFullOrder.map((cat, idx) => ({
      ...cat,
      sort_order: idx + 1,
    }));

    setOrderedCategories(withUpdatedSort);
    setReorderStatus("saving");
    setReorderError(null);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);

    try {
      const res = await reorderCategoriesAction(withUpdatedSort.map((c) => c.id));
      if (res.error) {
        setOrderedCategories(previousOrder);
        setReorderStatus("error");
        setReorderError(res.error);
      } else {
        setReorderStatus("saved");
        savedTimerRef.current = setTimeout(() => {
          setReorderStatus("idle");
        }, 2500);
      }
    } catch {
      setOrderedCategories(previousOrder);
      setReorderStatus("error");
      setReorderError("Failed to save new category order. Reverted.");
    }
  };

  const applySubsetReorder = async (subset: CategoryItem[], fromSubIdx: number, toSubIdx: number) => {
    if (fromSubIdx === toSubIdx) return;
    if (fromSubIdx < 0 || toSubIdx < 0 || fromSubIdx >= subset.length || toSubIdx >= subset.length) {
      return;
    }

    const previousOrder = orderedCategories;
    const subsetIds = new Set(subset.map((c) => c.id));
    const slotIndices: number[] = [];
    const slotItems: CategoryItem[] = [];
    orderedCategories.forEach((item, idx) => {
      if (subsetIds.has(item.id)) {
        slotIndices.push(idx);
        slotItems.push(item);
      }
    });

    const [moved] = slotItems.splice(fromSubIdx, 1);
    if (!moved) return;
    slotItems.splice(toSubIdx, 0, moved);

    const nextFullOrder = [...orderedCategories];
    slotIndices.forEach((slotIdx, i) => {
      const replacement = slotItems[i];
      if (replacement) nextFullOrder[slotIdx] = replacement;
    });

    const withUpdatedSort = nextFullOrder.map((cat, idx) => ({
      ...cat,
      sort_order: idx + 1,
    }));

    setOrderedCategories(withUpdatedSort);
    setReorderStatus("saving");
    setReorderError(null);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);

    try {
      const res = await reorderCategoriesAction(withUpdatedSort.map((c) => c.id));
      if (res.error) {
        setOrderedCategories(previousOrder);
        setReorderStatus("error");
        setReorderError(res.error);
      } else {
        setReorderStatus("saved");
        savedTimerRef.current = setTimeout(() => {
          setReorderStatus("idle");
        }, 2500);
      }
    } catch {
      setOrderedCategories(previousOrder);
      setReorderStatus("error");
      setReorderError("Failed to save new category order. Reverted.");
    }
  };

  const groupedVisibleCategories = groupCategoriesByTag(visibleCategories, managedTags);

  const handleDropOnCategory = (targetId: string) => {
    const sourceId = draggingId;
    setDraggingId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId) return;

    const fromIdx = visibleCategories.findIndex((c) => c.id === sourceId);
    const toIdx = visibleCategories.findIndex((c) => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    void applyReorder(fromIdx, toIdx);
  };

  // Filtered suggestions for Pending Approval Queue
  const filteredSuggestions = suggestions.filter((s) => {
    if (suggestionFilter === "pending") return isPendingStatus(s.status);
    if (suggestionFilter === "approved") return s.status === "approved";
    if (suggestionFilter === "closed") return isClosedStatus(s.status);
    return true;
  });

  // Categories missing a description or eligibility rule
  const pendingEdits = orderedCategories.filter((c) => !c.description?.trim() || !c.eligibility?.trim());
  // Created but not yet open to the public
  const pendingPublishing = orderedCategories.filter((c) => !c.is_open);

  const untaggedCount = orderedCategories.filter((c) => !c.group_tag?.trim()).length;

  const focusCategory = (id: string) => {
    setTagFilter("ALL");
    setEditingId(id);
    setTimeout(() => {
      document.getElementById(`category-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Categories</h1>
          <p className="text-sm text-neutral-400">
            Manage award categories, group tags, display order, and community approval queue for{" "}
            <strong className="text-white">{seasonName}</strong>.
          </p>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">Official Categories</span>
            <p className="font-mono text-2xl font-bold text-white">{orderedCategories.length}</p>
          </div>
          <div className="border-l border-neutral-800 pl-6">
            <span className="font-mono text-xs uppercase tracking-wider text-[#d8b4fe]">Pending Queue</span>
            <p className="font-mono text-2xl font-bold text-[#a855f7]">{pendingSuggestionsCount}</p>
          </div>
        </div>
      </div>

      {/* Category Submissions On/Off Toggle Card */}
      <Card className="border-[#a855f7]/25 bg-neutral-950/90">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-sm font-semibold text-white">Public Category Submissions</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${
                  submissionsEnabled
                    ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-300"
                    : "border-neutral-700 bg-neutral-900 text-neutral-400"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    submissionsEnabled ? "bg-emerald-400" : "bg-neutral-500"
                  }`}
                />
                {submissionsEnabled ? "Open" : "Closed"}
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              {submissionsEnabled
                ? "Public visitors can submit category suggestions on /awards/suggest and see the homepage Submit a Category card. All submissions enter the Pending Approval Queue below."
                : "Category submissions are paused. The homepage Submit a Category card is hidden and /awards/suggest shows a closed notice."}
            </p>
          </div>

          <button
            type="button"
            disabled={togglePending}
            onClick={handleToggleSubmissions}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              submissionsEnabled
                ? "border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-[#a855f7]/60 hover:bg-neutral-800 hover:text-white"
                : "border-[#a855f7] bg-[#9333ea] text-white shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:bg-[#a855f7]"
            }`}
          >
            {submissionsEnabled ? (
              <>
                <ToggleRight className="h-4 w-4 text-[#d8b4fe]" />
                {togglePending ? "Updating…" : "Close Submissions"}
              </>
            ) : (
              <>
                <ToggleLeft className="h-4 w-4 text-white" />
                {togglePending ? "Updating…" : "Open Submissions"}
              </>
            )}
          </button>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-neutral-800">
        <button
          type="button"
          onClick={() => setTab("official")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "official"
              ? "border-[#a855f7] text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Official Categories ({orderedCategories.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("suggestions")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "suggestions"
              ? "border-[#a855f7] text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <span>Pending Approval Queue</span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
              pendingSuggestionsCount > 0
                ? "border border-[#a855f7]/40 bg-[#9333ea]/30 text-[#d8b4fe]"
                : "bg-neutral-900 text-neutral-400"
            }`}
          >
            {pendingSuggestionsCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab("tags")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "tags"
              ? "border-[#a855f7] text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <Tag className="h-3.5 w-3.5 text-[#a855f7]" />
          <span>Manage Tags ({managedTags.length})</span>
        </button>
      </div>

      {tab === "tags" ? (
        <TagManagerPanel
          tags={managedTags}
          customUsedTags={customUsedTags}
          categories={orderedCategories}
          reorderStatus={tagReorderStatus}
          reorderError={tagReorderError}
          onMoveTag={(from, to) => void handleMoveTag(from, to)}
          onJumpToTagFilter={(tag) => {
            setTagFilter(tag);
            setTab("official");
          }}
        />
      ) : tab === "suggestions" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
                Community Category Approval Queue
              </h2>
              <p className="text-xs text-neutral-500">
                Public suggestions never go live automatically — review, assign a group tag, and approve to publish.
              </p>
            </div>
            {/* Sub-filter pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "pending", label: "Pending", count: pendingSuggestionsCount },
                  { id: "approved", label: "Approved", count: approvedSuggestionsCount },
                  { id: "closed", label: "Rejected / Archived", count: closedSuggestionsCount },
                  { id: "all", label: "All", count: suggestions.length },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSuggestionFilter(f.id)}
                  className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                    suggestionFilter === f.id
                      ? "border-[#a855f7] bg-[#a855f7]/20 text-white"
                      : "border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200"
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>

          {filteredSuggestions.length === 0 ? (
            <Card>
              <div className="py-8 text-center text-neutral-400">
                {suggestionFilter === "pending"
                  ? "No pending community category suggestions right now."
                  : `No suggestions in "${suggestionFilter}" filter.`}
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredSuggestions.map((s) => (
                <SuggestionCard key={s.id} suggestion={s} groupTags={managedTags} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Existing Categories List */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Active Categories</h2>
                {reorderStatus === "saving" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a855f7]/40 bg-[#a855f7]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#d8b4fe]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D50AE7]" />
                    Saving order…
                  </span>
                ) : reorderStatus === "saved" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                    <Check className="h-3 w-3" />
                    Order saved
                  </span>
                ) : null}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openAddPanel("bulk")}
                  className="rounded border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white"
                >
                  Bulk add
                </button>
                <button
                  type="button"
                  onClick={() => openAddPanel("single")}
                  className="rounded bg-[#9333ea] px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#a855f7]"
                >
                  + Add category
                </button>
              </div>
            </div>

            {/* Group Tag Filter Pill Bar */}
            {orderedCategories.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/60 p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    <Tag className="h-3 w-3 text-[#a855f7]" />
                    Group:
                  </span>
                  <button
                    type="button"
                    onClick={() => setTagFilter("ALL")}
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                      effectiveTagFilter === "ALL"
                        ? "border-[#a855f7] bg-[#a855f7]/25 text-white"
                        : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200"
                    }`}
                  >
                    All ({orderedCategories.length})
                  </button>
                  {managedTags.map((tag) => {
                    const count = orderedCategories.filter((c) => c.group_tag?.trim() === tag).length;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTagFilter(tag)}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                          effectiveTagFilter === tag
                            ? "border-[#a855f7] bg-[#a855f7]/25 text-white"
                            : count > 0
                              ? "border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-[#a855f7]/50 hover:text-white"
                              : "border-neutral-900 bg-neutral-950 text-neutral-600 hover:border-neutral-800 hover:text-neutral-400"
                        }`}
                      >
                        {tag} ({count})
                      </button>
                    );
                  })}
                  {customUsedTags.map((tag) => {
                    const count = orderedCategories.filter((c) => c.group_tag?.trim() === tag).length;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTagFilter(tag)}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                          effectiveTagFilter === tag
                            ? "border-[#a855f7] bg-[#a855f7]/25 text-white"
                            : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-[#a855f7]/50 hover:text-white"
                        }`}
                      >
                        {tag} ({count})
                      </button>
                    );
                  })}
                  {untaggedCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setTagFilter(UNTAGGED_FILTER)}
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                        effectiveTagFilter === UNTAGGED_FILTER
                          ? "border-[#a855f7] bg-[#a855f7]/25 text-white"
                          : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200"
                      }`}
                    >
                      Untagged ({untaggedCount})
                    </button>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {effectiveTagFilter === "ALL" ? (
                    <div className="flex items-center rounded-md border border-neutral-800 bg-neutral-950 p-0.5">
                      <button
                        type="button"
                        onClick={() => setListMode("by_tag")}
                        className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                          listMode === "by_tag"
                            ? "bg-[#9333ea] font-semibold text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        By Tag Order
                      </button>
                      <button
                        type="button"
                        onClick={() => setListMode("flat")}
                        className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition ${
                          listMode === "flat"
                            ? "bg-[#9333ea] font-semibold text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        Flat Order
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setTab("tags")}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#a855f7]/40 bg-[#9333ea]/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#d8b4fe] transition hover:border-[#a855f7] hover:bg-[#9333ea]/30 hover:text-white"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit Tags
                  </button>
                </div>
              </div>
            ) : null}

            {reorderError ? <Alert>{reorderError}</Alert> : null}

            {orderedCategories.length > 1 ? (
              <p className="text-xs text-neutral-500">
                Drag any award card by its grip handle — or use the up/down arrows — to change its public display order.
              </p>
            ) : null}

            {orderedCategories.length === 0 ? (
              <Card>
                <div className="py-8 text-center">
                  <p className="text-neutral-400">No official categories have been created yet.</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Use &ldquo;+ Add category&rdquo; above, or approve one from the Pending Approval Queue tab.
                  </p>
                </div>
              </Card>
            ) : visibleCategories.length === 0 ? (
              <Card>
                <div className="py-8 text-center">
                  <p className="text-neutral-400">No categories assigned to this group tag yet.</p>
                  <button
                    type="button"
                    onClick={() => setTagFilter("ALL")}
                    className="mt-2 font-mono text-xs uppercase tracking-wider text-[#a855f7] hover:underline"
                  >
                    Show all categories
                  </button>
                </div>
              </Card>
            ) : effectiveTagFilter === "ALL" && listMode === "by_tag" ? (
              <div className="space-y-6">
                {groupedVisibleCategories.map((group) => {
                  const managedIdx = managedTags.indexOf(group.tag);
                  const canReorderTag = managedIdx !== -1;
                  return (
                    <div
                      key={group.tag}
                      className="space-y-3 rounded-xl border border-neutral-800/80 bg-neutral-950/50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800/80 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          {canReorderTag ? (
                            <span className="rounded bg-[#9333ea]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#d8b4fe]">
                              Tag #{managedIdx + 1}
                            </span>
                          ) : null}
                          <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-white">
                            {group.tag}
                          </h3>
                          <span className="rounded-full bg-neutral-900 px-2 py-0.5 font-mono text-[10px] text-neutral-400">
                            {group.items.length} {group.items.length === 1 ? "category" : "categories"}
                          </span>
                        </div>

                        {canReorderTag ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={managedIdx === 0}
                              onClick={() => void handleMoveTag(managedIdx, managedIdx - 1)}
                              className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-[10px] text-neutral-300 transition hover:border-[#a855f7] hover:text-white disabled:opacity-25"
                              title="Move tag section earlier in display order"
                            >
                              <ArrowUp className="h-3 w-3" />
                              Up
                            </button>
                            <button
                              type="button"
                              disabled={managedIdx === managedTags.length - 1}
                              onClick={() => void handleMoveTag(managedIdx, managedIdx + 1)}
                              className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-[10px] text-neutral-300 transition hover:border-[#a855f7] hover:text-white disabled:opacity-25"
                              title="Move tag section later in display order"
                            >
                              <ArrowDown className="h-3 w-3" />
                              Down
                            </button>
                          </div>
                        ) : null}
                      </div>

                      <div className="space-y-2.5">
                        {group.items.map((c, subIdx) => {
                          const isEditing = editingId === c.id;
                          const isDragging = draggingId === c.id;
                          const isDragOver =
                            dragOverId === c.id && draggingId !== null && draggingId !== c.id;

                          return (
                            <div
                              key={c.id}
                              id={`category-${c.id}`}
                              draggable={!isEditing}
                              onDragStart={(e) => {
                                if (isEditing) return;
                                setDraggingId(c.id);
                                e.dataTransfer.effectAllowed = "move";
                                e.dataTransfer.setData("text/plain", c.id);
                              }}
                              onDragOver={(e) => {
                                if (!draggingId || draggingId === c.id) return;
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                                if (dragOverId !== c.id) setDragOverId(c.id);
                              }}
                              onDragLeave={() => {
                                if (dragOverId === c.id) setDragOverId(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                handleDropOnCategory(c.id);
                              }}
                              onDragEnd={() => {
                                setDraggingId(null);
                                setDragOverId(null);
                              }}
                              className={`rounded-xl transition-all ${
                                isDragging ? "opacity-45 scale-[0.99]" : ""
                              } ${
                                isDragOver
                                  ? "ring-2 ring-[#a855f7] shadow-[0_0_24px_rgba(168,85,247,0.3)]"
                                  : ""
                              }`}
                            >
                              {isDragOver ? (
                                <div className="mb-1.5 h-0.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#a855f7] to-transparent" />
                              ) : null}
                              <CategoryRow
                                category={c}
                                groupTags={managedTags}
                                isEditing={isEditing}
                                onToggleEdit={() => setEditingId(isEditing ? null : c.id)}
                                canMoveUp={subIdx > 0}
                                canMoveDown={subIdx < group.items.length - 1}
                                onMoveUp={() => void applySubsetReorder(group.items, subIdx, subIdx - 1)}
                                onMoveDown={() => void applySubsetReorder(group.items, subIdx, subIdx + 1)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleCategories.map((c, visibleIdx) => {
                  const isEditing = editingId === c.id;
                  const isDragging = draggingId === c.id;
                  const isDragOver = dragOverId === c.id && draggingId !== null && draggingId !== c.id;

                  return (
                    <div
                      key={c.id}
                      id={`category-${c.id}`}
                      draggable={!isEditing}
                      onDragStart={(e) => {
                        if (isEditing) return;
                        setDraggingId(c.id);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", c.id);
                      }}
                      onDragOver={(e) => {
                        if (!draggingId || draggingId === c.id) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverId !== c.id) setDragOverId(c.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === c.id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnCategory(c.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverId(null);
                      }}
                      className={`rounded-xl transition-all ${
                        isDragging ? "opacity-45 scale-[0.99]" : ""
                      } ${
                        isDragOver
                          ? "ring-2 ring-[#a855f7] shadow-[0_0_24px_rgba(168,85,247,0.3)]"
                          : ""
                      }`}
                    >
                      {isDragOver ? (
                        <div className="mb-1.5 h-0.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#a855f7] to-transparent" />
                      ) : null}
                      <CategoryRow
                        category={c}
                        groupTags={managedTags}
                        isEditing={isEditing}
                        onToggleEdit={() => setEditingId(isEditing ? null : c.id)}
                        canMoveUp={visibleIdx > 0}
                        canMoveDown={visibleIdx < visibleCategories.length - 1}
                        onMoveUp={() => void applyReorder(visibleIdx, visibleIdx - 1)}
                        onMoveDown={() => void applyReorder(visibleIdx, visibleIdx + 1)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Monitoring sidebar */}
          <div className="space-y-6">
            <Card title="Pending Edits">
              {pendingEdits.length === 0 ? (
                <p className="text-sm text-neutral-400">
                  {orderedCategories.length === 0
                    ? "Nothing to check yet — add a category to get started."
                    : "Every category has a description and eligibility rule. Nice."}
                </p>
              ) : (
                <ul className="space-y-3">
                  {pendingEdits.map((c) => {
                    const missing = [
                      !c.description?.trim() && "description",
                      !c.eligibility?.trim() && "eligibility",
                    ].filter(Boolean) as string[];
                    return (
                      <li
                        key={c.id}
                        className="flex items-start justify-between gap-3 border-b border-neutral-800/80 pb-3 last:border-0 last:pb-0"
                      >
                        <div>
                          <p className="text-sm font-medium text-white">{c.name}</p>
                          <p className="font-mono text-[11px] text-neutral-500">
                            URL: {c.slug} · Missing {missing.join(" & ")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => focusCategory(c.id)}
                          className="shrink-0 rounded border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
                        >
                          Fix
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card title="Pending Publishing">
              {pendingPublishing.length === 0 ? (
                <p className="text-sm text-neutral-400">
                  {orderedCategories.length === 0
                    ? "Nothing to check yet."
                    : "Every category is open to the public."}
                </p>
              ) : (
                <ul className="space-y-3">
                  {pendingPublishing.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-3 border-b border-neutral-800/80 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{c.name}</p>
                        <p className="font-mono text-[11px] text-neutral-500">
                          Created, not yet accepting submissions
                        </p>
                      </div>
                      <PublishButton category={c} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      <AddCategoryPanel
        open={panelOpen}
        mode={panelMode}
        onModeChange={setPanelMode}
        onClose={() => setPanelOpen(false)}
        bulkAction={bulkAction}
        bulkState={bulkState}
        bulkPending={bulkPending}
        stdAction={stdAction}
        stdState={stdState}
        stdPending={stdPending}
        nextSortOrder={orderedCategories.length + 1}
        groupTags={managedTags}
      />
    </div>
  );
}

/**
 * Community suggestion card with inline Approve & Add to Awards form,
 * Reject action, and Archive action.
 */
function SuggestionCard({
  suggestion: s,
  groupTags,
}: {
  suggestion: CategorySuggestionItem;
  groupTags: string[];
}) {
  const [approving, setApproving] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [approveState, approveAction, approvePending] = useActionState<CategoryFormState, FormData>(
    async (prev, fd) => {
      const res = await approveSuggestionAction(prev, fd);
      if (res.message) setApproving(false);
      return res;
    },
    {}
  );

  const pending = isPendingStatus(s.status);
  const approved = s.status === "approved";
  const rejected = s.status === "rejected";
  const archived = s.status === "archived";

  return (
    <Card className="border-neutral-800/80">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-white">{s.title}</h3>
              <span className="rounded border border-purple-800/60 bg-purple-950/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-purple-300">
                {s.discipline}
              </span>
              {pending ? (
                <span className="rounded-full border border-[#a855f7]/40 bg-[#a855f7]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#d8b4fe]">
                  Pending Review
                </span>
              ) : approved ? (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Approved
                </span>
              ) : rejected ? (
                <span className="rounded-full border border-red-900/70 bg-red-950/50 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-red-300">
                  Rejected
                </span>
              ) : archived ? (
                <span className="rounded-full border border-neutral-800 bg-neutral-900 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  Archived
                </span>
              ) : null}
            </div>

            <div className="text-sm text-neutral-300">
              <strong className="mb-0.5 block font-mono text-xs uppercase tracking-wider text-neutral-500">
                Rationale:
              </strong>
              <p className="whitespace-pre-wrap">{s.why}</p>
            </div>

            {s.example && s.example !== "None provided" ? (
              <div className="text-xs text-neutral-400">
                <strong className="font-mono uppercase tracking-wider text-neutral-500">Example Nominee: </strong>
                <span className="text-white">{s.example}</span>
              </div>
            ) : null}

            <div className="pt-1 text-xs text-neutral-500">
              Suggested by <strong className="text-neutral-300">{s.name}</strong> ({s.email}) · {fmtDate(s.createdAt)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!approved ? (
              <>
                <button
                  type="button"
                  onClick={() => setApproving((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded bg-[#9333ea] px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#a855f7]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {approving ? "Close Approval Form" : "Approve & Add to Awards"}
                </button>
                {!rejected ? (
                  <form action={rejectSuggestionAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded border border-red-900/70 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-950/60"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </form>
                ) : null}
                {!archived ? (
                  <form action={archiveSuggestionAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button
                      type="submit"
                      className="rounded border border-neutral-800 px-2.5 py-1.5 text-xs text-neutral-400 hover:border-neutral-700 hover:text-neutral-200"
                    >
                      Archive
                    </button>
                  </form>
                ) : null}
              </>
            ) : null}
            <form action={deleteSuggestionAction}>
              <input type="hidden" name="id" value={s.id} />
              <button
                type="submit"
                onClick={(e) => {
                  if (
                    !confirm(
                      `Permanently delete category suggestion "${s.title}"? This cannot be undone.`
                    )
                  ) {
                    e.preventDefault();
                  }
                }}
                className="inline-flex items-center gap-1 rounded border border-red-900/80 bg-red-950/30 px-2.5 py-1.5 text-xs font-medium text-red-400 hover:border-red-700 hover:bg-red-950/70 hover:text-red-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </form>
          </div>
        </div>

        {approveState.message ? <Alert tone="success">{approveState.message}</Alert> : null}
        {approveState.error ? <Alert>{approveState.error}</Alert> : null}

        {approving ? (
          <form
            action={approveAction}
            className="space-y-4 rounded-lg border border-[#a855f7]/35 bg-black/70 p-4"
          >
            <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
              <span className="font-mono text-xs uppercase tracking-wider text-[#d8b4fe]">
                Approve &amp; Add to Official Awards
              </span>
              <span className="text-[11px] text-neutral-500">
                Creates an official award category and marks this suggestion Approved
              </span>
            </div>

            <input type="hidden" name="suggestion_id" value={s.id} />
            <input type="hidden" name="is_open" value={isOpen ? "true" : "false"} />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Official Category Title" name="name" defaultValue={s.title} required />

              <label className="block space-y-1.5">
                <span className="text-sm text-neutral-300">Award Group Tag</span>
                <select
                  name="group_tag"
                  defaultValue=""
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                >
                  <option value="">— Unassigned —</option>
                  {groupTags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm text-neutral-300">Description / Blurb</span>
              <textarea
                name="description"
                rows={3}
                defaultValue={s.why}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            </label>

            <Field
              label="Eligibility Rules"
              name="eligibility"
              required={false}
              defaultValue={s.discipline !== "General" ? s.discipline : ""}
              placeholder="Who is eligible to be nominated for this award?"
            />

            <label className="flex items-center gap-2 text-sm text-neutral-200">
              <input
                type="checkbox"
                checked={isOpen}
                onChange={(e) => setIsOpen(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900 accent-[#a855f7]"
              />
              Open immediately for public nominations
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApproving(false)}
                className="rounded border border-neutral-700 px-3 py-2 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                Cancel
              </button>
              <Submit pending={approvePending}>Approve &amp; Publish Category</Submit>
            </div>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

/**
 * Slide-over panel (right -> left entrance) for adding Single, Multi, or Bulk categories.
 */
function AddCategoryPanel({
  open,
  mode,
  onModeChange,
  onClose,
  bulkAction,
  bulkState,
  bulkPending,
  stdAction,
  stdState,
  stdPending,
  nextSortOrder,
  groupTags,
}: {
  open: boolean;
  mode: "single" | "multi" | "bulk";
  onModeChange: (m: "single" | "multi" | "bulk") => void;
  onClose: () => void;
  bulkAction: (payload: FormData) => void;
  bulkState: CategoryFormState;
  bulkPending: boolean;
  stdAction: (payload: FormData) => void;
  stdState: CategoryFormState;
  stdPending: boolean;
  nextSortOrder: number;
  groupTags: string[];
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Add category"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 h-dvh w-full max-w-md overflow-y-auto border-l border-neutral-800 bg-neutral-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Add Category</h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-neutral-700 px-2.5 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                Close
              </button>
            </div>

            {/* Mode switch */}
            <div className="mt-4 flex rounded-md border border-neutral-800 p-1">
              {(["single", "multi", "bulk"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onModeChange(m)}
                  className={`flex-1 rounded px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
                    mode === m ? "bg-white text-black" : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {m === "single" ? "Single" : m === "multi" ? "Multi" : "Bulk paste"}
                </button>
              ))}
            </div>

            {mode === "single" || mode === "multi" ? (
              <CategoryWizard
                key={mode}
                mode={mode}
                onDone={onClose}
                nextSortOrder={nextSortOrder}
                groupTags={groupTags}
              />
            ) : (
              <div className="mt-6 space-y-6">
                <form action={bulkAction} className="space-y-4">
                  {bulkState.message ? <Alert tone="success">{bulkState.message}</Alert> : null}
                  {bulkState.error ? <Alert>{bulkState.error}</Alert> : null}

                  <label className="block space-y-1.5">
                    <span className="text-sm text-neutral-300">Default Award Group Tag (optional)</span>
                    <select
                      name="group_tag"
                      defaultValue=""
                      className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                    >
                      <option value="">— No default group tag —</option>
                      {groupTags.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                    <span className="block text-xs text-neutral-500">
                      Applied to every pasted category below. You can change tags individually later.
                    </span>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm text-neutral-300">Category names</span>
                    <textarea
                      name="raw_names"
                      rows={8}
                      required
                      placeholder={"One per line (or comma-separated), e.g.\nBest Live Performance\nBreakout Act\nDJ of the Year"}
                      className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
                    />
                    <span className="block text-xs text-neutral-500">
                      Web URLs auto-generate from each name (words separated by hyphens). Description and eligibility are left blank — fill them in
                      from the Pending Edits list after.
                    </span>
                  </label>

                  <Submit pending={bulkPending}>Create categories</Submit>
                </form>

                <div className="border-t border-neutral-800 pt-4">
                  <p className="text-xs text-neutral-500">
                    Starting fresh? Load Denver Spotlight&apos;s 8 standard season categories in one click.
                  </p>
                  {stdState.message ? <Alert tone="success">{stdState.message}</Alert> : null}
                  {stdState.error ? <Alert>{stdState.error}</Alert> : null}
                  <form action={stdAction} className="mt-2">
                    <Submit pending={stdPending} variant="ghost">
                      Load standard categories
                    </Submit>
                  </form>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

interface CategoryDraft {
  name: string;
  group_tag: string;
  description: string;
  eligibility: string;
}

function toHyphenUrl(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface Question {
  key: keyof CategoryDraft;
  label: string;
  placeholder: string;
  required: boolean;
  type: "text" | "textarea" | "select";
  options?: readonly string[];
  hint?: string;
}

function buildWizardQuestions(groupTags: readonly string[]): Question[] {
  return [
    {
      key: "name",
      label: "Category Name",
      placeholder: "e.g. Best Live Performance",
      required: true,
      type: "text",
      hint: "The category URL is automatically generated from this name with hyphens between words.",
    },
    {
      key: "group_tag",
      label: "Award Group Tag",
      placeholder: "Select a group tag",
      required: false,
      type: "select",
      options: groupTags,
      hint: "Groups this award cleanly on /events/awards and the nomination form.",
    },
    {
      key: "description",
      label: "Description / Blurb",
      placeholder: "What does this award celebrate?",
      required: false,
      type: "textarea",
    },
    {
      key: "eligibility",
      label: "Eligibility Rules",
      placeholder: "Who is eligible to be nominated?",
      required: false,
      type: "textarea",
    },
  ];
}

function CategoryWizard({
  mode,
  onDone,
  nextSortOrder,
  groupTags,
}: {
  mode: "single" | "multi";
  onDone: () => void;
  nextSortOrder: number;
  groupTags: string[];
}) {
  const questions = buildWizardQuestions(groupTags);
  const blankDraft = (): CategoryDraft => ({
    name: "",
    group_tag: "",
    description: "",
    eligibility: "",
  });
  const [draft, setDraft] = useState<CategoryDraft>(blankDraft);
  const [step, setStep] = useState(0);
  const [addedNames, setAddedNames] = useState<string[]>([]);

  const [formState, action, pending] = useActionState<CategoryFormState, FormData>(
    async (prev, fd) => {
      const res = await createCategoryAction(prev, fd);
      if (res.message) {
        const createdName = String(fd.get("name") ?? "").trim();
        if (mode === "multi") {
          setAddedNames((list) => [...list, createdName]);
          setDraft(blankDraft());
          setStep(0);
        } else {
          onDone();
        }
      }
      return res;
    },
    {}
  );

  const q = questions[step]!;
  const isLast = step === questions.length - 1;
  const current = draft[q.key];

  return (
    <form action={action} className="mt-6">
      {formState.error ? <Alert>{formState.error}</Alert> : null}
      {mode === "multi" && addedNames.length > 0 ? (
        <Alert tone="success">Added so far: {addedNames.join(", ")}</Alert>
      ) : null}

      {/* Carry every field not on screen as a hidden input + auto-generated hyphenated URL */}
      {questions.filter((item) => item.key !== q.key).map((item) => (
        <input key={item.key} type="hidden" name={item.key} value={draft[item.key]} />
      ))}
      <input type="hidden" name="slug" value={toHyphenUrl(draft.name)} />
      <input type="hidden" name="sort_order" value={nextSortOrder} />

      <div className="mt-4">
        <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">
          Step {step + 1} / {questions.length}
        </span>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
          <div
            className="h-full bg-[#a855f7] transition-[width] duration-300"
            style={{ width: `${((step + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={q.key}
          initial={{ x: 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -24, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="mt-4"
        >
          <label className="block space-y-1.5">
            <span className="text-sm text-neutral-300">
              {q.label} {!q.required ? <span className="text-neutral-500">(optional)</span> : null}
            </span>
            {q.type === "select" ? (
              <select
                name={q.key}
                autoFocus
                value={current}
                onChange={(e) => setDraft((d) => ({ ...d, [q.key]: e.target.value }))}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
              >
                <option value="">— Unassigned —</option>
                {(q.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : q.type === "textarea" ? (
              <textarea
                name={q.key}
                rows={4}
                required={q.required}
                autoFocus
                value={current}
                onChange={(e) => setDraft((d) => ({ ...d, [q.key]: e.target.value }))}
                placeholder={q.placeholder}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            ) : (
              <input
                name={q.key}
                required={q.required}
                autoFocus
                value={current}
                onChange={(e) => setDraft((d) => ({ ...d, [q.key]: e.target.value }))}
                placeholder={q.placeholder}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
            )}
            {q.key === "name" && draft.name.trim() ? (
              <span className="block font-mono text-[11px] text-[#d8b4fe]">
                Auto URL: /awards/{toHyphenUrl(draft.name) || "category"}
              </span>
            ) : null}
            {q.hint ? <span className="block text-xs text-neutral-500">{q.hint}</span> : null}
          </label>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="rounded border border-neutral-700 px-3 py-2 text-sm text-neutral-300 disabled:opacity-30 hover:bg-neutral-800 hover:text-white"
        >
          Back
        </button>
        {isLast ? (
          <Submit pending={pending}>{mode === "multi" ? "Add & start next" : "Add category"}</Submit>
        ) : (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(questions.length - 1, s + 1))}
            disabled={q.required && !current.trim()}
            className="rounded bg-[#9333ea] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 hover:bg-[#a855f7]"
          >
            Next
          </button>
        )}
      </div>

      {mode === "multi" && addedNames.length > 0 ? (
        <div className="mt-4 border-t border-neutral-800 pt-4 text-right">
          <button
            type="button"
            onClick={onDone}
            className="text-xs text-neutral-400 underline-offset-4 hover:text-white hover:underline"
          >
            Done — close panel
          </button>
        </div>
      ) : null}
    </form>
  );
}

/** One-click publish for the "Pending Publishing" list — preserves group_tag and all current fields. */
function PublishButton({ category }: { category: CategoryItem }) {
  const [, action, pending] = useActionState<CategoryFormState, FormData>(updateCategoryAction, {});
  return (
    <form action={action} className="shrink-0">
      <input type="hidden" name="id" value={category.id} />
      <input type="hidden" name="name" value={category.name} />
      <input type="hidden" name="description" value={category.description ?? ""} />
      <input type="hidden" name="eligibility" value={category.eligibility ?? ""} />
      <input type="hidden" name="group_tag" value={category.group_tag ?? ""} />
      <input type="hidden" name="sort_order" value={category.sort_order} />
      <input type="hidden" name="is_open" value="on" />
      <Submit pending={pending} variant="ghost">
        Publish
      </Submit>
    </form>
  );
}

function CategoryRow({
  category,
  groupTags,
  isEditing,
  onToggleEdit,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: {
  category: CategoryItem;
  groupTags: string[];
  isEditing: boolean;
  onToggleEdit: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [updateState, updateAction, updatePending] = useActionState<CategoryFormState, FormData>(updateCategoryAction, {});
  const [deleteState, deleteAction, deletePending] = useActionState<CategoryFormState, FormData>(deleteCategoryAction, {});

  return (
    <Card className="transition-colors hover:border-neutral-700">
      {!isEditing ? (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {/* Drag grip + keyboard/touch reorder controls */}
            <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
              <span
                title="Drag to reorder"
                aria-hidden="true"
                className="cursor-grab rounded p-1 text-neutral-500 transition hover:bg-neutral-800 hover:text-[#d8b4fe] active:cursor-grabbing"
              >
                <GripVertical className="h-4 w-4" />
              </span>
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={onMoveUp}
                  disabled={!canMoveUp}
                  aria-label={`Move ${category.name} up`}
                  title="Move up"
                  className="rounded p-0.5 text-neutral-500 transition hover:bg-neutral-800 hover:text-white disabled:opacity-25 disabled:hover:bg-transparent"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onMoveDown}
                  disabled={!canMoveDown}
                  aria-label={`Move ${category.name} down`}
                  title="Move down"
                  className="rounded p-0.5 text-neutral-500 transition hover:bg-neutral-800 hover:text-white disabled:opacity-25 disabled:hover:bg-transparent"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-neutral-500">#{category.sort_order}</span>
                <h3 className="font-semibold text-white">{category.name}</h3>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    category.is_open
                      ? "border border-emerald-800 bg-emerald-950 text-emerald-400"
                      : "bg-neutral-800 text-neutral-400"
                  }`}
                >
                  {category.is_open ? "Open" : "Closed"}
                </span>
                {category.group_tag ? (
                  <span className="inline-flex items-center gap-1 rounded border border-[#a855f7]/40 bg-[#9333ea]/20 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#d8b4fe]">
                    <Tag className="h-2.5 w-2.5 text-[#a855f7]" />
                    {category.group_tag}
                  </span>
                ) : (
                  <span className="rounded border border-neutral-800 bg-neutral-900/70 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Untagged
                  </span>
                )}
              </div>
              {category.description ? <p className="text-sm text-neutral-300">{category.description}</p> : null}
              {category.eligibility ? (
                <p className="font-mono text-xs text-neutral-500">Eligibility: {category.eligibility}</p>
              ) : null}
              <div className="font-mono text-[11px] text-neutral-500">
                URL: <span className="text-neutral-400">/{category.slug}</span>
                {typeof category.finalist_count === "number" ? ` · Finalists: ${category.finalist_count}` : ""}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleEdit}
            className="shrink-0 rounded border border-neutral-700 px-3 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
          >
            Edit
          </button>
        </div>
      ) : (
        <form action={updateAction} className="space-y-4">
          {updateState.message ? <Alert tone="success">{updateState.message}</Alert> : null}
          {updateState.error ? <Alert>{updateState.error}</Alert> : null}
          {deleteState.error ? <Alert>{deleteState.error}</Alert> : null}

          <input type="hidden" name="id" value={category.id} />
          <Field label="Category Name" name="name" defaultValue={category.name} required />

          <label className="block space-y-1.5">
            <span className="text-sm text-neutral-300">Award Group Tag</span>
            <select
              name="group_tag"
              defaultValue={category.group_tag ?? ""}
              className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
            >
              <option value="">— Unassigned —</option>
              {groupTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
              {category.group_tag?.trim() && !groupTags.includes(category.group_tag.trim()) ? (
                <option value={category.group_tag.trim()}>
                  {category.group_tag.trim()} (custom)
                </option>
              ) : null}
            </select>
          </label>

          <Field
            label="Description"
            name="description"
            required={false}
            defaultValue={category.description ?? ""}
          />
          <Field
            label="Eligibility"
            name="eligibility"
            required={false}
            defaultValue={category.eligibility ?? ""}
          />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Display Order" name="sort_order" type="number" defaultValue={category.sort_order} />
            <div className="space-y-1.5">
              <label className="block text-sm text-neutral-300">Status</label>
              <label className="flex items-center gap-2 pt-2 text-sm text-white">
                <input
                  type="checkbox"
                  name="is_open"
                  defaultChecked={category.is_open}
                  className="rounded border-neutral-700 bg-neutral-900 accent-[#a855f7]"
                />
                Accepting Submissions
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex gap-2">
              <Submit pending={updatePending}>Save changes</Submit>
              <button
                type="button"
                onClick={onToggleEdit}
                className="rounded border border-neutral-700 px-3 py-2 text-sm text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                Cancel
              </button>
            </div>
            <button
              formAction={deleteAction}
              disabled={deletePending}
              className="text-xs text-red-400 underline-offset-4 hover:underline"
              onClick={(e) => {
                if (!confirm(`Are you sure you want to delete "${category.name}"?`)) e.preventDefault();
              }}
            >
              {deletePending ? "Deleting…" : "Delete category"}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

/**
 * Staff tab for adding, renaming, reordering, and deleting award category group tags.
 * Changes sync live to Backstage selectors, /events/awards, and /awards/nominate.
 */
function TagManagerPanel({
  tags,
  customUsedTags,
  categories,
  reorderStatus,
  reorderError,
  onMoveTag,
  onJumpToTagFilter,
}: {
  tags: string[];
  customUsedTags: string[];
  categories: CategoryItem[];
  reorderStatus: ReorderStatus;
  reorderError: string | null;
  onMoveTag: (fromIdx: number, toIdx: number) => void;
  onJumpToTagFilter: (tag: string) => void;
}) {
  const [newTagInput, setNewTagInput] = useState("");
  const [addState, addAction, addPending] = useActionState<CategoryFormState, FormData>(
    async (prev, fd) => {
      const res = await addAwardGroupTagAction(prev, fd);
      if (res.message) setNewTagInput("");
      return res;
    },
    {}
  );

  const untaggedCount = categories.filter((c) => !c.group_tag?.trim()).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
                Award Category Group Tags ({tags.length})
              </h2>
              {reorderStatus === "saving" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a855f7]/40 bg-[#a855f7]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#d8b4fe]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D50AE7]" />
                  Saving order…
                </span>
              ) : reorderStatus === "saved" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                  <Check className="h-3 w-3" />
                  Order saved
                </span>
              ) : null}
            </div>
            <p className="text-xs text-neutral-500">
              Tags control how awards are grouped and ordered across Backstage, /events/awards, and /awards/nominate.
            </p>
          </div>
        </div>

        {reorderError ? <Alert>{reorderError}</Alert> : null}

        <div className="space-y-3">
          {tags.map((tag, idx) => {
            const awardCount = categories.filter((c) => c.group_tag?.trim() === tag).length;
            const otherTags = tags.filter((t) => t !== tag);
            return (
              <div
                key={tag}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(idx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromIdx = Number(e.dataTransfer.getData("text/plain"));
                  if (Number.isInteger(fromIdx) && fromIdx !== idx) {
                    onMoveTag(fromIdx, idx);
                  }
                }}
              >
                <TagRow
                  tag={tag}
                  index={idx}
                  totalTags={tags.length}
                  awardCount={awardCount}
                  otherTags={otherTags}
                  onMoveUp={() => onMoveTag(idx, idx - 1)}
                  onMoveDown={() => onMoveTag(idx, idx + 1)}
                  onJumpToTagFilter={() => onJumpToTagFilter(tag)}
                />
              </div>
            );
          })}
        </div>

        {customUsedTags.length > 0 ? (
          <Card title="Unlisted Tags In Use" className="border-[#a855f7]/25">
            <p className="mb-3 text-xs text-neutral-400">
              These tags are currently assigned to awards but are not in your ordered tag list above. They appear after
              the ordered list on public pages until added or reassigned.
            </p>
            <ul className="space-y-2">
              {customUsedTags.map((tag) => {
                const count = categories.filter((c) => c.group_tag?.trim() === tag).length;
                return (
                  <li
                    key={tag}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950/80 px-3 py-2"
                  >
                    <span className="font-mono text-xs uppercase tracking-wider text-[#d8b4fe]">{tag}</span>
                    <button
                      type="button"
                      onClick={() => onJumpToTagFilter(tag)}
                      className="font-mono text-[11px] text-neutral-400 underline-offset-4 hover:text-white hover:underline"
                    >
                      {count} {count === 1 ? "award" : "awards"} →
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : null}
      </div>

      {/* Right Sidebar: Add New Tag & Sync Summary */}
      <div className="space-y-6">
        <Card title="Add New Tag" className="border-[#a855f7]/25 bg-neutral-950/90">
          <form action={addAction} className="space-y-4">
            {addState.message ? <Alert tone="success">{addState.message}</Alert> : null}
            {addState.error ? <Alert>{addState.error}</Alert> : null}

            <label className="block space-y-1.5">
              <span className="text-sm text-neutral-300">Group Tag Name</span>
              <input
                type="text"
                name="tag_name"
                required
                maxLength={100}
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                placeholder="e.g. PODCASTS & AUDIO"
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-[#a855f7]"
              />
              <span className="block text-xs text-neutral-500">
                Appended to the bottom of the tag order. Use the up/down arrows to reposition it anytime.
              </span>
            </label>

            <Submit pending={addPending}>
              <span className="inline-flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Add Tag
              </span>
            </Submit>
          </form>
        </Card>

        <Card title="Live Sync Overview">
          <div className="space-y-3 text-xs text-neutral-400">
            <p>
              Tag edits update immediately across all Backstage category forms,{" "}
              <span className="font-mono text-[#d8b4fe]">/events/awards</span>, and{" "}
              <span className="font-mono text-[#d8b4fe]">/awards/nominate</span>.
            </p>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#a855f7]/30 to-transparent" />
            <dl className="grid grid-cols-2 gap-3 font-mono">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-neutral-500">Active Tags</dt>
                <dd className="mt-0.5 text-lg font-bold text-white">{tags.length}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-neutral-500">Untagged Awards</dt>
                <dd className="mt-0.5 text-lg font-bold text-[#d8b4fe]">{untaggedCount}</dd>
              </div>
            </dl>
            {untaggedCount > 0 ? (
              <button
                type="button"
                onClick={() => onJumpToTagFilter(UNTAGGED_FILTER)}
                className="font-mono text-[11px] uppercase tracking-wider text-[#a855f7] hover:underline"
              >
                View untagged awards →
              </button>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}

function TagRow({
  tag,
  index,
  totalTags,
  awardCount,
  otherTags,
  onMoveUp,
  onMoveDown,
  onJumpToTagFilter,
}: {
  tag: string;
  index: number;
  totalTags: number;
  awardCount: number;
  otherTags: string[];
  onMoveUp: () => void;
  onMoveDown: () => void;
  onJumpToTagFilter: () => void;
}) {
  const [mode, setMode] = useState<"idle" | "rename" | "delete">("idle");
  const [reassignTo, setReassignTo] = useState<string>("");

  const [renameState, renameAction, renamePending] = useActionState<CategoryFormState, FormData>(
    async (prev, fd) => {
      const res = await renameAwardGroupTagAction(prev, fd);
      if (res.message) setMode("idle");
      return res;
    },
    {}
  );

  const [deleteState, deleteAction, deletePending] = useActionState<CategoryFormState, FormData>(
    async (prev, fd) => {
      const res = await deleteAwardGroupTagAction(prev, fd);
      if (res.message) setMode("idle");
      return res;
    },
    {}
  );

  const canDelete = totalTags > 1;

  return (
    <Card className="transition-colors hover:border-[#a855f7]/40">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* Move Up / Move Down buttons */}
            <div className="flex shrink-0 flex-col gap-0.5">
              <button
                type="button"
                onClick={onMoveUp}
                disabled={index === 0}
                aria-label={`Move ${tag} up`}
                title="Move up"
                className="rounded p-0.5 text-neutral-500 transition hover:bg-neutral-800 hover:text-white disabled:opacity-25 disabled:hover:bg-transparent"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveDown}
                disabled={index === totalTags - 1}
                aria-label={`Move ${tag} down`}
                title="Move down"
                className="rounded p-0.5 text-neutral-500 transition hover:bg-neutral-800 hover:text-white disabled:opacity-25 disabled:hover:bg-transparent"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-neutral-500">#{index + 1}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a855f7]/40 bg-[#9333ea]/20 px-3 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#d8b4fe]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D50AE7]" />
                  {tag}
                </span>
                {awardCount > 0 ? (
                  <button
                    type="button"
                    onClick={onJumpToTagFilter}
                    className="rounded-full border border-neutral-800 bg-neutral-900 px-2.5 py-0.5 font-mono text-[11px] text-neutral-300 transition hover:border-[#a855f7]/50 hover:text-white"
                    title="Filter official categories by this tag"
                  >
                    {awardCount} {awardCount === 1 ? "award" : "awards"}
                  </button>
                ) : (
                  <span className="rounded-full border border-neutral-900 bg-neutral-950 px-2.5 py-0.5 font-mono text-[11px] text-neutral-500">
                    0 awards
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMode((m) => (m === "rename" ? "idle" : "rename"))}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium transition ${
                mode === "rename"
                  ? "border-[#a855f7] bg-[#a855f7]/20 text-white"
                  : "border-neutral-700 text-neutral-300 hover:border-[#a855f7]/60 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <Pencil className="h-3 w-3" />
              Rename
            </button>
            <button
              type="button"
              disabled={!canDelete}
              title={canDelete ? `Delete "${tag}"` : "At least one group tag must remain"}
              onClick={() => {
                setReassignTo("");
                setMode((m) => (m === "delete" ? "idle" : "delete"));
              }}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${
                mode === "delete"
                  ? "border-red-700 bg-red-950/70 text-red-200"
                  : "border-red-900/70 bg-red-950/20 text-red-400 hover:border-red-700 hover:bg-red-950/60 hover:text-red-200"
              }`}
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          </div>
        </div>

        {renameState.message ? <Alert tone="success">{renameState.message}</Alert> : null}
        {renameState.error ? <Alert>{renameState.error}</Alert> : null}
        {deleteState.error ? <Alert>{deleteState.error}</Alert> : null}

        {mode === "rename" ? (
          <form
            action={renameAction}
            className="space-y-3 rounded-lg border border-[#a855f7]/35 bg-black/70 p-4"
          >
            <input type="hidden" name="old_name" value={tag} />
            <label className="block space-y-1.5">
              <span className="font-mono text-xs uppercase tracking-wider text-[#d8b4fe]">
                New Tag Name
              </span>
              <input
                type="text"
                name="new_name"
                required
                maxLength={100}
                defaultValue={tag}
                autoFocus
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
              />
            </label>
            <p className="text-xs text-neutral-400">
              {awardCount > 0
                ? `Renaming this tag will automatically update all ${awardCount} ${awardCount === 1 ? "award" : "awards"} currently using "${tag}".`
                : `No awards currently use "${tag}".`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMode("idle")}
                className="rounded border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                Cancel
              </button>
              <Submit pending={renamePending}>Save Rename</Submit>
            </div>
          </form>
        ) : null}

        {mode === "delete" ? (
          <form
            action={deleteAction}
            className="space-y-3 rounded-lg border border-red-900/70 bg-red-950/20 p-4"
          >
            <input type="hidden" name="tag_name" value={tag} />
            {awardCount > 0 ? (
              <>
                <p className="text-xs text-neutral-200">
                  <strong className="text-white">
                    {awardCount} {awardCount === 1 ? "award" : "awards"}
                  </strong>{" "}
                  currently {awardCount === 1 ? "uses" : "use"}{" "}
                  <span className="font-mono text-[#d8b4fe]">&ldquo;{tag}&rdquo;</span>. Choose whether to leave{" "}
                  {awardCount === 1 ? "it" : "them"} untagged or reassign to another tag before deleting:
                </p>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                    Reassign Affected Awards
                  </span>
                  <select
                    name="reassign_to"
                    value={reassignTo}
                    onChange={(e) => setReassignTo(e.target.value)}
                    className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-[#a855f7]"
                  >
                    <option value="">Leave untagged (move to Additional Categories)</option>
                    {otherTags.map((other) => (
                      <option key={other} value={other}>
                        Reassign to: {other}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <input type="hidden" name="reassign_to" value="" />
                <p className="text-xs text-neutral-300">
                  Permanently remove unused group tag{" "}
                  <span className="font-mono text-[#d8b4fe]">&ldquo;{tag}&rdquo;</span> from this season?
                </p>
              </>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMode("idle")}
                className="rounded border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletePending}
                className="inline-flex items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deletePending
                  ? "Deleting…"
                  : awardCount > 0 && reassignTo
                    ? "Delete & Reassign"
                    : "Confirm Delete"}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </Card>
  );
}
