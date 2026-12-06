"use client";

import { useState } from "react";
import { org } from "@/config/organization";
import {
  MUSIC_CLEAN_OPTIONS,
  PERFORMER_TYPES,
  type MusicCleanOption,
  type PerformerType,
} from "@/lib/schemas/inquiry";
import { fieldClassName as inputCls } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import SilkWaves from "@/components/ui/silk-waves";

type Status = "idle" | "submitting" | "success" | "error";

const labelCls = "mb-1.5 block font-mono text-xs uppercase tracking-wider text-zinc-300";

export default function PerformerInterestForm({
  sourcePage = "/get-involved/performers",
}: {
  sourcePage?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [musicClean, setMusicClean] = useState<MusicCleanOption | "">("");
  const [performerType, setPerformerType] = useState<PerformerType | "">("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!musicClean) {
      setStatus("error");
      setError("Please indicate whether your music is clean (no profanity or explicit language).");
      return;
    }

    if (!performerType) {
      setStatus("error");
      setError("Please select your type of performer.");
      return;
    }

    setStatus("submitting");
    const fd = new FormData(e.currentTarget);
    const artistName = String(fd.get("artist_name") ?? "").trim();

    const body = {
      name: String(fd.get("name") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      organization: artistName,
      interest_type: "performer" as const,
      consent_to_contact: fd.get("consent") === "on",
      source_page: sourcePage,
      company_website: String(fd.get("company_website") ?? ""),
      performer_details: {
        artist_name: artistName,
        instagram: String(fd.get("instagram") ?? "").trim(),
        epk_bio: String(fd.get("epk_bio") ?? "").trim(),
        music_clean: musicClean,
        performer_type: performerType,
        performance_video: String(fd.get("performance_video") ?? "").trim(),
        additional_info: String(fd.get("additional_info") ?? "").trim() || undefined,
      },
    };

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (status === "success") {
    return (
      <Card className="relative overflow-hidden bg-black/75 text-center backdrop-blur-md">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
          <SilkWaves opacity={0.35} speed={0.7} scale={2.4} />
        </div>
        <div className="relative z-10 py-4">
          <span className="font-mono text-xs uppercase tracking-widest text-[#d8b4fe]">
            Performer Interest Received
          </span>
          <h3 className="mt-2 font-heading text-title text-ink">Thank you</h3>
          <p className="mx-auto mt-2 max-w-md text-body text-ink-muted">
            Your performer details have been submitted and a confirmation copy has been sent to your email. The{" "}
            {org.name} booking team will review your materials and follow up.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <Card className="relative flex flex-col gap-5 overflow-hidden bg-black/75 backdrop-blur-md">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
          <SilkWaves opacity={0.45} speed={0.8} scale={2.2} />
        </div>

        <div className="relative z-10 flex flex-col gap-5">
          {/* Honeypot: invisible to people, tempting to bots. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Company website
              <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="performer-artist-name" className={labelCls}>
                Artist / Stage Name or Team Name <span className="text-[#a855f7]">*</span>
              </label>
              <input
                id="performer-artist-name"
                name="artist_name"
                type="text"
                required
                placeholder="e.g. Neon Grove, DJ Sol, or Your Stage Name"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="performer-name" className={labelCls}>
                Full Contact Name <span className="text-[#a855f7]">*</span>
              </label>
              <input
                id="performer-name"
                name="name"
                type="text"
                required
                placeholder="Your full name"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="performer-email" className={labelCls}>
                Email Address <span className="text-[#a855f7]">*</span>
              </label>
              <input
                id="performer-email"
                name="email"
                type="email"
                required
                placeholder="you@example.com"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="performer-phone" className={labelCls}>
                Phone Number <span className="text-[#a855f7]">*</span>
              </label>
              <input
                id="performer-phone"
                name="phone"
                type="tel"
                required
                placeholder="(303) 555-0199"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="performer-instagram" className={labelCls}>
                Instagram Handle <span className="text-[#a855f7]">*</span>
              </label>
              <input
                id="performer-instagram"
                name="instagram"
                type="text"
                required
                placeholder="@yourhandle"
                className={inputCls}
              />
            </div>
          </div>

          {/* Type of Performer */}
          <fieldset>
            <legend className={labelCls}>
              Type of Performer <span className="text-[#a855f7]">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PERFORMER_TYPES.map((type) => {
                const selected = performerType === type;
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm transition ${
                      selected
                        ? "border-[#a855f7] bg-[#a855f7]/20 font-medium text-white shadow-[0_0_16px_rgba(168,85,247,0.2)]"
                        : "border-white/15 bg-black/50 text-zinc-300 hover:border-[#a855f7]/50 hover:text-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="performer_type"
                      value={type}
                      checked={selected}
                      onChange={() => setPerformerType(type)}
                      required
                      className="sr-only"
                    />
                    <span>{type}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Clean Music */}
          <fieldset>
            <legend className={labelCls}>
              Is your music clean (no profanity or explicit language)?{" "}
              <span className="text-[#a855f7]">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-3 sm:max-w-xs">
              {MUSIC_CLEAN_OPTIONS.map((option) => {
                const selected = musicClean === option;
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${
                      selected
                        ? "border-[#a855f7] bg-[#a855f7]/20 font-medium text-white shadow-[0_0_16px_rgba(168,85,247,0.2)]"
                        : "border-white/15 bg-black/50 text-zinc-300 hover:border-[#a855f7]/50 hover:text-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="music_clean"
                      value={option}
                      checked={selected}
                      onChange={() => setMusicClean(option)}
                      required
                      className="h-3.5 w-3.5 accent-[#a855f7]"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Performance Video */}
          <div>
            <label htmlFor="performer-video" className={labelCls}>
              Link to a Performance Video <span className="text-[#a855f7]">*</span>
            </label>
            <input
              id="performer-video"
              name="performance_video"
              type="url"
              required
              placeholder="https://..."
              className={inputCls}
            />
            <span className="mt-1 block text-[11px] text-zinc-500">
              YouTube, Vimeo, Instagram Reel, or live set link
            </span>
          </div>

          {/* EPK Link / Artist Bio */}
          <div>
            <label htmlFor="performer-epk-bio" className={labelCls}>
              EPK Link / Artist Bio <span className="text-[#a855f7]">*</span>
            </label>
            <textarea
              id="performer-epk-bio"
              name="epk_bio"
              rows={3}
              required
              placeholder="Paste a link to your EPK and/or share a short artist bio..."
              className={inputCls}
            />
          </div>

          {/* Optional Additional Links / Info */}
          <div>
            <label htmlFor="performer-additional-info" className={labelCls}>
              Additional Links / Information{" "}
              <span className="font-sans text-[11px] normal-case tracking-normal text-zinc-500">
                (Optional)
              </span>
            </label>
            <textarea
              id="performer-additional-info"
              name="additional_info"
              rows={3}
              placeholder="Share any other links, social media profiles, streaming pages, or additional info you'd like our team to know..."
              className={inputCls}
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-ink-faint">
            <input type="checkbox" name="consent" className="mt-0.5 accent-[#a855f7]" />
            <span>I consent to being contacted by {org.name} about performing opportunities.</span>
          </label>

          {status === "error" && (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-xs text-red-300">
              {error}
            </p>
          )}

          <Button type="submit" disabled={status === "submitting"} className="w-full sm:w-auto">
            {status === "submitting" ? "Submitting…" : "Submit Performer Interest"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
