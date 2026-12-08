"use client";

import { useActionState, useState } from "react";
import { Disc3, ExternalLink, Headphones, Music2, Sparkles, Send, X, CheckCircle2 } from "lucide-react";
import { toSpotifyEmbedUrl, type SpotifyPlaylistItem } from "@/lib/site-banner";
import {
  submitMusicForPlaylistAction,
  type PlaylistActionState,
} from "@/lib/actions/playlists";

export default function PlaylistsClient({
  playlists,
  pageCopy,
}: {
  playlists: SpotifyPlaylistItem[];
  pageCopy?: { eyebrow: string; title: string; description: string };
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitState, submitAction, isPending] = useActionState<PlaylistActionState, FormData>(
    submitMusicForPlaylistAction,
    {},
  );

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 md:py-16">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-950/35 via-neutral-950 to-black p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#D50AE7]/20 blur-[110px]"
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/50 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.22em] text-[#d8b4fe]">
              <Headphones className="h-3.5 w-3.5 text-[#D50AE7]" />
              {pageCopy?.eyebrow || "Denver Spotlight Audio"}
            </span>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {pageCopy?.title || "Spotlight Spotify Playlists"}
            </h1>
            <p className="text-sm leading-relaxed text-neutral-300 sm:text-base">
              {pageCopy?.description ||
                "Tap into the sound of Denver. Curated rotations featuring Denver Spotlight Awards nominees, Spotlight Connects performers, and independent artists across the Mile High City."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D50AE7] bg-gradient-to-r from-[#9333ea] via-[#D50AE7] to-[#a855f7] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white shadow-[0_0_28px_rgba(213,10,231,0.45)] transition hover:scale-[1.03] hover:shadow-[0_0_38px_rgba(213,10,231,0.65)]"
            >
              <Music2 className="h-4 w-4" />
              Submit Your Music to Be Featured
            </button>
          </div>
        </div>
      </div>

      {/* Playlists Grid */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {playlists.map((pl) => {
          const embedUrl = toSpotifyEmbedUrl(pl.spotifyUrl);
          const isLive = pl.status === "published" && Boolean(embedUrl);

          return (
            <article
              key={pl.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/90 p-5 shadow-xl transition hover:border-purple-500/45 sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-950/50 text-[#D50AE7]">
                      <Disc3 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-heading text-xl font-bold text-white">{pl.title}</h2>
                      {pl.vibeTag ? (
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#d8b4fe]">
                          {pl.vibeTag}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {isLive && pl.spotifyUrl ? (
                    <a
                      href={pl.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-950/40 px-3 py-1 font-mono text-[11px] font-semibold text-[#d8b4fe] transition hover:bg-purple-800/50 hover:text-white"
                    >
                      Open in Spotify
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/35 bg-purple-950/30 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D50AE7]" />
                      Playlist Link Coming Soon
                    </span>
                  )}
                </div>

                {pl.description ? (
                  <p className="text-sm leading-relaxed text-neutral-400">{pl.description}</p>
                ) : null}
              </div>

              {/* Spotify Embed or Pending Card */}
              <div className="mt-5">
                {isLive && embedUrl ? (
                  <iframe
                    title={`${pl.title} Spotify Player`}
                    src={embedUrl}
                    width="100%"
                    height="352"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="rounded-xl border border-white/10 bg-black"
                  />
                ) : (
                  <div className="relative overflow-hidden rounded-xl border border-dashed border-purple-500/35 bg-gradient-to-br from-purple-950/25 via-black to-neutral-950 p-6 text-center">
                    <Sparkles className="mx-auto mb-2.5 h-6 w-6 text-[#D50AE7]" />
                    <p className="font-heading text-base font-bold text-white">
                      Spotify Playlist Link Pending
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-neutral-400">
                      Our curation team is finalizing this playlist link. Want your track on the very first rotation?
                    </p>
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#a855f7]/60 bg-[#9333ea]/25 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#d8b4fe] transition hover:bg-[#9333ea]/50 hover:text-white"
                    >
                      <Music2 className="h-3.5 w-3.5" />
                      Submit Your Music Now &rarr;
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom Artist Submission Banner */}
      <div className="mt-12 rounded-2xl border border-white/10 bg-neutral-950/80 p-6 text-center sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#a855f7]">
          Colorado Artists &amp; Producers
        </p>
        <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
          Want Your Track Featured on Denver Spotlight?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-400">
          Send us your Spotify link, latest single, or unreleased demo. Our curatorial committee reviews local submissions every week.
        </p>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D50AE7] bg-[#D50AE7]/20 px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#D50AE7] hover:shadow-[0_0_24px_rgba(213,10,231,0.5)]"
        >
          <Send className="h-3.5 w-3.5" />
          Submit Your Music to Be Featured
        </button>
      </div>

      {/* Music Submission Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Submit Your Music to Be Featured"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-purple-500/40 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#a855f7]">
                  Spotlight Spotify Rotation
                </p>
                <h2 className="mt-1 font-heading text-xl font-bold text-white">
                  Submit Your Music to Be Featured
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close submission modal"
                className="cursor-pointer rounded-full border border-white/15 p-1.5 text-neutral-400 hover:border-purple-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitState.message ? (
              <div className="space-y-4 py-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="text-sm font-medium text-white">{submitState.message}</p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-full bg-purple-600 px-5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-purple-500"
                >
                  Done
                </button>
              </div>
            ) : (
              <form action={submitAction} className="mt-5 space-y-4">
                {submitState.error ? (
                  <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
                    {submitState.error}
                  </div>
                ) : null}

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                    Artist / Band Name <span className="text-[#D50AE7]">*</span>
                  </label>
                  <input
                    type="text"
                    name="artist_name"
                    required
                    placeholder="Your artist or collective name"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                      Email Address <span className="text-[#D50AE7]">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                      Instagram Handle
                    </label>
                    <input
                      type="text"
                      name="instagram"
                      placeholder="@handle"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                      Track / Release Title <span className="text-[#D50AE7]">*</span>
                    </label>
                    <input
                      type="text"
                      name="track_title"
                      required
                      placeholder="Song or EP title"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                      Genre / Vibe
                    </label>
                    <input
                      type="text"
                      name="genre"
                      placeholder="Hip-Hop, Neo-Soul, Indie, House..."
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                    Spotify / Streaming Link <span className="text-[#D50AE7]">*</span>
                  </label>
                  <input
                    type="url"
                    name="spotify_link"
                    required
                    placeholder="https://open.spotify.com/track/..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-300">
                    Short Note / Pitch (Optional)
                  </label>
                  <textarea
                    name="notes"
                    rows={3}
                    placeholder="Tell us about the track, Denver ties, or upcoming shows..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#a855f7]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="cursor-pointer rounded-full border border-white/15 px-4 py-2 font-mono text-xs uppercase tracking-wider text-neutral-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="cursor-pointer rounded-full bg-[#D50AE7] px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(213,10,231,0.45)] transition hover:bg-[#a855f7] disabled:opacity-50"
                  >
                    {isPending ? "Submitting..." : "Submit Track →"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
