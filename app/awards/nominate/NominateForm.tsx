"use client";

import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { submitPublicNominationAction } from "@/lib/actions/nominations";
import { groupCategoriesByTag } from "@/lib/awards-tags";
import DenverSpotlightReceipt, { type LedgerTransaction } from "@/components/awards/DenverSpotlightReceipt";
import SilkWaves from "@/components/ui/silk-waves";
import ClickStack, { type ClickStackHandle } from "@/components/react-bits/click-stack";
import StepStatusBar from "@/components/ui/StepStatusBar";

const DISCIPLINES = [
  "Music & Sound",
  "Visual Art",
  "Film & Video",
  "Dance & Movement",
  "Culinary & Hospitality",
  "Nightlife & Culture",
  "Community Leadership",
  "Fashion & Style",
  "Other Creative Discipline",
];

interface CategoryOption {
  id: string;
  name: string;
  description: string | null;
  group_tag?: string | null;
}

const STEP_TITLES = ["Who Are You Submitting?", "Categories (Up to 10)", "Your Contact Information"];
const MAX_CATEGORIES = 10;
const MIN_CARD_HEIGHT = 420;

export default function NominateForm({
  categories,
  groupTags,
}: {
  categories: CategoryOption[];
  groupTags?: string[];
}) {
  const [state, formAction, isPending] = useActionState(submitPublicNominationAction, {});
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const groupedCategories = useMemo(
    () => groupCategoriesByTag(categories, groupTags),
    [categories, groupTags],
  );
  // Accordion state: first tag auto-opens; completed sections auto-close & auto-open the next section
  const [openTags, setOpenTags] = useState<string[]>(() =>
    groupedCategories[0] ? [groupedCategories[0].tag] : [],
  );
  const [completedTags, setCompletedTags] = useState<string[]>([]);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const [formDataSnapshot, setFormDataSnapshot] = useState<{
    candidateName: string;
    discipline: string;
    nominatorEmail: string;
  }>({ candidateName: "", discipline: "", nominatorEmail: "" });

  // Wizard: 3 cards (the former 3 sections), stacked and navigated via
  // ClickStack rather than one long scrolling page.
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [cardHeight, setCardHeight] = useState<number>(MIN_CARD_HEIGHT);
  const stackRef = useRef<ClickStackHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const measure = useCallback((idx: number) => {
    const el = cardRefs.current[idx];
    if (el) setCardHeight(Math.max(MIN_CARD_HEIGHT, el.scrollHeight));
  }, []);

  // Re-measure the active card after layout settles and whenever accordions expand/collapse.
  useEffect(() => {
    measure(step);
    const raf = window.requestAnimationFrame(() => measure(step));
    const onResize = () => measure(step);
    window.addEventListener("resize", onResize);

    const activeEl = cardRefs.current[step];
    let ro: ResizeObserver | null = null;
    if (activeEl && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => measure(step));
      ro.observe(activeEl);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [step, categories.length, openTags, measure]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const advanceToNextTag = useCallback(
    (currentTag: string) => {
      setCompletedTags((prev) => (prev.includes(currentTag) ? prev : [...prev, currentTag]));
      const currentIdx = groupedCategories.findIndex((g) => g.tag === currentTag);
      const nextGroup =
        groupedCategories
          .slice(currentIdx + 1)
          .find((g) => !completedTags.includes(g.tag)) ??
        groupedCategories[currentIdx + 1];

      setOpenTags((prev) => {
        const withoutCurrent = prev.filter((t) => t !== currentTag);
        if (nextGroup && !withoutCurrent.includes(nextGroup.tag)) {
          return [...withoutCurrent, nextGroup.tag];
        }
        return withoutCurrent;
      });
    },
    [groupedCategories, completedTags],
  );

  const toggleAccordionTag = (tag: string) => {
    setOpenTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const toggleCategory = (id: string, groupTag: string) => {
    setSelectedCategories((prev) => {
      if (!prev.includes(id) && prev.length >= MAX_CATEGORIES) {
        setStepError(`You can select up to ${MAX_CATEGORIES} categories per submission.`);
        return prev;
      }
      setStepError(null);
      const next = prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id];
      const group = groupedCategories.find((g) => g.tag === groupTag);
      if (group && group.items.length > 0) {
        const allCheckedInSection = group.items.every((item) => next.includes(item.id));
        if (allCheckedInSection) {
          if (autoAdvanceTimerRef.current !== null) {
            window.clearTimeout(autoAdvanceTimerRef.current);
          }
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            advanceToNextTag(groupTag);
            autoAdvanceTimerRef.current = null;
          }, 360);
        }
      }
      return next;
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const fd = new FormData(e.currentTarget);
    setFormDataSnapshot({
      candidateName: String(fd.get("candidate_name") ?? ""),
      discipline: String(fd.get("discipline") ?? ""),
      nominatorEmail: String(fd.get("nominator_email") ?? ""),
    });
  };

  // Step 1's required fields can end up stacked behind another card, where
  // native HTML validation can't usefully focus them — so Next checks them
  // by hand instead of relying on the `required` attribute.
  const validateStep = (idx: number): string | null => {
    if (!formRef.current) return null;
    const fd = new FormData(formRef.current);
    if (idx === 0) {
      if (!String(fd.get("candidate_name") ?? "").trim()) return "Enter the artist, creator, or project's name.";
      if (!String(fd.get("discipline") ?? "").trim()) return "Select a primary discipline.";
      if (!String(fd.get("city") ?? "").trim()) return "Enter their city or neighborhood.";
      if (!String(fd.get("website") ?? "").trim()) return 'Enter a website or portfolio link (or "N/A" if not applicable).';
      const igVal = String(fd.get("instagram") ?? "").trim();
      const igNorm = igVal.toLowerCase();
      if (!igVal || igNorm === "n/a" || igNorm === "na" || igNorm === "none") {
        return "A valid Instagram handle is required (e.g. @yourhandle).";
      }
      if (!String(fd.get("music_video") ?? "").trim()) return 'Enter a music video or live reel link (or "N/A" if not applicable).';
      if (!String(fd.get("epk") ?? "").trim()) return 'Enter an EPK or press kit link (or "N/A" if not applicable).';
      if (!String(fd.get("bio") ?? "").trim()) return "Enter the artist bio and background.";
    }
    return null;
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    stackRef.current?.next();
  };

  const goBack = () => {
    setStepError(null);
    stackRef.current?.prev();
  };

  if (state.message) {
    const transaction: LedgerTransaction = {
      id: state.nominationId ?? "nom-submission",
      type: "nomination",
      title: formDataSnapshot.candidateName || "Artist Submission",
      details: `${formDataSnapshot.discipline || "Creative"} · ${selectedCategories.length || 1} ${selectedCategories.length === 1 ? "category" : "categories"} selected`,
      timestamp: new Date().toISOString(),
      categoryCount: selectedCategories.length || 1,
      maxCategories: MAX_CATEGORIES,
    };

    return (
      <div className="rounded-card border border-emerald-500/40 bg-black/80 p-6 sm:p-10 backdrop-blur-md">
        <div className="mx-auto mb-6 text-center max-w-lg">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-950/60 text-emerald-400">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-heading text-2xl font-bold text-white">Submission Successfully Recorded</h2>
          <p className="mt-2 text-sm text-zinc-300">{state.message}</p>
        </div>

        {/* Denver Spotlight Interactive Thermal Receipt Printer & Ledger */}
        <DenverSpotlightReceipt
          currentTransaction={transaction}
          recipientEmail={formDataSnapshot.nominatorEmail}
          token={state.token}
        />

        <div className="mt-10 flex flex-wrap justify-center gap-4 border-t border-white/10 pt-6">
          <button
            onClick={() => window.location.reload()}
            className="rounded-button border border-[#a855f7]/40 bg-[#a855f7]/10 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#a855f7] transition-colors hover:bg-[#a855f7]/20"
          >
            Submit Another Entry
          </button>
          <Link
            href="/"
            className="rounded-button border border-white/20 bg-white/5 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-white/10"
          >
            Return to Awards Home
          </Link>
        </div>
      </div>
    );
  }

  const isLast = step === STEP_TITLES.length - 1;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleFormSubmit}
      onKeyDown={(e) => {
        const tag = (e.target as HTMLElement).tagName;
        if (e.key === "Enter" && !isLast && tag !== "TEXTAREA") {
          e.preventDefault();
          goNext();
        }
      }}
      className="space-y-6"
    >
      {state.error && (
        <div className="rounded-card border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
          {state.error}
        </div>
      )}

      <StepStatusBar step={step + 1} total={STEP_TITLES.length} title={STEP_TITLES[step]!} />

      <div className="relative" style={{ height: cardHeight, transition: "height 300ms ease" }}>
        <ClickStack
          ref={stackRef}
          clickToAdvance={false}
          visibleCount={1}
          spreadX={0}
          spreadY={0}
          depthScale={0}
          depthOpacity={1}
          cardColor="transparent"
          cardClassName="overflow-hidden"
          shadowBlur={0}
          shadowOpacity={0}
          borderRadius={16}
          cardWidth="100%"
          cardHeight="100%"
          onFrontChange={(idx) => {
            setStep(idx);
            setStepError(null);
          }}
          items={[
            // SECTION 1: THE NOMINEE
            <div
              key="nominee"
              className={`relative h-full rounded-card border border-white/15 bg-[#07070b] ${
                step === 0 ? "overflow-y-auto" : "overflow-hidden"
              }`}
            >
              <div
                className={`pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card transition-opacity duration-200 ${
                  step === 0 ? "opacity-100" : "opacity-0"
                }`}
              >
                <SilkWaves opacity={0.44} speed={0.8} scale={2.2} />
              </div>
              <div
                ref={(el) => {
                  cardRefs.current[0] = el;
                }}
                aria-hidden={step !== 0}
                className={`relative z-10 p-6 transition-opacity duration-200 sm:p-8 ${
                  step === 0 ? "opacity-100" : "pointer-events-none select-none opacity-0"
                }`}
              >
                <p className="text-sm text-zinc-400">
                  Submit yourself, a collaborator, a community hero, or an artist you admire.
                </p>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Artist / Creator / Project Name <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="candidate_name"
                      placeholder="e.g. Maya Lin, Neon Grove, or Yourself"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Primary Discipline <span className="text-[#a855f7]">*</span>
                    </label>
                    <select
                      name="discipline"
                      defaultValue=""
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    >
                      <option value="" disabled>Select discipline...</option>
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d} className="bg-zinc-900 text-white">
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      City / Neighborhood <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="city"
                      placeholder="Denver, RiNo, Five Points, Aurora..."
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Website / Portfolio Link <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="website"
                      placeholder="https://... or N/A"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                    <span className="mt-1 block text-[11px] text-zinc-500">
                      Website or portfolio URL — enter &quot;N/A&quot; if not applicable
                    </span>
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Instagram Handle <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="instagram"
                      required
                      placeholder="@handle"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                    <span className="mt-1 block text-[11px] text-zinc-500">
                      Required — enter an active Instagram @handle or profile link
                    </span>
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Music Video / Live Reel Link <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="music_video"
                      placeholder="https://youtube.com/... or N/A"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                    <span className="mt-1 block text-[11px] text-zinc-500">
                      YouTube, Vimeo, or video reel URL — enter &quot;N/A&quot; if not applicable
                    </span>
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      EPK / Press Kit Link <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="epk"
                      placeholder="https://drive.google.com/... or N/A"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                    <span className="mt-1 block text-[11px] text-zinc-500">
                      Electronic Press Kit, Google Drive, or Notion URL — enter &quot;N/A&quot; if not applicable
                    </span>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Artist Bio &amp; Background <span className="text-[#a855f7]">*</span>
                    </label>
                    <textarea
                      name="bio"
                      rows={4}
                      placeholder="Tell us about their story, creative practice, and impact in Denver (2-4 sentences)..."
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                  </div>
                </div>
              </div>
            </div>,

            // SECTION 2: CATEGORY SELECTION
            <div
              key="categories"
              className={`relative h-full rounded-card border border-white/15 bg-[#07070b] ${
                step === 1 ? "overflow-y-auto" : "overflow-hidden"
              }`}
            >
              <div
                className={`pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card transition-opacity duration-200 ${
                  step === 1 ? "opacity-100" : "opacity-0"
                }`}
              >
                <SilkWaves opacity={0.45} speed={0.9} scale={2} />
              </div>
              <div
                ref={(el) => {
                  cardRefs.current[1] = el;
                }}
                aria-hidden={step !== 1}
                className={`relative z-10 p-6 transition-opacity duration-200 sm:p-8 ${
                  step === 1 ? "opacity-100" : "pointer-events-none select-none opacity-0"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-zinc-400">
                    Select up to {MAX_CATEGORIES} categories. Complete a section to auto-advance to the next, or open any tag below.
                  </p>
                  {groupedCategories.length > 1 ? (
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-[#a855f7]/40 bg-[#a855f7]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#d8b4fe]">
                        {selectedCategories.length} / {MAX_CATEGORIES} selected
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenTags(
                            openTags.length === groupedCategories.length
                              ? []
                              : groupedCategories.map((g) => g.tag),
                          )
                        }
                        className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-300 transition hover:border-[#a855f7] hover:text-white"
                      >
                        {openTags.length === groupedCategories.length ? "Collapse All" : "Expand All"}
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Hidden inputs guarantee every selected category submits even when its accordion is collapsed */}
                {selectedCategories.map((id) => (
                  <input key={`selected-${id}`} type="hidden" name="category_ids" value={id} />
                ))}

                {groupedCategories.length > 0 ? (
                  <div className="mt-6 space-y-3">
                    {groupedCategories.map((group, groupIdx) => {
                      const isOpen = openTags.includes(group.tag);
                      const selectedInGroup = group.items.filter((c) =>
                        selectedCategories.includes(c.id),
                      ).length;
                      const allFilledInGroup =
                        group.items.length > 0 && selectedInGroup === group.items.length;
                      const isDone = allFilledInGroup || completedTags.includes(group.tag);
                      const hasNextSection = groupIdx < groupedCategories.length - 1;

                      return (
                        <div
                          key={group.tag}
                          className={`overflow-hidden rounded-xl border transition-colors ${
                            isOpen
                              ? "border-[#a855f7]/60 bg-black/75 shadow-[0_0_24px_rgba(168,85,247,0.14)]"
                              : isDone || selectedInGroup > 0
                                ? "border-[#a855f7]/35 bg-purple-950/15"
                                : "border-white/10 bg-black/50"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleAccordionTag(group.tag)}
                            aria-expanded={isOpen}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                                  isDone
                                    ? "bg-[#D50AE7] text-white"
                                    : isOpen
                                      ? "border border-[#a855f7] bg-[#a855f7]/25 text-[#d8b4fe]"
                                      : "border border-white/15 bg-white/5 text-zinc-400"
                                }`}
                              >
                                {isDone ? <Check className="h-3.5 w-3.5" /> : groupIdx + 1}
                              </span>
                              <div className="min-w-0">
                                <h3 className="truncate font-mono text-xs font-semibold uppercase tracking-wider text-white sm:tracking-widest">
                                  {group.tag}
                                </h3>
                                <p className="font-mono text-[10px] text-zinc-500">
                                  {group.items.length}{" "}
                                  {group.items.length === 1 ? "category" : "categories"}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {selectedInGroup > 0 ? (
                                <span className="rounded-full border border-[#D50AE7]/50 bg-[#D50AE7]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#d8b4fe] sm:px-2.5">
                                  {selectedInGroup}/{group.items.length}
                                  <span className="hidden sm:inline"> selected</span>
                                </span>
                              ) : isDone ? (
                                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-zinc-400">
                                  Reviewed
                                </span>
                              ) : null}
                              <ChevronDown
                                className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
                                  isOpen ? "rotate-180 text-[#d8b4fe]" : ""
                                }`}
                              />
                            </div>
                          </button>

                          {isOpen ? (
                            <div className="border-t border-white/10 p-4 space-y-4">
                              <div className="grid gap-3 sm:grid-cols-2">
                                {group.items.map((c) => {
                                  const checked = selectedCategories.includes(c.id);
                                  return (
                                    <label
                                      key={c.id}
                                      className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors ${
                                        checked
                                          ? "border-[#a855f7] bg-[#a855f7]/15 text-white"
                                          : "border-white/10 bg-black/60 text-zinc-300 hover:border-[#a855f7]/40"
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleCategory(c.id, group.tag)}
                                        className="mt-1 h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-[#a855f7] focus:ring-[#a855f7]"
                                      />
                                      <div>
                                        <span className="block font-medium text-white">{c.name}</span>
                                        {c.description && (
                                          <span className="mt-1 block text-xs text-zinc-400">
                                            {c.description}
                                          </span>
                                        )}
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                                  {allFilledInGroup
                                    ? "All categories in this section selected"
                                    : selectedInGroup > 0
                                      ? `${selectedInGroup} selected in ${group.tag}`
                                      : "Select any that apply, or continue to the next tag"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => advanceToNextTag(group.tag)}
                                  className="cursor-pointer rounded-full border border-[#a855f7]/60 bg-[#9333ea]/25 px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#d8b4fe] transition hover:bg-[#9333ea]/50 hover:text-white"
                                >
                                  {hasNextSection
                                    ? selectedInGroup > 0
                                      ? "Done — Next Section →"
                                      : "Skip to Next Section →"
                                    : "Done with Section ✓"}
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-6 rounded border border-dashed border-white/15 p-6 text-center text-zinc-400">
                    <p>The committee is reviewing categories. You can submit now and categories will be assigned during review.</p>
                  </div>
                )}

                <div className="mt-6">
                  <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                    Why Should They Win? (Public Statement / Note)
                  </label>
                  <textarea
                    name="public_note"
                    rows={3}
                    placeholder="What makes their work standout this year? Highlight specific milestones, shows, or community contributions..."
                    className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                  />
                </div>
              </div>
            </div>,

            // SECTION 3: NOMINATOR IDENTITY
            <div
              key="contact"
              className={`relative h-full rounded-card border border-white/15 bg-[#07070b] ${
                step === 2 ? "overflow-y-auto" : "overflow-hidden"
              }`}
            >
              <div
                className={`pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card transition-opacity duration-200 ${
                  step === 2 ? "opacity-100" : "opacity-0"
                }`}
              >
                <SilkWaves opacity={0.44} speed={0.8} scale={2.2} />
              </div>
              <div
                ref={(el) => {
                  cardRefs.current[2] = el;
                }}
                aria-hidden={step !== 2}
                className={`relative z-10 p-6 transition-opacity duration-200 sm:p-8 ${
                  step === 2 ? "opacity-100" : "pointer-events-none select-none opacity-0"
                }`}
              >
                <p className="text-sm text-zinc-400">
                  We will send a confirmation receipt with your editable creator profile link and updates regarding this submission.
                </p>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Your Name
                    </label>
                    <input
                      type="text"
                      name="nominator_name"
                      placeholder="Your full name"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                      Your Email Address <span className="text-[#a855f7]">*</span>
                    </label>
                    <input
                      type="email"
                      name="nominator_email"
                      required
                      placeholder="you@example.com"
                      className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                    />
                  </div>
                </div>
              </div>
            </div>,
          ]}
        />
      </div>

      {stepError && (
        <p className="text-sm text-red-300" role="alert">
          {stepError}
        </p>
      )}

      {/* NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {step > 0 ? (
            <button
              type="button"
              onClick={goBack}
              className="rounded-button border border-white/15 px-4 py-3 font-mono text-xs uppercase tracking-wider text-zinc-300 transition-colors hover:text-white sm:px-6"
            >
              ← Back
            </button>
          ) : (
            <Link
              href="/"
              className="inline-block rounded-button border border-white/15 px-4 py-3 font-mono text-xs uppercase tracking-wider text-zinc-300 transition-colors hover:text-white sm:px-6"
            >
              Cancel
            </Link>
          )}
        </div>

        {isLast ? (
          <button
            type="submit"
            disabled={isPending}
            className="rounded-button border border-[#a855f7] bg-[#a855f7] px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-black font-semibold shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all hover:bg-[#a855f7]/90 disabled:opacity-50 sm:px-8"
          >
            {isPending ? "Submitting..." : "Complete Submission →"}
          </button>
        ) : (
          <button
            type="button"
            onClick={goNext}
            className="rounded-button border border-[#a855f7] bg-[#a855f7] px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-black font-semibold shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all hover:bg-[#a855f7]/90 sm:px-8"
          >
            Next →
          </button>
        )}
      </div>
    </form>
  );
}
