"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { submitCategorySuggestionAction } from "@/lib/actions/categories";
import DenverSpotlightReceipt, { type LedgerTransaction } from "@/components/awards/DenverSpotlightReceipt";
import SilkWaves from "@/components/ui/silk-waves";

const DISCIPLINES = [
  "Music & Sound",
  "Visual Art & Muralism",
  "Film & Video",
  "Dance & Movement",
  "Culinary & Hospitality",
  "Nightlife & Venue",
  "Community & Activism",
  "Fashion & Design",
  "Cross-Disciplinary / Special Honor",
];

export default function SuggestForm() {
  const [state, formAction, isPending] = useActionState(submitCategorySuggestionAction, {});
  const [formDataSnapshot, setFormDataSnapshot] = useState<{
    name: string;
    discipline: string;
    suggestorEmail: string;
  }>({ name: "", discipline: "", suggestorEmail: "" });

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const fd = new FormData(e.currentTarget);
    setFormDataSnapshot({
      name: String(fd.get("name") ?? ""),
      discipline: String(fd.get("discipline") ?? ""),
      suggestorEmail: String(fd.get("suggestor_email") ?? ""),
    });
  };

  if (state.message) {
    const transaction: LedgerTransaction = {
      id: state.suggestionId ?? "sug-submission",
      type: "suggestion",
      title: `Category: ${formDataSnapshot.name || "Custom Category"}`,
      details: `${formDataSnapshot.discipline || "General"} · Proposal Submitted`,
      timestamp: new Date().toISOString(),
      categoryCount: 1,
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
          <h2 className="font-heading text-2xl font-bold text-white">Proposal Successfully Logged</h2>
          <p className="mt-2 text-sm text-zinc-300">{state.message}</p>
        </div>

        {/* Denver Spotlight Interactive Thermal Receipt Printer & Ledger */}
        <DenverSpotlightReceipt
          currentTransaction={transaction}
          recipientEmail={formDataSnapshot.suggestorEmail}
        />

        <div className="mt-10 flex flex-wrap justify-center gap-4 border-t border-white/10 pt-6">
          <button
            onClick={() => window.location.reload()}
            className="rounded-button border border-[#a855f7]/40 bg-[#a855f7]/10 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#a855f7] transition-colors hover:bg-[#a855f7]/20"
          >
            Suggest Another Category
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

      {/* CATEGORY DETAILS */}
      <div className="relative overflow-hidden rounded-card border border-white/10 bg-black/75 p-6 backdrop-blur-md sm:p-8">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
          <SilkWaves opacity={0.44} speed={0.8} scale={2.2} />
        </div>
        <div className="relative z-10">
        <div className="border-b border-white/10 pb-4">
          <span className="font-mono text-xs uppercase tracking-wider text-[#a855f7]">Step 01</span>
          <h2 className="mt-1 font-heading text-xl font-bold text-white">Your Category Proposal</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Tell us what kind of artistic excellence or cultural contribution our awards should honor.
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Proposed Category Name <span className="text-[#a855f7]">*</span>
            </label>
            <input
              type="text"
              name="name"
              required
              placeholder="e.g. Best DIY Music Venue, Breakthrough Producer, Cultural Anchor of the Year"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Creative Discipline
            </label>
            <select
              name="discipline"
              defaultValue="Music & Sound"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
            >
              {DISCIPLINES.map((d) => (
                <option key={d} value={d} className="bg-zinc-900 text-white">
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              A Great First Nominee (Optional)
            </label>
            <input
              type="text"
              name="example"
              placeholder="Who comes to mind for this award?"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Why Does Denver Need This Award? <span className="text-[#a855f7]">*</span>
            </label>
            <textarea
              name="why"
              required
              rows={4}
              placeholder="Explain who this award honors, why it matters, and how it elevates the Mile High creative scene..."
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
            />
          </div>
        </div>
        </div>
      </div>

      {/* SUGGESTOR CONTACT */}
      <div className="relative overflow-hidden rounded-card border border-white/10 bg-black/75 p-6 backdrop-blur-md sm:p-8">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
          <SilkWaves opacity={0.44} speed={0.8} scale={2.2} />
        </div>
        <div className="relative z-10">
        <div className="border-b border-white/10 pb-4">
          <span className="font-mono text-xs uppercase tracking-wider text-[#a855f7]">Step 02</span>
          <h2 className="mt-1 font-heading text-xl font-bold text-white">Your Contact Information</h2>
          <p className="mt-1 text-sm text-zinc-400">
            We’ll email you if your category is selected for the 2027 ballot.
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Your Name
            </label>
            <input
              type="text"
              name="suggestor_name"
              placeholder="Your name"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-zinc-300">
              Your Email Address <span className="text-[#a855f7]">*</span>
            </label>
            <input
              type="email"
              name="suggestor_email"
              required
              placeholder="you@example.com"
              className="mt-2 w-full rounded border border-white/15 bg-black/80 px-4 py-3 text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
            />
          </div>
        </div>
        </div>
      </div>

      {/* SUBMISSION BUTTON */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
        <Link
          href="/"
          className="w-full rounded-button border border-white/15 px-6 py-3 text-center font-mono text-xs uppercase tracking-wider text-zinc-300 transition-colors hover:text-white sm:w-auto"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-button border border-[#a855f7] bg-[#a855f7] px-6 py-3.5 text-center font-mono text-xs uppercase tracking-wider text-black font-semibold shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all hover:bg-[#a855f7]/90 disabled:opacity-50 sm:w-auto sm:px-8"
        >
          {isPending ? "Submitting..." : "Submit Category Proposal →"}
        </button>
      </div>
    </form>
  );
}
