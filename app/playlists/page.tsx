import type { Metadata } from "next";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPageCopy } from "@/lib/actions/page-copy";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import PlaylistsClient from "./PlaylistsClient";
import { DEFAULT_PLAYLISTS, type SpotifyPlaylistItem } from "@/lib/site-banner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Spotlight Spotify Playlists · Denver Spotlight",
  description:
    "Listen to curated Denver Spotlight Spotify playlists celebrating Mile High artists — and submit your music to be featured.",
};

export default async function PlaylistsPage() {
  const admin = getSupabaseAdmin();
  let playlists: SpotifyPlaylistItem[] = [];

  if (admin) {
    const { data: orgData } = await admin
      .from("organizations")
      .select("config_overrides")
      .limit(1)
      .maybeSingle();
    const overrides = (orgData?.config_overrides as Record<string, unknown>) ?? {};
    if (Array.isArray(overrides.spotify_playlists) && overrides.spotify_playlists.length > 0) {
      playlists = overrides.spotify_playlists as SpotifyPlaylistItem[];
    }
  }

  const finalPlaylists = playlists.length > 0 ? playlists : DEFAULT_PLAYLISTS;
  const pageCopy = await getPageCopy("playlists");

  return (
    <div className="flex min-h-[100dvh] flex-col bg-black text-white selection:bg-[#D50AE7] selection:text-white">
      <SiteMenu />
      <main className="flex-1">
        <PlaylistsClient playlists={finalPlaylists} pageCopy={pageCopy} />
      </main>
      <Footer />
    </div>
  );
}
