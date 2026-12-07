export interface SiteBannerConfig {
  enabled: boolean;
  text: string;
  href: string;
}

export interface SpotifyPlaylistItem {
  id: string;
  title: string;
  spotifyUrl: string;
  description: string;
  vibeTag?: string;
  status: "published" | "pending";
  featured?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const DEFAULT_SITE_BANNER: SiteBannerConfig = {
  enabled: true,
  text: "Welcome to the 4th Season of The Denver Spotlight Awards - Nominate now!",
  href: "/awards/nominate",
};

export const DEFAULT_PLAYLISTS: SpotifyPlaylistItem[] = [
  {
    id: "ds_spotify_official_01",
    title: "Denver Spotlight Official Playlist",
    spotifyUrl: "",
    description:
      "Our flagship curated Spotify rotation spotlighting Denver's defining hip-hop, R&B, soul, indie, electronic, and underground artists.",
    vibeTag: "Flagship Rotation",
    status: "pending",
    featured: true,
    createdAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "ds_spotify_connects_02",
    title: "Spotlight Connects: Live & Local",
    spotifyUrl: "",
    description:
      "Tracks from performers, DJs, and featured collaborators stepping onto Spotlight Connects stages across the Mile High City.",
    vibeTag: "Live Series",
    status: "pending",
    featured: false,
    createdAt: "2026-12-01T00:00:00Z",
  },
];

export function normalizeSiteBanner(raw: unknown): SiteBannerConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_SITE_BANNER;
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : true;
  const text =
    typeof obj.text === "string" && obj.text.trim().length > 0
      ? obj.text.trim()
      : DEFAULT_SITE_BANNER.text;
  const href =
    typeof obj.href === "string" && obj.href.trim().length > 0
      ? obj.href.trim()
      : DEFAULT_SITE_BANNER.href;
  return { enabled, text, href };
}

/**
 * Converts a standard Spotify share URL (playlist, album, track, artist, or embed)
 * into a clean dark-themed Spotify iframe embed URL.
 */
export function toSpotifyEmbedUrl(rawUrl: string | undefined | null): string | null {
  const value = String(rawUrl ?? "").trim();
  if (!value) return null;

  try {
    const parsed = new URL(value);
    if (!parsed.hostname.includes("spotify.com")) return null;
    const parts = parsed.pathname.split("/").filter(Boolean);
    const cleaned = parts[0] === "embed" ? parts.slice(1) : parts;
    // Strip optional locale segment like intl-es
    const normalized = cleaned[0]?.startsWith("intl-") ? cleaned.slice(1) : cleaned;
    const kind = normalized[0];
    const id = normalized[1];
    if (!kind || !id) return null;
    if (!["playlist", "album", "track", "artist", "episode", "show"].includes(kind)) {
      return null;
    }
    return `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`;
  } catch {
    return null;
  }
}
