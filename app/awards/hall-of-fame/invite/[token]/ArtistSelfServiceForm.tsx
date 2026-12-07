"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitArtistHofProfileAction, type HallOfFameInductee, type HofActionState } from "@/lib/actions/hall-of-fame";
import { CheckCircle2, Award } from "lucide-react";

export default function ArtistSelfServiceForm({
  inductee,
  token,
}: {
  inductee: HallOfFameInductee;
  token: string;
}) {
  const [state, action, pending] = useActionState<HofActionState, FormData>(submitArtistHofProfileAction, {});

  const isPendingReview = inductee.status === "pending_review";
  const isPublished = inductee.status === "published";

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-purple-500/40 bg-black/70 bg-gradient-to-br from-purple-950/50 via-black/80 to-black/90 p-6 sm:p-8 shadow-[0_20px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl space-y-3 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/50 bg-purple-950/60 px-3.5 py-1 text-xs font-semibold text-purple-300">
          <Award className="h-4 w-4 text-purple-400" />
          <span>Denver Spotlight Hall of Fame Inductee</span>
        </div>
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          Welcome, {inductee.artistName}!
        </h1>
        <p className="text-sm text-neutral-300 leading-relaxed">
          You are being inducted into the Denver Spotlight Hall of Fame celebrating{" "}
          <strong className="text-white">{inductee.categoryName}</strong> ({inductee.year}).
          Use this portal to upload your official winner portrait, craft your permanent bio, and attach your streaming &amp; social links.
        </p>
      </div>

      {state.message ? (
        <div className="rounded-xl border border-emerald-900 bg-emerald-950/70 p-4 text-emerald-200 text-sm flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.error ? (
        <div className="rounded-xl border border-red-900 bg-red-950/70 p-4 text-red-200 text-sm">
          {state.error}
        </div>
      ) : null}

      {isPublished ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-6 text-center space-y-2">
          <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
          <h2 className="text-lg font-bold text-white">Your Hall of Fame Profile is Live!</h2>
          <p className="text-xs text-neutral-300">
            Your inductee card is officially published on the permanent Denver Spotlight Hall of Fame archive.
          </p>
          <div className="pt-2">
            <Link
              href="/awards/hall-of-fame"
              className="inline-block rounded-full bg-purple-600 px-5 py-2 font-mono text-xs font-semibold text-white hover:bg-purple-500"
            >
              View Hall of Fame &rarr;
            </Link>
          </div>
        </div>
      ) : isPendingReview && !state.message ? (
        <div className="rounded-xl border border-purple-500/40 bg-purple-950/40 backdrop-blur-xl p-6 text-center space-y-2">
          <h2 className="text-lg font-bold text-white">Submission Under Committee Review</h2>
          <p className="text-xs text-neutral-300">
            Thank you! Your profile has been submitted. The backstage editorial team is reviewing formatting and punctuation before publishing. You can update your submission below at any time.
          </p>
        </div>
      ) : null}

      {/* Form */}
      <form action={action} className="space-y-6 rounded-2xl border border-purple-500/25 bg-black/78 p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-xl">
        <input type="hidden" name="token" value={token} />

        {/* Portrait Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
            Official Winner Portrait / Artist Photo
          </label>
          {inductee.portraitUrl ? (
            <div className="flex items-center gap-4 mb-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={inductee.portraitUrl}
                alt={inductee.artistName}
                className="h-20 w-20 rounded-full object-cover border-2 border-purple-500"
              />
              <span className="text-xs text-neutral-400">Current photo uploaded. Select a new file to replace it.</span>
            </div>
          ) : null}
          <input
            type="file"
            name="portrait_file"
            accept="image/jpeg,image/png,image/webp"
            className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-200 file:mr-3 file:rounded file:border-0 file:bg-purple-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
          />
          <span className="text-[11px] text-neutral-500 block">High-resolution square or portrait photo (JPEG, PNG, WEBP).</span>
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
            Official Artist Bio &amp; Story
          </label>
          <textarea
            name="bio"
            rows={5}
            defaultValue={inductee.bio ?? ""}
            required
            placeholder="Tell your story, your connection to Denver's scene, and key career milestones..."
            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-white outline-none focus:border-purple-400 leading-relaxed"
          />
        </div>

        {/* Quote */}
        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
            Inspirational Quote / Words for Denver Creatives (Optional)
          </label>
          <textarea
            name="quote"
            rows={2}
            defaultValue={inductee.quote ?? ""}
            placeholder='"Keep building the room you wish existed."'
            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-white outline-none focus:border-purple-400 italic"
          />
        </div>

        {/* Links */}
        <div className="space-y-4 pt-2">
          <span className="block text-xs font-mono uppercase tracking-wider text-neutral-300 font-semibold">
            Streaming &amp; Social Links
          </span>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">Spotify / Apple Music</label>
              <input
                type="url"
                name="spotify"
                defaultValue={inductee.links?.find((l) => l.label === "Spotify")?.url ?? ""}
                placeholder="https://open.spotify.com/artist/..."
                className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-400 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">Instagram Handle</label>
              <input
                type="text"
                name="instagram"
                defaultValue={inductee.links?.find((l) => l.label === "Instagram")?.url ?? ""}
                placeholder="@handle"
                className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-400 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">Website / Portfolio</label>
              <input
                type="url"
                name="website"
                defaultValue={inductee.links?.find((l) => l.label === "Website")?.url ?? ""}
                placeholder="https://..."
                className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-400 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">EPK / Press Kit</label>
              <input
                type="url"
                name="epk"
                defaultValue={inductee.links?.find((l) => l.label === "EPK")?.url ?? ""}
                placeholder="https://drive.google.com/..."
                className="w-full rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-400 font-mono"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800">
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-purple-600 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] transition hover:bg-purple-500 disabled:opacity-50"
          >
            {pending ? "Saving Profile..." : "Submit Hall of Fame Profile &rarr;"}
          </button>
        </div>
      </form>
    </div>
  );
}
