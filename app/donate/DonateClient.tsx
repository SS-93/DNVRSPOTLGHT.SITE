"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Heart,
  Sparkles,
  Wallet,
} from "lucide-react";
import SilkWaves from "@/components/ui/silk-waves";
import SubscribeForm from "@/components/forms/SubscribeForm";
import {
  DONATION_PLATFORM_LABELS,
  type DonatePageConfig,
} from "@/lib/donate-config";

export default function DonateClient({
  config,
  isPreviewMode,
}: {
  config: DonatePageConfig;
  isPreviewMode: boolean;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePortals = config.portals.filter((p) => p.active);

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  if (!config.isPublished && !isPreviewMode) {
    return (
      <div className="relative flex min-h-[calc(100vh-5rem)] items-center justify-center overflow-hidden px-5 py-20">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <SilkWaves opacity={0.35} speed={0.55} scale={3} />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[480px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#a855f7]/15 blur-[130px]"
        />

        <section className="mx-auto w-full max-w-xl rounded-3xl border border-white/15 bg-black/70 p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/50 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#d8b4fe]">
            <Heart className="h-3.5 w-3.5 text-[#D50AE7]" />
            Online Giving · Launching Soon
          </div>

          <h1 className="mt-6 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Support Denver Spotlight
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
            Our online donation portals are being finalized. Leave your email below and we&apos;ll notify you the moment online giving goes live — or explore sponsorship opportunities today.
          </p>

          <div className="mt-8 rounded-2xl border border-white/10 bg-black/60 p-4 text-left">
            <SubscribeForm
              sourcePage="/donate"
              topic="newsletter_signup"
              buttonLabel="Notify Me"
              placeholder="you@email.com"
              successMessage="Thank you! We’ll email you as soon as online donations launch."
            />
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/get-involved/sponsors"
              className="inline-flex items-center gap-2 rounded-full border border-purple-500/50 bg-purple-950/40 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#d8b4fe] transition hover:bg-purple-800/50 hover:text-white"
            >
              Become a Sponsor
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-70">
        <SilkWaves opacity={0.35} speed={0.55} scale={3} />
      </div>

      <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 md:py-16">
        {isPreviewMode ? (
          <div className="mb-6 rounded-xl border border-[#D50AE7]/50 bg-purple-950/40 px-4 py-3 font-mono text-xs text-[#f5d0fe]">
            Draft Preview Mode — this page is currently unpublished to the public. Toggle{" "}
            <strong>Publish Live</strong> in Backstage &rarr; Donate when ready.
          </div>
        ) : null}

        {/* Hero */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/50 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#d8b4fe]">
            <Heart className="h-3.5 w-3.5 text-[#D50AE7]" />
            {config.eyebrow}
          </span>
          <h1 className="mt-5 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
            <span className="bg-gradient-to-r from-white via-[#d8b4fe] to-[#D50AE7] bg-clip-text text-transparent">
              {config.headline}
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg">
            {config.story}
          </p>
          {config.goalNote ? (
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-[#a855f7]">
              ✦ {config.goalNote}
            </p>
          ) : null}
        </div>

        {/* Donation Portals Grid */}
        <div className="mt-12">
          {activePortals.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-purple-500/35 bg-neutral-950/80 p-8 text-center">
              <Wallet className="mx-auto h-8 w-8 text-[#a855f7]" />
              <p className="mt-3 text-sm font-semibold text-white">
                Donation links are being added now
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Add Cash App, PayPal, Venmo, Zelle, or Stripe links in Backstage &rarr; Donate to display giving buttons here.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {activePortals.map((portal) => (
                <div
                  key={portal.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/15 bg-neutral-950/85 p-6 shadow-xl backdrop-blur-xl transition hover:border-[#D50AE7]/60 hover:shadow-[0_0_32px_rgba(213,10,231,0.18)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-purple-500/40 bg-purple-950/45 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d8b4fe]">
                        {DONATION_PLATFORM_LABELS[portal.platform]}
                      </span>
                      <Sparkles className="h-4 w-4 text-[#D50AE7]" />
                    </div>

                    <h2 className="font-heading text-2xl font-bold text-white">{portal.label}</h2>

                    {portal.handle ? (
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/70 px-3 py-2">
                        <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#f5d0fe]">
                          {portal.handle}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(portal.id, portal.handle!)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neutral-300 hover:text-white"
                        >
                          {copiedId === portal.id ? (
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
                      </div>
                    ) : null}

                    {portal.note ? (
                      <p className="text-xs leading-relaxed text-neutral-400">{portal.note}</p>
                    ) : null}

                    {portal.qrImageUrl ? (
                      <div className="pt-2">
                        <div className="mx-auto w-36 overflow-hidden rounded-xl border border-white/15 bg-white p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={portal.qrImageUrl}
                            alt={`${portal.label} QR code`}
                            className="h-auto w-full object-contain"
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {portal.url ? (
                    <a
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D50AE7]/70 bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#a855f7] px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white shadow-[0_0_20px_rgba(213,10,231,0.35)] transition hover:scale-[1.02]"
                    >
                      Donate via {portal.label}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Where Your Support Goes */}
        {config.impactPoints.length > 0 ? (
          <div className="mt-14 rounded-3xl border border-white/10 bg-neutral-950/75 p-6 backdrop-blur-xl sm:p-10">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#a855f7]">
              Where Your Contribution Goes
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {config.impactPoints.map((point, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-black/60 p-5 text-sm leading-relaxed text-neutral-300"
                >
                  <span className="mb-2 block font-mono text-xs font-bold text-[#D50AE7]">
                    0{idx + 1}
                  </span>
                  {point}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Transparency & Sponsor Link */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/70 p-6 text-center sm:flex-row sm:text-left">
          <p className="max-w-2xl text-xs leading-relaxed text-neutral-400">
            {config.transparencyNote}
          </p>
          <Link
            href="/get-involved/sponsors"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/35 px-5 py-2.5 text-center font-mono text-xs font-semibold uppercase tracking-wider text-[#d8b4fe] transition hover:bg-purple-800/50 hover:text-white sm:w-auto sm:shrink-0"
          >
            Corporate &amp; Event Sponsorships
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
