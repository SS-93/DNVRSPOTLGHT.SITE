"use client";

import { useActionState, useState } from "react";
import { Disc3, ExternalLink, Megaphone, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  savePlaylistAction,
  deletePlaylistAction,
  saveSiteBannerAction,
  type PlaylistActionState,
} from "@/lib/actions/playlists";
import {
  toSpotifyEmbedUrl,
  type SiteBannerConfig,
  type SpotifyPlaylistItem,
} from "@/lib/site-banner";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function PlaylistsManager({
  playlists,
  initialBanner,
}: {
  playlists: SpotifyPlaylistItem[];
  initialBanner: SiteBannerConfig;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SpotifyPlaylistItem | null>(null);

  const [bannerState, bannerAction, bannerPending] = useActionState<PlaylistActionState, FormData>(
    saveSiteBannerAction,
    {},
  );
  const [plState, plAction, plPending] = useActionState<PlaylistActionState, FormData>(
    async (prev, fd) => {
      const res = await savePlaylistAction(prev, fd);
      if (res.message) {
        setModalOpen(false);
        setEditing(null);
      }
      return res;
    },
    {},
  );

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (item: SpotifyPlaylistItem) => {
    setEditing(item);
    setModalOpen(true);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Spotify Playlists &amp; Top Site Banner
          </h1>
          <p className="text-sm text-neutral-400">
            Manage the Spotify playlists featured under Extras (/playlists) and edit the running announcement banner across the top of the website.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/playlists"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-purple-500/40 bg-purple-950/30 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
          >
            View /playlists
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Spotify Playlist
          </button>
        </div>
      </div>

      {/* SECTION 1: Editable Top Running Banner */}
      <Card className="space-y-4 border-purple-500/30 bg-neutral-950/90">
        <div className="flex items-center gap-2.5">
          <Megaphone className="h-4 w-4 text-[#D50AE7]" />
          <div>
            <h2 className="text-sm font-bold text-white">Top Running Announcement Banner</h2>
            <p className="text-xs text-neutral-400">
              Scrolls in the top header marquee on desktop and appears as a clickable announcement strip on mobile.
            </p>
          </div>
        </div>

        {bannerState.message ? <Alert tone="success">{bannerState.message}</Alert> : null}
        {bannerState.error ? <Alert>{bannerState.error}</Alert> : null}

        <form action={bannerAction} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-[1fr_240px]">
            <Field
              label="Running Banner Message"
              name="text"
              defaultValue={initialBanner.text}
              placeholder="Welcome to the 4th Season of The Denver Spotlight Awards - Nominate now!"
              required
            />
            <Field
              label="Click Destination URL"
              name="href"
              defaultValue={initialBanner.href}
              placeholder="/awards/nominate"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-neutral-300">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={initialBanner.enabled}
                className="h-4 w-4 accent-[#D50AE7]"
              />
              Show running banner across public pages
            </label>
            <Submit pending={bannerPending}>Save Running Banner</Submit>
          </div>
        </form>
      </Card>

      {/* SECTION 2: Spotify Playlists */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
            Curated Spotify Playlists ({playlists.length})
          </h2>
        </div>

        {plState.message ? <Alert tone="success">{plState.message}</Alert> : null}
        {plState.error ? <Alert>{plState.error}</Alert> : null}

        {playlists.length === 0 ? (
          <Card>
            <div className="space-y-2 py-10 text-center text-neutral-400">
              <Disc3 className="mx-auto h-8 w-8 text-purple-400" />
              <p className="text-sm font-semibold text-white">
                Using default pending Spotlight playlists
              </p>
              <p className="mx-auto max-w-md text-xs text-neutral-400">
                Paste your official Spotify playlist link using <strong className="text-white">Add Spotify Playlist</strong> above — the dark Spotify player will automatically embed on <code className="text-[#d8b4fe]">/playlists</code>.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {playlists.map((pl) => {
              const embed = toSpotifyEmbedUrl(pl.spotifyUrl);
              return (
                <Card key={pl.id} className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">{pl.title}</h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                            pl.status === "published" && embed
                              ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                              : "border-purple-500/40 bg-purple-950/40 text-[#d8b4fe]"
                          }`}
                        >
                          {pl.status === "published" && embed ? "Live Embed" : "Pending Link"}
                        </span>
                      </div>
                      {pl.vibeTag ? (
                        <p className="mt-0.5 font-mono text-[11px] text-purple-400">{pl.vibeTag}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(pl)}
                        className="rounded border border-neutral-700 p-1.5 text-neutral-300 hover:border-purple-500 hover:text-white"
                        title="Edit playlist"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <form action={deletePlaylistAction}>
                        <input type="hidden" name="id" value={pl.id} />
                        <button
                          type="submit"
                          onClick={(e) => {
                            if (!confirm(`Delete "${pl.title}"?`)) e.preventDefault();
                          }}
                          className="rounded border border-neutral-800 p-1.5 text-neutral-500 hover:border-red-700 hover:text-red-400"
                          title="Delete playlist"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>

                  {pl.description ? (
                    <p className="text-xs text-neutral-400">{pl.description}</p>
                  ) : null}

                  {embed ? (
                    <iframe
                      title={pl.title}
                      src={embed}
                      width="100%"
                      height="152"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="rounded-xl border border-neutral-800"
                    />
                  ) : (
                    <p className="rounded-lg border border-dashed border-neutral-800 bg-black/50 px-3 py-2 font-mono text-[11px] text-neutral-500">
                      No Spotify link pasted yet — click Edit to add your Spotify playlist URL.
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Playlist Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg space-y-5 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editing ? `Edit Playlist: ${editing.title}` : "Add Spotify Playlist"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditing(null);
                }}
                className="rounded-full border border-neutral-800 p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={plAction} className="space-y-4">
              {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

              <Field
                label="Playlist Title"
                name="title"
                required
                defaultValue={editing?.title ?? ""}
                placeholder="e.g. Denver Spotlight Official Playlist"
              />

              <Field
                label="Spotify Playlist URL (leave blank for Pending Link)"
                name="spotify_url"
                type="url"
                defaultValue={editing?.spotifyUrl ?? ""}
                placeholder="https://open.spotify.com/playlist/..."
              />

              <div className="grid grid-cols-2 gap-4">
                <Field
                  label="Vibe / Series Tag"
                  name="vibe_tag"
                  defaultValue={editing?.vibeTag ?? "Flagship Rotation"}
                  placeholder="e.g. Live Series"
                />
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={editing?.status ?? "published"}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                  >
                    <option value="published">Live (Embed Player)</option>
                    <option value="pending">Pending Link</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                  Description
                </label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={editing?.description ?? ""}
                  placeholder="Describe the artists, sound, or series featured on this playlist..."
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800 pt-3">
                <Submit pending={plPending}>
                  {editing ? "Save Playlist Changes" : "Publish Playlist"}
                </Submit>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditing(null);
                  }}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
