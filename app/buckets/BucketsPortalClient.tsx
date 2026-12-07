"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Radio, Send, Terminal } from "lucide-react";
import {
  submitBucketsStudioInquiryAction,
  type BucketsInquiryState,
} from "@/lib/actions/buckets-inquiry";

const FEATURE_CHIPS = [
  "Interactive 3D & WebGL",
  "Custom Backstage CRM",
  "Awards & Live Voting",
  "3D Digital Flipbook / Media",
  "AI Assistant & Analytics",
  "Full Custom Site Build",
];

export default function BucketsPortalClient() {
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [state, action, isPending] = useActionState<BucketsInquiryState, FormData>(
    submitBucketsStudioInquiryAction,
    {},
  );

  const toggleFeature = (label: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  return (
    <div data-form-theme="buckets" className="relative min-h-[100dvh] overflow-hidden bg-[#02090b] text-[#d6f5f2] selection:bg-teal-500 selection:text-black">
      {/* Deep Matrix-Teal Backrooms Corridor Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 20%, rgba(13, 148, 136, 0.22) 0%, rgba(6, 40, 48, 0.52) 42%, #02090b 82%)",
        }}
      />

      {/* Receding Backrooms Corridor Architectural Perspective Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-45"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(45, 212, 191, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(45, 212, 191, 0.08) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
            maskImage:
              "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 20%, transparent 78%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 20%, transparent 78%)",
          }}
        />
        {/* Concentric corridor depth frames */}
        <div className="absolute left-1/2 top-1/2 h-[88vh] w-[90vw] -translate-x-1/2 -translate-y-1/2 border border-teal-400/10" />
        <div className="absolute left-1/2 top-1/2 h-[68vh] w-[70vw] -translate-x-1/2 -translate-y-1/2 border border-teal-400/10" />
        <div className="absolute left-1/2 top-1/2 h-[48vh] w-[50vw] -translate-x-1/2 -translate-y-1/2 border border-cyan-400/10" />
      </div>

      {/* Subtle CRT Scanline Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 4px)",
        }}
      />

      {/* Content Layer */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col justify-between px-5 py-8 sm:px-8 sm:py-12">
        {/* Top Corridor Telemetry Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-teal-500/20 pb-4">
          <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.22em] text-teal-300/80">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-3.5 w-3.5 text-teal-300"
            >
              <path d="M13 2 4.5 13.5h6L9.5 22 19.5 10.5h-6L13 2z" />
            </svg>
            <span>buckets.media</span>
            <span className="text-teal-700">{'//'}</span>
            <span className="text-teal-400/60">corridor 00-b</span>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/25 bg-[#04151a]/80 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-teal-200/80 transition hover:border-teal-400/60 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Surface
          </Link>
        </header>

        {/* Main Discovered Room */}
        <main className="my-10 grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          {/* Left Narrative Column */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-950/60 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.25em] text-teal-300">
              <Radio className="h-3 w-3 animate-pulse text-teal-300" />
              Signal Breached · Hidden Layer
            </div>

            <div className="space-y-4">
              <h1 className="font-mono text-3xl font-bold tracking-tight text-white sm:text-4xl">
                You slipped behind the stage.
              </h1>
              <p className="text-base leading-relaxed text-teal-100/80">
                Do you like this website and the interactive features running underneath it?
              </p>
              <p className="text-sm leading-relaxed text-teal-200/65">
                Every 3D canvas, custom Backstage CRM, digital flipbook, live voting engine, and AI
                workflow you just experienced was engineered by{" "}
                <span className="font-mono text-teal-200">buckets.media</span>. Interested in a
                custom site or interactive platform of your own?
              </p>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-teal-500/20 bg-[#04151a]/75 p-4 font-mono text-xs text-teal-200/75 backdrop-blur-md">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-teal-400">
                <Terminal className="h-3.5 w-3.5" />
                System Manifest
              </div>
              <ul className="space-y-1.5 text-[11px] text-teal-100/70">
                <li>&gt; Custom WebGL / Three.js worlds &amp; editorial motion</li>
                <li>&gt; Tailor-made Backstage CRMs, voting &amp; analytics</li>
                <li>&gt; Embedded AI copilots &amp; automated workflows</li>
                <li>&gt; Direct studio collaboration — zero templates</li>
              </ul>
            </div>
          </div>

          {/* Right Inquiry Console */}
          <div className="relative overflow-hidden rounded-2xl border border-teal-400/25 bg-[#031216]/90 p-6 shadow-[0_0_60px_rgba(13,148,136,0.18)] backdrop-blur-xl sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-400/70 to-transparent"
            />

            {state.message ? (
              <div className="space-y-4 py-10 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-teal-300" />
                <h2 className="font-mono text-lg font-bold text-white">Transmission Logged</h2>
                <p className="mx-auto max-w-sm text-sm leading-relaxed text-teal-100/80">
                  {state.message}
                </p>
                <div className="pt-2">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 rounded-full border border-teal-400/40 bg-teal-500/15 px-5 py-2 font-mono text-xs uppercase tracking-wider text-teal-200 transition hover:bg-teal-500/30 hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Step Back Through
                  </Link>
                </div>
              </div>
            ) : (
              <form action={action} className="space-y-4">
                <div className="space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-teal-400">
                    Direct Studio Line
                  </p>
                  <h2 className="font-mono text-lg font-bold text-white">Inquire Here</h2>
                </div>

                {/* Silent honeypot */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <input type="text" name="fax_number" tabIndex={-1} autoComplete="off" />
                </div>

                {selectedFeatures.map((f) => (
                  <input key={f} type="hidden" name="features" value={f} />
                ))}

                {state.error ? (
                  <div className="rounded-lg border border-red-400/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                    {state.error}
                  </div>
                ) : null}

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/80">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="Alex Rivera"
                      className="mt-1.5 w-full rounded-lg border border-teal-500/25 bg-[#020b0e] px-3.5 py-2.5 text-sm text-white placeholder-teal-200/30 outline-none transition focus:border-teal-400"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/80">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="you@domain.com"
                      className="mt-1.5 w-full rounded-lg border border-teal-500/25 bg-[#020b0e] px-3.5 py-2.5 text-sm text-white placeholder-teal-200/30 outline-none transition focus:border-teal-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/80">
                    Brand / Organization / Project
                  </label>
                  <input
                    type="text"
                    name="project"
                    placeholder="Label, collective, festival, company, or personal brand"
                    className="mt-1.5 w-full rounded-lg border border-teal-500/25 bg-[#020b0e] px-3.5 py-2.5 text-sm text-white placeholder-teal-200/30 outline-none transition focus:border-teal-400"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/80">
                    What Caught Your Eye?
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FEATURE_CHIPS.map((chip) => {
                      const active = selectedFeatures.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => toggleFeature(chip)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[10px] transition ${
                            active
                              ? "border-teal-300 bg-teal-400/25 font-semibold text-white"
                              : "border-teal-500/25 bg-[#020b0e]/80 text-teal-200/70 hover:border-teal-400/60 hover:text-white"
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/80">
                    What Are You Imagining? *
                  </label>
                  <textarea
                    name="message"
                    required
                    rows={4}
                    placeholder="Tell us about your project, timeline, and the features you'd love to bring to life..."
                    className="mt-1.5 w-full rounded-lg border border-teal-500/25 bg-[#020b0e] px-3.5 py-2.5 text-sm text-white placeholder-teal-200/30 outline-none transition focus:border-teal-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-teal-300/60 bg-gradient-to-r from-teal-700 via-teal-500 to-cyan-600 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black shadow-[0_0_24px_rgba(20,184,166,0.35)] transition hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isPending ? "Transmitting..." : "Send Inquiry"}
                </button>
              </form>
            )}
          </div>
        </main>

        {/* Minimal Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-teal-500/15 pt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-teal-300/40">
          <span>buckets.media · custom digital architecture</span>
          <span>end-of-corridor</span>
        </footer>
      </div>
    </div>
  );
}
