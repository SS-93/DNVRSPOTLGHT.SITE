"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { submitPublicNominationAction } from "@/lib/actions/nominations";
import DenverSpotlightReceipt, { type LedgerTransaction } from "@/components/awards/DenverSpotlightReceipt";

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

export default function NominateForm({ categories }: { categories: CategoryOption[] }) {
  const [state, formAction, isPending] = useActionState(submitPublicNominationAction, {});
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [formDataSnapshot, setFormDataSnapshot] = useState<{
    candidateName: string;
    discipline: string;
    nominatorEmail: string;
  }>({ candidateName: "", discipline: "", nominatorEmail: "" });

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
            className="rounded-button border border-[#fb923c]/40 bg-[#fb923c]/10 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#fb923c] transition-colors hover:bg-[#fb923c]/20"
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

  return (
    <form action={formAction} onSubmit={handleFormSubmit} className="space-y-8">
      {state.error && (
        <div className="rounded-card border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
          {state.error}
        </div>
      )}

      {/* SECTION 1: THE NOMINEE */}
      <div className="rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md sm:p-8">
        <div className="border-b border-white/10 pb-4">
          <span className="font-mono text-xs uppercase tracking-wider text-[#fb923c]">Step 01</span>
          <h2 className="mt-1 font-heading text-xl font-bold text-white">Who Are You Nominating?</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Nominate yourself, a collaborator, a community hero, or an artist you admire.
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Artist / Creator / Project Name <span className="text-[#fb923c]">*</span>
            </label>
            <input
              type="text"
              name="candidate_name"
              required
              placeholder="e.g. Maya Lin, Neon Grove, or Yourself"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Primary Discipline <span className="text-[#fb923c]">*</span>
            </label>
            <select
              name="discipline"
              required
              defaultValue=""
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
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
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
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
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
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
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Artist Bio &amp; Background
            </label>
            <textarea
              name="bio"
              rows={4}
              placeholder="Tell us about their story, creative practice, and impact in Denver (2-4 sentences)..."
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
            />
          </div>
        </div>
      </div>

      {/* SECTION 2: CATEGORY SELECTION */}
      <div className="rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md sm:p-8">
        <div className="border-b border-white/10 pb-4">
          <span className="font-mono text-xs uppercase tracking-wider text-[#fb923c]">Step 02</span>
          <h2 className="mt-1 font-heading text-xl font-bold text-white">Categories</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Select the categories that best match their work. You can select more than one.
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {categories.map((c) => {
              const checked = selectedCategories.includes(c.id);
              return (
                <label
                  key={c.id}
                  onClick={() => toggleCategory(c.id)}
                  className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors ${
                    checked
                      ? "border-[#fb923c] bg-[#fb923c]/10 text-white"
                      : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/30"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="category_ids"
                    value={c.id}
                    checked={checked}
                    readOnly
                    className="mt-1 h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-[#fb923c] focus:ring-[#fb923c]"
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
            className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
          />
        </div>
      </div>

      {/* SECTION 3: NOMINATOR IDENTITY */}
      <div className="rounded-card border border-white/10 bg-black/60 p-6 backdrop-blur-md sm:p-8">
        <div className="border-b border-white/10 pb-4">
          <span className="font-mono text-xs uppercase tracking-wider text-[#fb923c]">Step 03</span>
          <h2 className="mt-1 font-heading text-xl font-bold text-white">Your Contact Information</h2>
          <p className="mt-1 text-sm text-zinc-400">
            We will send a confirmation receipt and updates regarding the status of this nomination.
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Your Name
            </label>
            <input
              type="text"
              name="nominator_name"
              placeholder="Your full name"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Your Email Address <span className="text-[#fb923c]">*</span>
            </label>
            <input
              type="email"
              name="nominator_email"
              required
              placeholder="you@example.com"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#fb923c] focus:outline-none focus:ring-1 focus:ring-[#fb923c]"
            />
          </div>
        </div>
      </div>

      {/* SUBMISSION BUTTON */}
      <div className="flex items-center justify-end gap-4">
        <Link
          href="/"
          className="rounded-button border border-white/15 px-6 py-3 font-mono text-xs uppercase tracking-wider text-zinc-300 transition-colors hover:text-white"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-button border border-[#fb923c] bg-[#fb923c] px-8 py-3.5 font-mono text-xs uppercase tracking-wider text-black font-semibold shadow-[0_0_20px_rgba(251,146,60,0.4)] transition-all hover:bg-[#fb923c]/90 disabled:opacity-50"
        >
          {isPending ? "Submitting Nomination..." : "Submit Nomination →"}
        </button>
      </div>
    </form>
  );
}
