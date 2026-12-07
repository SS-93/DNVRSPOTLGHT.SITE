"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { sendEmail, teamInboxAddress } from "@/lib/server/mailer";
import {
  normalizeSiteBanner,
  type SiteBannerConfig,
  type SpotifyPlaylistItem,
} from "@/lib/site-banner";

export interface PlaylistActionState {
  error?: string;
  message?: string;
}

/** Staff action: Save the editable top running site banner */
export async function saveSiteBannerAction(
  _prev: PlaylistActionState,
  fd: FormData,
): Promise<PlaylistActionState> {
  const staff = await assertStaff("content");
  const enabled = String(fd.get("enabled") ?? "") === "on" || String(fd.get("enabled") ?? "") === "true";
  const text = String(fd.get("text") ?? "").trim();
  const href = String(fd.get("href") ?? "").trim() || "/awards/nominate";

  if (enabled && !text) {
    return { error: "Please enter announcement text for the running banner." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const nextBanner: SiteBannerConfig = normalizeSiteBanner({
    enabled,
    text,
    href,
  });

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        site_banner: nextBanner,
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Failed to save site banner: " + error.message };

  revalidatePath("/");
  revalidatePath("/backstage/playlists");
  return { message: "Top running banner updated across the site!" };
}

/** Staff action: Create or update a Spotify playlist entry */
export async function savePlaylistAction(
  _prev: PlaylistActionState,
  fd: FormData,
): Promise<PlaylistActionState> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  const title = String(fd.get("title") ?? "").trim();
  const spotifyUrl = String(fd.get("spotify_url") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const vibeTag = String(fd.get("vibe_tag") ?? "").trim();
  const featured = String(fd.get("featured") ?? "") === "on";
  const rawStatus = String(fd.get("status") ?? "").trim();
  const status: "published" | "pending" =
    rawStatus === "pending" || !spotifyUrl ? "pending" : "published";

  if (!title) return { error: "Please enter a playlist title." };

  const admin = getSupabaseAdmin();
  if (!admin) return { error: "Database client unavailable." };

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existing = Array.isArray(overrides.spotify_playlists)
    ? (overrides.spotify_playlists as SpotifyPlaylistItem[])
    : [];

  const nowIso = new Date().toISOString();
  let updated: SpotifyPlaylistItem[];

  if (id && existing.some((p) => p.id === id)) {
    updated = existing.map((p) =>
      p.id === id
        ? {
            ...p,
            title,
            spotifyUrl,
            description,
            vibeTag: vibeTag || undefined,
            featured,
            status,
            updatedAt: nowIso,
          }
        : p,
    );
  } else {
    const newItem: SpotifyPlaylistItem = {
      id: `ds_pl_${crypto.randomUUID().slice(0, 10)}`,
      title,
      spotifyUrl,
      description,
      vibeTag: vibeTag || undefined,
      featured,
      status,
      createdAt: nowIso,
    };
    updated = [newItem, ...existing];
  }

  const { error } = await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        spotify_playlists: updated,
      },
    })
    .eq("id", staff.orgId);

  if (error) return { error: "Failed to save playlist: " + error.message };

  revalidatePath("/playlists");
  revalidatePath("/extras");
  revalidatePath("/backstage/playlists");
  return { message: id ? `Updated "${title}"!` : `Added "${title}" to Playlists!` };
}

/** Staff action: Delete a Spotify playlist */
export async function deletePlaylistAction(fd: FormData): Promise<void> {
  const staff = await assertStaff("content");
  const id = String(fd.get("id") ?? "").trim();
  if (!id) return;

  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: orgData } = await admin
    .from("organizations")
    .select("config_overrides")
    .eq("id", staff.orgId)
    .maybeSingle();

  const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
  const existing = Array.isArray(overrides.spotify_playlists)
    ? (overrides.spotify_playlists as SpotifyPlaylistItem[])
    : [];

  await admin
    .from("organizations")
    .update({
      config_overrides: {
        ...overrides,
        spotify_playlists: existing.filter((p) => p.id !== id),
      },
    })
    .eq("id", staff.orgId);

  revalidatePath("/playlists");
  revalidatePath("/extras");
  revalidatePath("/backstage/playlists");
}

/** Public action: Artist submits music to be featured on Denver Spotlight Spotify playlists */
export async function submitMusicForPlaylistAction(
  _prev: PlaylistActionState,
  fd: FormData,
): Promise<PlaylistActionState> {
  const artistName = String(fd.get("artist_name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const trackTitle = String(fd.get("track_title") ?? "").trim();
  const spotifyLink = String(fd.get("spotify_link") ?? "").trim();
  const instagram = String(fd.get("instagram") ?? "").trim();
  const genre = String(fd.get("genre") ?? "").trim();
  const notes = String(fd.get("notes") ?? "").trim();

  if (!artistName) return { error: "Please enter your artist or band name." };
  if (!email || !email.includes("@")) return { error: "Please enter a valid email address." };
  if (!trackTitle) return { error: "Please enter your track or project title." };
  if (!spotifyLink) return { error: "Please paste a Spotify, Apple Music, or streaming link." };

  const admin = getSupabaseAdmin();
  const compiledMessage = [
    `Track / Release: ${trackTitle}`,
    `Streaming / Spotify Link: ${spotifyLink}`,
    instagram ? `Instagram: ${instagram}` : null,
    genre ? `Genre / Vibe: ${genre}` : null,
    notes ? `Artist Pitch:\n${notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  if (admin) {
    const { error } = await admin.from("inquiries").insert({
      name: artistName,
      email,
      organization: genre || null,
      interest_type: "playlist_music",
      message: compiledMessage,
      status: "new",
      source_page: "/playlists",
      consent_to_contact: true,
    });
    if (error) {
      console.error("[playlists] music submission insert error:", error.message);
    }
  }

  try {
    await sendEmail({
      to: teamInboxAddress(),
      replyTo: email,
      subject: `Playlist Music Submission: ${artistName} — ${trackTitle}`,
      text: `New Denver Spotlight Spotify Playlist Music Submission\n\nArtist: ${artistName}\nEmail: ${email}\n${compiledMessage}`,
      html: `<div style="background:#000;color:#fff;padding:28px;font-family:sans-serif;border-radius:12px">
        <p style="color:#a855f7;font-family:monospace;font-size:12px;text-transform:uppercase;letter-spacing:2px">Denver Spotlight · Playlist Submission</p>
        <h2 style="margin:8px 0 16px">${artistName} — ${trackTitle}</h2>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Streaming Link:</strong> <a href="${spotifyLink}" style="color:#d8b4fe">${spotifyLink}</a></p>
        ${instagram ? `<p><strong>Instagram:</strong> ${instagram}</p>` : ""}
        ${genre ? `<p><strong>Genre / Vibe:</strong> ${genre}</p>` : ""}
        ${notes ? `<p style="margin-top:16px;white-space:pre-wrap;color:#d4d4d8">${notes}</p>` : ""}
      </div>`,
    });
  } catch (err) {
    console.warn("[playlists] email warning:", err);
  }

  return {
    message: `Thank you, ${artistName}! "${trackTitle}" has been submitted for consideration on Denver Spotlight's official playlists.`,
  };
}
