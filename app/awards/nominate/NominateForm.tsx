"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { submitPublicNominationAction } from "@/lib/actions/nominations";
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
}

const STEP_TITLES = ["Who Are You Nominating?", "Categories", "Your Contact Information"];
const MIN_CARD_HEIGHT = 420;

export default function NominateForm({ categories }: { categories: CategoryOption[] }) {
  const [state, formAction, isPending] = useActionState(submitPublicNominationAction, {});
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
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

  const measure = (idx: number) => {
    const el = cardRefs.current[idx];
    if (el) setCardHeight(Math.max(MIN_CARD_HEIGHT, el.scrollHeight));
  };

  // Re-measure the active card after layout settles (e.g. first paint, or a
  // viewport resize that reflows the 2-column field grids to 1 column).
  useEffect(() => {
    measure(step);
    const onResize = () => measure(step);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, categories.length]);

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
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
      title: formDataSnapshot.candidateName || "Artist Nomination",
      details: `${formDataSnapshot.discipline || "Creative"} · ${selectedCategories.length || 1} category selected`,
      timestamp: new Date().toISOString(),
      categoryCount: selectedCategories.length || 1,
      maxCategories: 3,
    };

    return (
      <div className="rounded-card border border-emerald-500/40 bg-black/80 p-6 sm:p-10 backdrop-blur-md">
        <div className="mx-auto mb-6 text-center max-w-lg">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-950/60 text-emerald-400">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-heading text-2xl font-bold text-white">Nomination Successfully Recorded</h2>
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
            Submit Another Nomination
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
          visibleCount={3}
          spreadX={10}
          spreadY={-10}
          depthScale={0.02}
          depthOpacity={0}
          cardColor="transparent"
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
              ref={(el) => {
                cardRefs.current[0] = el;
              }}
              className="relative h-full overflow-y-auto rounded-card border border-white/10 bg-black/75 p-6 backdrop-blur-md sm:p-8"
            >
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
                <SilkWaves opacity={0.44} speed={0.8} scale={2.2} />
              </div>
              <div className="relative z-10">
              <p className="text-sm text-zinc-400">
                Nominate yourself, a collaborator, a community hero, or an artist you admire.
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
                    City / Neighborhood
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
                    Website / Portfolio Link
                  </label>
                  <input
                    type="url"
                    name="website"
                    placeholder="https://..."
                    className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    name="instagram"
                    placeholder="@handle"
                    className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                    Music Video / Live Reel Link
                  </label>
                  <input
                    type="url"
                    name="music_video"
                    placeholder="https://youtube.com/watch?v=..."
                    className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                  />
                  <span className="mt-1 block text-[11px] text-zinc-500">YouTube, Vimeo, or video reel link</span>
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                    EPK / Press Kit Link
                  </label>
                  <input
                    type="url"
                    name="epk"
                    placeholder="https://drive.google.com/... or EPK URL"
                    className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
                  />
                  <span className="mt-1 block text-[11px] text-zinc-500">Electronic Press Kit, Google Drive, or Notion URL</span>
                </div>

                <div className="sm:col-span-2 rounded-lg border border-purple-500/30 bg-purple-950/20 p-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="wants_to_perform"
                      className="mt-1 h-4 w-4 rounded border-purple-500/50 bg-black text-purple-600 focus:ring-purple-500"
                    />
                    <div className="space-y-0.5">
                      <span className="text-sm font-semibold text-white">
                        Interested in performing live at Denver Spotlight showcases / Awards Gala?
                      </span>
                      <p className="text-xs text-zinc-400">
                        Opting in attaches an official Live Performance Candidate badge to this submission and routes materials directly to our booking committee.
                      </p>
                    </div>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
                    Artist Bio &amp; Background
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
              ref={(el) => {
                cardRefs.current[1] = el;
              }}
              className="relative h-full overflow-y-auto rounded-card border border-white/10 bg-black/75 p-6 backdrop-blur-md sm:p-8"
            >
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
                <SilkWaves opacity={0.45} speed={0.9} scale={2} />
              </div>
              <div className="relative z-10">
              <p className="text-sm text-zinc-400">
                Select the categories that best match their work. You can select more than one.
              </p>

              {categories.length > 0 ? (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {categories.map((c) => {
                    const checked = selectedCategories.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors ${
                          checked
                            ? "border-[#a855f7] bg-[#a855f7]/10 text-white"
                            : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/30"
                        }`}
                      >
                        <input
                          type="checkbox"
                          name="category_ids"
                          value={c.id}
                          checked={checked}
                          onChange={() => toggleCategory(c.id)}
                          className="mt-1 h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-[#a855f7] focus:ring-[#a855f7]"
                        />
                        <div>
                          <span className="block font-medium text-white">{c.name}</span>
                          {c.description && <span className="mt-1 block text-xs text-zinc-400">{c.description}</span>}
                        </div>
                      </label>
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
              ref={(el) => {
                cardRefs.current[2] = el;
              }}
              className="relative h-full overflow-y-auto rounded-card border border-white/10 bg-black/75 p-6 backdrop-blur-md sm:p-8"
            >
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
                <SilkWaves opacity={0.44} speed={0.8} scale={2.2} />
              </div>
              <div className="relative z-10">
                <p className="text-sm text-zinc-400">
                  We will send a confirmation receipt and updates regarding the status of this nomination.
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
      <div className="flex items-center justify-between gap-4">
        <div>
          {step > 0 ? (
            <button
              type="button"
              onClick={goBack}
              className="rounded-button border border-white/15 px-6 py-3 font-mono text-xs uppercase tracking-wider text-zinc-300 transition-colors hover:text-white"
            >
              ← Back
            </button>
          ) : (
            <Link
              href="/"
              className="rounded-button border border-white/15 px-6 py-3 font-mono text-xs uppercase tracking-wider text-zinc-300 transition-colors hover:text-white"
            >
              Cancel
            </Link>
          )}
        </div>

        {isLast ? (
          <button
            type="submit"
            disabled={isPending}
            className="rounded-button border border-[#a855f7] bg-[#a855f7] px-8 py-3.5 font-mono text-xs uppercase tracking-wider text-black font-semibold shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all hover:bg-[#a855f7]/90 disabled:opacity-50"
          >
            {isPending ? "Submitting Nomination..." : "Submit Nomination →"}
          </button>
        ) : (
          <button
            type="button"
            onClick={goNext}
            className="rounded-button border border-[#a855f7] bg-[#a855f7] px-8 py-3.5 font-mono text-xs uppercase tracking-wider text-black font-semibold shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all hover:bg-[#a855f7]/90"
          >
            Next →
          </button>
        )}
      </div>
    </form>
  );
}
