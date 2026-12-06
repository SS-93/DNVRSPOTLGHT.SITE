"use client";

import { useActionState, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
  archiveSuggestionAction,
  bulkCreateCategoriesAction,
  loadStandardCategoriesAction,
  type CategoryFormState,
} from "@/lib/actions/categories";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  eligibility: string | null;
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
}: {
  seasonName: string;
  categories: CategoryItem[];
  suggestions?: CategorySuggestionItem[];
}) {
  const [createState, createAction, createPending] = useActionState<CategoryFormState, FormData>(createCategoryAction, {});
  const [bulkState, bulkAction, bulkPending] = useActionState<CategoryFormState, FormData>(bulkCreateCategoriesAction, {});
  const [stdState, stdAction, stdPending] = useActionState<CategoryFormState, FormData>(loadStandardCategoriesAction, {});
  const [editingId, setEditingId] = useState<string | null>(null);

  // Tab: default to suggestions if categories is empty but suggestions exist
  const [tab, setTab] = useState<"official" | "suggestions">(
    categories.length === 0 && suggestions.length > 0 ? "suggestions" : "official"
  );

  // Pre-fill state for adding a category from a suggestion
  const [prefillName, setPrefillName] = useState("");
  const [prefillDesc, setPrefillDesc] = useState("");
  const [prefillElig, setPrefillElig] = useState("");

  // Slide-over "Add Category" panel: one-at-a-time wizard (single/multi) or bulk paste.
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<"single" | "multi" | "bulk">("single");

  // Bulk-paste still closes itself on success — it's a one-shot action, not
  // a wizard with its own "done" step.
  useEffect(() => {
    if (bulkState.message) setPanelOpen(false);
  }, [bulkState.message]);

  const openAddPanel = (mode: "single" | "multi" | "bulk" = "single") => {
    setPanelMode(mode);
    setPanelOpen(true);
  };

  const handleAdopt = (s: CategorySuggestionItem) => {
    setPrefillName(s.title);
    setPrefillDesc(s.why);
    setPrefillElig(s.discipline);
    setTab("official");
    openAddPanel("single");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Categories missing a description or eligibility rule — the stuff staff
  // forget to fill in when they're in a hurry (e.g. after a bulk add).
  const pendingEdits = categories.filter((c) => !c.description?.trim() || !c.eligibility?.trim());
  // Created but not yet open to the public — a separate, real distinction
  // (`is_open`), not just a missing-field heuristic.
  const pendingPublishing = categories.filter((c) => !c.is_open);

  const focusCategory = (id: string) => {
    setEditingId(id);
    document.getElementById(`category-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Categories</h1>
          <p className="text-sm text-neutral-400">
            Manage award categories and review community suggestions for <strong className="text-white">{seasonName}</strong>.
          </p>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">Official Categories</span>
            <p className="font-mono text-2xl font-bold text-white">{categories.length}</p>
          </div>
          <div className="border-l border-neutral-800 pl-6">
            <span className="font-mono text-xs uppercase tracking-wider text-purple-400">Community Suggestions</span>
            <p className="font-mono text-2xl font-bold text-purple-400">{suggestions.length}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-neutral-800">
        <button
          type="button"
          onClick={() => setTab("official")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "official"
              ? "border-purple-500 text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Official Categories ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("suggestions")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab === "suggestions"
              ? "border-purple-500 text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          Community Suggestions ({suggestions.length})
        </button>
      </div>

      {tab === "suggestions" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">
              Community Category Suggestions
            </h2>
            <span className="text-xs text-neutral-500">
              Submissions received from the public /awards/suggest page
            </span>
          </div>

          {suggestions.length === 0 ? (
            <Card>
              <div className="py-8 text-center text-neutral-400">
                No community category suggestions have been submitted yet.
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {suggestions.map((s) => (
                <Card key={s.id} className="border-neutral-800/80">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-white">{s.title}</h3>
                        <span className="rounded bg-purple-950/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-purple-300 border border-purple-800/60">
                          {s.discipline}
                        </span>
                        {s.status === "archived" ? (
                          <span className="rounded bg-neutral-900 px-2 py-0.5 text-[10px] text-neutral-500 uppercase">
                            Archived
                          </span>
                        ) : null}
                      </div>

                      <div className="text-sm text-neutral-300">
                        <strong className="text-xs font-mono uppercase tracking-wider text-neutral-500 block mb-0.5">Rationale:</strong>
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

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdopt(s)}
                        className="rounded bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
                      >
                        Adopt Category
                      </button>
                      <form action={archiveSuggestionAction}>
                        <input type="hidden" name="id" value={s.id} />
                        <button
                          type="submit"
                          className="rounded border border-neutral-800 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-neutral-300"
                        >
                          Archive
                        </button>
                      </form>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Existing Categories List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">Active Categories</h2>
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
                  className="rounded bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
                >
                  + Add category
                </button>
              </div>
            </div>

            {categories.length === 0 ? (
              <Card>
                <div className="py-8 text-center">
                  <p className="text-neutral-400">No official categories have been created yet.</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Use "+ Add category" above, or adopt one from the Community Suggestions tab.
                  </p>
                </div>
              </Card>
            ) : (
              categories.map((c) => (
                <div key={c.id} id={`category-${c.id}`}>
                  <CategoryRow
                    category={c}
                    isEditing={editingId === c.id}
                    onToggleEdit={() => setEditingId(editingId === c.id ? null : c.id)}
                  />
                </div>
              ))
            )}
          </div>

          {/* Monitoring — lives where the Add form used to sit, now that
              Add is a slide-over panel. Two real, separate states: missing
              detail vs. created-but-not-open-to-the-public. */}
          <div className="space-y-6">
            <Card title="Pending Edits">
              {pendingEdits.length === 0 ? (
                <p className="text-sm text-neutral-400">
                  {categories.length === 0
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
                      <li key={c.id} className="flex items-start justify-between gap-3 border-b border-neutral-800/80 pb-3 last:border-0 last:pb-0">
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
                  {categories.length === 0
                    ? "Nothing to check yet."
                    : "Every category is open to the public."}
                </p>
              ) : (
                <ul className="space-y-3">
                  {pendingPublishing.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 border-b border-neutral-800/80 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium text-white">{c.name}</p>
                        <p className="font-mono text-[11px] text-neutral-500">Created, not yet accepting submissions</p>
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
        createAction={createAction}
        createState={createState}
        createPending={createPending}
        bulkAction={bulkAction}
        bulkState={bulkState}
        bulkPending={bulkPending}
        stdAction={stdAction}
        stdState={stdState}
        stdPending={stdPending}
        prefillName={prefillName}
        prefillDesc={prefillDesc}
        prefillElig={prefillElig}
        nextSortOrder={categories.length + 1}
      />
    </div>
  );
}

/**
 * Slide-over panel (right → left entrance) replacing the old always-visible
 * "Add New Category" column. Holds both the single-category form and the
 * bulk-paste form behind a small mode switch, so there's one place to add
 * categories instead of two separate UIs.
 */
function AddCategoryPanel({
  open,
  mode,
  onModeChange,
  onClose,
  createAction,
  createState,
  createPending,
  bulkAction,
  bulkState,
  bulkPending,
  stdAction,
  stdState,
  stdPending,
  prefillName,
  prefillDesc,
  prefillElig,
  nextSortOrder,
}: {
  open: boolean;
  mode: "single" | "multi" | "bulk";
  onModeChange: (m: "single" | "multi" | "bulk") => void;
  onClose: () => void;
  createAction: (payload: FormData) => void;
  createState: CategoryFormState;
  createPending: boolean;
  bulkAction: (payload: FormData) => void;
  bulkState: CategoryFormState;
  bulkPending: boolean;
  stdAction: (payload: FormData) => void;
  stdState: CategoryFormState;
  stdPending: boolean;
  prefillName: string;
  prefillDesc: string;
  prefillElig: string;
  nextSortOrder: number;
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
                action={createAction}
                pending={createPending}
                formState={createState}
                onDone={onClose}
                prefillName={prefillName}
                prefillDesc={prefillDesc}
                prefillElig={prefillElig}
                nextSortOrder={nextSortOrder}
              />
            ) : (
              <div className="mt-6 space-y-6">
                <form action={bulkAction} className="space-y-4">
                  {bulkState.message ? <Alert tone="success">{bulkState.message}</Alert> : null}
                  {bulkState.error ? <Alert>{bulkState.error}</Alert> : null}

                  <label className="block space-y-1.5">
                    <span className="text-sm text-neutral-300">Category names</span>
                    <textarea
                      name="raw_names"
                      rows={8}
                      required
                      placeholder={"One per line (or comma-separated), e.g.\nBest Live Performance\nBreakout Act\nDJ of the Year"}
                      className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-neutral-400"
                    />
                    <span className="block text-xs text-neutral-500">
                      Slugs auto-generate from each name. Description and eligibility are left blank — fill them in
                      from the Needs Attention list after.
                    </span>
                  </label>

                  <Submit pending={bulkPending}>Create categories</Submit>
                </form>

                <div className="border-t border-neutral-800 pt-4">
                  <p className="text-xs text-neutral-500">
                    Starting fresh? Load Denver Spotlight's 8 standard season categories in one click.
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
  slug: string;
  description: string;
  eligibility: string;
}

interface Question {
  key: keyof CategoryDraft;
  label: string;
  placeholder: string;
  required: boolean;
  type: "text" | "textarea";
  hint?: string;
}

const QUESTIONS: Question[] = [
  { key: "name", label: "Category Name", placeholder: "e.g. Best Live Performance", required: true, type: "text" },
  {
    key: "slug",
    label: "URL",
    placeholder: "e.g. best-live-performance",
    required: false,
    type: "text",
    hint: "Leave blank to auto-generate from the name.",
  },
  { key: "description", label: "Description / Blurb", placeholder: "What does this award celebrate?", required: false, type: "textarea" },
  { key: "eligibility", label: "Eligibility Rules", placeholder: "Who is eligible to be nominated?", required: false, type: "textarea" },
];

/**
 * One question per screen, sliding in from the right as you advance — the
 * same form as before, just asked a step at a time instead of all at once.
 * "Single" ends the flow (and closes the panel) after one category; "Multi"
 * loops back to a blank step 1 so staff can keep adding without reopening
 * the panel each time.
 */
function CategoryWizard({
  mode,
  action,
  pending,
  formState,
  onDone,
  prefillName,
  prefillDesc,
  prefillElig,
  nextSortOrder,
}: {
  mode: "single" | "multi";
  action: (payload: FormData) => void;
  pending: boolean;
  formState: CategoryFormState;
  onDone: () => void;
  prefillName: string;
  prefillDesc: string;
  prefillElig: string;
  nextSortOrder: number;
}) {
  const blankDraft = (): CategoryDraft => ({ name: prefillName, slug: "", description: prefillDesc, eligibility: prefillElig });
  const [draft, setDraft] = useState<CategoryDraft>(blankDraft);
  const [step, setStep] = useState(0);
  const [addedNames, setAddedNames] = useState<string[]>([]);

  useEffect(() => {
    if (!formState.message) return;
    if (mode === "multi") {
      setAddedNames((prev) => [...prev, draft.name]);
      setDraft(blankDraft());
      setStep(0);
    } else {
      onDone();
    }
    // Only re-run when a new success message arrives from the server action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formState.message]);

  const q = QUESTIONS[step]!;
  const isLast = step === QUESTIONS.length - 1;
  const current = draft[q.key];

  return (
    <form action={action} className="mt-6">
      {formState.error ? <Alert>{formState.error}</Alert> : null}
      {mode === "multi" && addedNames.length > 0 ? (
        <Alert tone="success">Added so far: {addedNames.join(", ")}</Alert>
      ) : null}

      {/* Every field except the one on screen rides along as a hidden input,
          so the final submit always carries the full draft. */}
      {QUESTIONS.filter((item) => item.key !== q.key).map((item) => (
        <input key={item.key} type="hidden" name={item.key} value={draft[item.key]} />
      ))}
      <input type="hidden" name="sort_order" value={nextSortOrder} />

      <div className="mt-4">
        <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">
          Step {step + 1} / {QUESTIONS.length}
        </span>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
          <div
            className="h-full bg-purple-500 transition-[width] duration-300"
            style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }}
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
            {q.type === "textarea" ? (
              <textarea
                name={q.key}
                rows={4}
                required={q.required}
                autoFocus
                value={current}
                onChange={(e) => setDraft((d) => ({ ...d, [q.key]: e.target.value }))}
                placeholder={q.placeholder}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-neutral-400"
              />
            ) : (
              <input
                name={q.key}
                required={q.required}
                autoFocus
                value={current}
                onChange={(e) => setDraft((d) => ({ ...d, [q.key]: e.target.value }))}
                placeholder={q.placeholder}
                className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white outline-none placeholder:text-neutral-500 focus:border-neutral-400"
              />
            )}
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
            onClick={() => setStep((s) => Math.min(QUESTIONS.length - 1, s + 1))}
            disabled={q.required && !current.trim()}
            className="rounded bg-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 hover:bg-purple-500"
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

/** One-click publish for the "Pending Publishing" list — resubmits the
 *  category's current fields with `is_open` flipped on, no full edit form. */
function PublishButton({ category }: { category: CategoryItem }) {
  const [, action, pending] = useActionState<CategoryFormState, FormData>(updateCategoryAction, {});
  return (
    <form action={action} className="shrink-0">
      <input type="hidden" name="id" value={category.id} />
      <input type="hidden" name="name" value={category.name} />
      <input type="hidden" name="description" value={category.description ?? ""} />
      <input type="hidden" name="eligibility" value={category.eligibility ?? ""} />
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
  isEditing,
  onToggleEdit,
}: {
  category: CategoryItem;
  isEditing: boolean;
  onToggleEdit: () => void;
}) {
  const [updateState, updateAction, updatePending] = useActionState<CategoryFormState, FormData>(updateCategoryAction, {});
  const [deleteState, deleteAction, deletePending] = useActionState<CategoryFormState, FormData>(deleteCategoryAction, {});

  return (
    <Card>
      {!isEditing ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-neutral-500">#{category.sort_order}</span>
              <h3 className="font-semibold text-white">{category.name}</h3>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase font-semibold tracking-wider ${
                  category.is_open ? "bg-emerald-950 text-emerald-400 border border-emerald-800" : "bg-neutral-800 text-neutral-400"
                }`}
              >
                {category.is_open ? "Open" : "Closed"}
              </span>
            </div>
            {category.description ? <p className="text-sm text-neutral-300">{category.description}</p> : null}
            {category.eligibility ? (
              <p className="font-mono text-xs text-neutral-500">Eligibility: {category.eligibility}</p>
            ) : null}
            <div className="font-mono text-[11px] text-neutral-500">
              Slug: <span className="text-neutral-400">{category.slug}</span>
              {typeof category.finalist_count === "number" ? ` · Finalists: ${category.finalist_count}` : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleEdit}
            className="rounded border border-neutral-700 px-3 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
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
          <Field label="Description" name="description" defaultValue={category.description ?? ""} />
          <Field label="Eligibility" name="eligibility" defaultValue={category.eligibility ?? ""} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Display Order" name="sort_order" type="number" defaultValue={category.sort_order} />
            <div className="space-y-1.5">
              <label className="block text-sm text-neutral-300">Status</label>
              <label className="flex items-center gap-2 pt-2 text-sm text-white">
                <input
                  type="checkbox"
                  name="is_open"
                  defaultChecked={category.is_open}
                  className="rounded border-neutral-700 bg-neutral-900"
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
