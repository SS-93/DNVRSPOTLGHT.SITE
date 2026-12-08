"use client";

import { useActionState, useMemo, useState } from "react";
import {
  AtSign,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Pencil,
  Save,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  updateCreatorProfileByTokenAction,
  type CreatorProfileActionState,
} from "@/lib/actions/nominations";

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

const MAX_CATEGORIES = 10;

interface LinkEntry {
  label: string;
  url: string;
}

interface OpenCategory {
  id: string;
  name: string;
  group_tag?: string | null;
}

interface CreatorProfileEditorProps {
  token: string;
  canEditCategories: boolean;
  initialProfile: {
    displayName: string;
    pronouns: string;
    discipline: string;
    city: string;
    bio: string;
    photoUrl: string | null;
    links: LinkEntry[];
    publicNote: string;
  };
  selectedCategoryIds: string[];
  openCategories: OpenCategory[];
}

function getLinkValue(links: LinkEntry[], label: string): string {
  return links.find((l) => l.label.toLowerCase() === label.toLowerCase())?.url ?? "";
}

function formatExternalHref(label: string, raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (label.toLowerCase() === "instagram") {
    return `https://instagram.com/${trimmed.replace(/^@/, "")}`;
  }
  if (label.toLowerCase() === "tiktok") {
    return `https://tiktok.com/@${trimmed.replace(/^@/, "")}`;
  }
  return `https://${trimmed}`;
}

export default function CreatorProfileEditor({
  token,
  canEditCategories,
  initialProfile,
  selectedCategoryIds,
  openCategories,
}: CreatorProfileEditorProps) {
  const [editing, setEditing] = useState(false);
  const [pickedCategories, setPickedCategories] = useState<string[]>(selectedCategoryIds);
  const [catError, setCatError] = useState<string | null>(null);

  const [state, action, pending] = useActionState<CreatorProfileActionState, FormData>(
    async (prev, fd) => {
      const res = await updateCreatorProfileByTokenAction(prev, fd);
      if (res.message) setEditing(false);
      return res;
    },
    {},
  );

  const visibleLinks = useMemo(
    () =>
      initialProfile.links.filter(
        (l) => l.label !== "Performance Request" && Boolean(l.url?.trim()),
      ),
    [initialProfile.links],
  );

  const toggleCategory = (id: string) => {
    setPickedCategories((prev) => {
      if (!prev.includes(id) && prev.length >= MAX_CATEGORIES) {
        setCatError(`You can select up to ${MAX_CATEGORIES} categories.`);
        return prev;
      }
      setCatError(null);
      return prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id];
    });
  };

  const initials = initialProfile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <section className="mb-10 overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-950/30 via-neutral-950/90 to-black shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl">
      {/* Top Hero Profile Card */}
      <div className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {initialProfile.photoUrl ? (
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#D50AE7]/70 bg-black shadow-[0_0_24px_rgba(213,10,231,0.3)] sm:h-24 sm:w-24">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={initialProfile.photoUrl}
                  alt={initialProfile.displayName}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-purple-500/40 bg-gradient-to-br from-[#9333ea]/40 to-black font-heading text-2xl font-bold text-[#f5d0fe] sm:h-24 sm:w-24">
                {initials || "DS"}
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D50AE7]/40 bg-[#D50AE7]/15 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f5d0fe]">
                <Sparkles className="h-3 w-3 text-[#D50AE7]" />
                Editable Creator Profile
              </div>

              <div className="flex flex-wrap items-baseline gap-2">
                <h1 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {initialProfile.displayName}
                </h1>
                {initialProfile.pronouns ? (
                  <span className="font-mono text-xs text-neutral-400">
                    ({initialProfile.pronouns})
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-300">
                <span className="font-medium text-[#d8b4fe]">
                  {initialProfile.discipline || "Creative Artist"}
                </span>
                {initialProfile.city ? (
                  <span className="inline-flex items-center gap-1 text-neutral-400">
                    <MapPin className="h-3.5 w-3.5 text-[#a855f7]" />
                    {initialProfile.city}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D50AE7]/60 bg-[#9333ea]/30 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(213,10,231,0.28)] transition hover:bg-[#D50AE7]/45 sm:w-auto"
          >
            {editing ? (
              <>
                <X className="h-3.5 w-3.5" />
                Close Editor
              </>
            ) : (
              <>
                <Pencil className="h-3.5 w-3.5" />
                Edit Creator Profile
              </>
            )}
          </button>
        </div>

        {/* Status Messages */}
        {state.message ? (
          <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{state.message}</span>
          </div>
        ) : null}
        {state.error ? (
          <div className="mt-5 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
            {state.error}
          </div>
        ) : null}

        {/* Read-Only Bio & Links Preview when not editing */}
        {!editing ? (
          <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
            {initialProfile.bio ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-300">
                {initialProfile.bio}
              </p>
            ) : null}

            {visibleLinks.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {visibleLinks.map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={formatExternalHref(link.label, link.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] text-purple-200 transition hover:border-[#D50AE7] hover:text-white"
                  >
                    {link.label.toLowerCase() === "instagram" ? (
                      <AtSign className="h-3.5 w-3.5 text-[#D50AE7]" />
                    ) : (
                      <ExternalLink className="h-3 w-3 text-[#a855f7]" />
                    )}
                    <span>{link.label}:</span>
                    <span className="max-w-[160px] truncate text-white">{link.url}</span>
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Interactive Edit Form */}
      {editing ? (
        <form
          action={action}
          className="space-y-6 border-t border-white/10 bg-black/55 p-6 sm:p-8"
        >
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="update_categories" value={canEditCategories ? "1" : "0"} />
          {pickedCategories.map((id) => (
            <input key={id} type="hidden" name="category_ids" value={id} />
          ))}

          {/* Press Photo Upload */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-300">
              <Upload className="h-3.5 w-3.5 text-[#a855f7]" />
              Artist Press Photo / Avatar (Optional)
            </label>
            <input
              type="file"
              name="photo_file"
              accept="image/jpeg,image/png,image/webp"
              className="w-full rounded-xl border border-white/15 bg-black/70 px-3 py-2.5 text-xs text-neutral-200 file:mr-3 file:rounded-full file:border-0 file:bg-purple-600 file:px-3.5 file:py-1.5 file:font-mono file:text-[11px] file:font-semibold file:text-white"
            />
            <p className="text-[11px] text-neutral-500">
              Upload a square or portrait photo (JPEG, PNG, WEBP, max 10 MB).
            </p>
          </div>

          {/* Core Identity Fields */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Artist / Creator Name <span className="text-[#a855f7]">*</span>
              </label>
              <input
                type="text"
                name="display_name"
                required
                defaultValue={initialProfile.displayName}
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Pronouns (Optional)
              </label>
              <input
                type="text"
                name="pronouns"
                defaultValue={initialProfile.pronouns}
                placeholder="she/her, he/him, they/them..."
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Primary Discipline <span className="text-[#a855f7]">*</span>
              </label>
              <select
                name="discipline"
                required
                defaultValue={initialProfile.discipline || DISCIPLINES[0]}
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d} className="bg-zinc-900 text-white">
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                City / Neighborhood <span className="text-[#a855f7]">*</span>
              </label>
              <input
                type="text"
                name="city"
                required
                defaultValue={initialProfile.city}
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>
          </div>

          {/* Social & Portfolio Links */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Instagram Handle <span className="text-[#a855f7]">*</span>
              </label>
              <input
                type="text"
                name="instagram"
                required
                defaultValue={getLinkValue(initialProfile.links, "Instagram")}
                placeholder="@yourhandle"
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Website / Portfolio
              </label>
              <input
                type="text"
                name="website"
                defaultValue={getLinkValue(initialProfile.links, "Website")}
                placeholder="https://..."
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Music Video / Live Reel
              </label>
              <input
                type="text"
                name="music_video"
                defaultValue={getLinkValue(initialProfile.links, "Music Video")}
                placeholder="https://youtube.com/..."
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                EPK / Press Kit
              </label>
              <input
                type="text"
                name="epk"
                defaultValue={getLinkValue(initialProfile.links, "EPK")}
                placeholder="https://..."
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Spotify / Streaming Link
              </label>
              <input
                type="text"
                name="spotify"
                defaultValue={getLinkValue(initialProfile.links, "Spotify")}
                placeholder="https://open.spotify.com/artist/..."
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                TikTok Handle / Link
              </label>
              <input
                type="text"
                name="tiktok"
                defaultValue={getLinkValue(initialProfile.links, "TikTok")}
                placeholder="@yourtiktok"
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>
          </div>

          {/* Bio & Public Statement */}
          <div className="space-y-5">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Artist Bio &amp; Story <span className="text-[#a855f7]">*</span>
              </label>
              <textarea
                name="bio"
                rows={4}
                required
                defaultValue={initialProfile.bio}
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-neutral-300">
                Public Statement / Key Milestones
              </label>
              <textarea
                name="public_note"
                rows={3}
                defaultValue={initialProfile.publicNote}
                placeholder="Recent releases, shows, press highlights, or community contributions..."
                className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-white"
              />
            </div>
          </div>

          {/* Editable Categories (Up to 10 while under review) */}
          {canEditCategories && openCategories.length > 0 ? (
            <div className="space-y-3 rounded-2xl border border-white/10 bg-black/50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#d8b4fe]">
                    Submitted Categories (Up to {MAX_CATEGORIES})
                  </span>
                  <p className="text-xs text-neutral-400">
                    Adjust your category selections while your entry is still in review.
                  </p>
                </div>
                <span className="rounded-full border border-purple-500/40 bg-purple-950/40 px-3 py-1 font-mono text-[11px] font-semibold text-[#f5d0fe]">
                  {pickedCategories.length} / {MAX_CATEGORIES} selected
                </span>
              </div>

              {catError ? <p className="text-xs text-red-300">{catError}</p> : null}

              <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {openCategories.map((c) => {
                  const checked = pickedCategories.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                        checked
                          ? "border-[#D50AE7] bg-[#D50AE7]/15 text-white"
                          : "border-white/10 bg-black/60 text-neutral-300 hover:border-purple-500/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(c.id)}
                        className="h-4 w-4 shrink-0 rounded accent-[#D50AE7]"
                      />
                      <span className="truncate font-medium">{c.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="w-full cursor-pointer rounded-full border border-white/15 px-6 py-3 font-mono text-xs uppercase tracking-wider text-neutral-300 transition hover:text-white sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] to-[#D50AE7] px-7 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(213,10,231,0.4)] transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
            >
              <Save className="h-3.5 w-3.5" />
              {pending ? "Saving Profile..." : "Save Creator Profile"}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
