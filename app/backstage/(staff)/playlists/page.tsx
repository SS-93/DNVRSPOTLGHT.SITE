import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import PlaylistsManager from "./PlaylistsManager";
import {
  DEFAULT_SITE_BANNER,
  normalizeSiteBanner,
  type SpotifyPlaylistItem,
} from "@/lib/site-banner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Playlists & Site Banner · Denver Spotlight Backstage",
};

export default async function BackstagePlaylistsPage() {
  const staff = await requireStaff("content");
  const admin = getSupabaseAdmin();

  let playlists: SpotifyPlaylistItem[] = [];
  let banner = DEFAULT_SITE_BANNER;

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .eq("id", staff.orgId)
      .maybeSingle();

    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.spotify_playlists)) {
      playlists = overrides.spotify_playlists as SpotifyPlaylistItem[];
    }
    banner = normalizeSiteBanner(overrides.site_banner);
  }

  return <PlaylistsManager playlists={playlists} initialBanner={banner} />;
}
