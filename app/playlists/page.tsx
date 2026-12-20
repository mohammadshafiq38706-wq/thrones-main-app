"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import "./playlists.css";

type Playlist = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  visibility: "public" | "private";
  created_at: string;
  videoCount?: number;
  thumbnail?: string | null;
  creatorName?: string;
};

export default function PlaylistsPage() {
  const router = useRouter();

  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    loadPlaylists();
  }, []);

  async function loadPlaylists() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const currentUserId = user?.id || "";
      setUserId(currentUserId);

      let query = supabase
        .from("playlists")
        .select("*")
        .order("created_at", { ascending: false });

      if (currentUserId) {
        query = query.or(
          `visibility.eq.public,user_id.eq.${currentUserId}`
        );
      } else {
        query = query.eq("visibility", "public");
      }

      const { data, error: playlistError } = await query.limit(100);

      if (playlistError) throw playlistError;

      const playlistData = (data || []) as Playlist[];

      if (playlistData.length === 0) {
        setPlaylists([]);
        setLoading(false);
        return;
      }

      const playlistIds = playlistData.map((p) => p.id);

      const { data: items, error: itemsError } = await supabase
        .from("playlist_videos")
        .select("playlist_id, video_id, position")
        .in("playlist_id", playlistIds)
        .order("position", { ascending: true });

      if (itemsError) throw itemsError;

      const videoIds = [
        ...new Set((items || []).map((item) => item.video_id)),
      ];

      let videos: any[] = [];

      if (videoIds.length > 0) {
        const { data: videoData } = await supabase
          .from("videos")
          .select("id, thumbnail_url")
          .in("id", videoIds);

        videos = videoData || [];
      }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, username, display_name");

      const enriched = playlistData.map((playlist) => {
        const playlistItems = (items || []).filter(
          (item) => item.playlist_id === playlist.id
        );

        const firstVideo = playlistItems[0];

        const thumbnail = firstVideo
          ? videos.find((v) => v.id === firstVideo.video_id)
              ?.thumbnail_url
          : null;

        const creator = (profiles || []).find(
          (p) => p.id === playlist.user_id
        );

        return {
          ...playlist,
          videoCount: playlistItems.length,
          thumbnail: thumbnail || null,
          creatorName:
            creator?.display_name ||
            creator?.username ||
            "THRONES Creator",
        };
      });

      setPlaylists(enriched);
    } catch (err: any) {
      console.error("Playlist loading error:", err);
      setError(err.message || "Playlists load nahi ho payi.");
    } finally {
      setLoading(false);
    }
  }

  const filteredPlaylists = playlists.filter((playlist) => {
    if (filter === "mine") return playlist.user_id === userId;
    if (filter === "public")
      return playlist.visibility === "public";
    return true;
  });

  return (
    <main className="playlists-page">
      <header className="playlists-header">
        <Link href="/" className="playlist-brand">
          THRONES<span>.</span>
        </Link>

        <div className="playlist-header-actions">
          <Link href="/search">⌕</Link>
          <Link href="/profile">Profile</Link>
        </div>
      </header>

      <section className="playlists-hero">
        <div>
          <span className="playlist-eyebrow">
            YOUR PERSONAL COLLECTION
          </span>

          <h1>
            Your <span>Playlists</span>
          </h1>

          <p>
            Collect your favorite videos. Create your own world.
          </p>
        </div>

        <Link
          href="/playlists/create"
          className="create-playlist-btn"
        >
          + Create Playlist
        </Link>
      </section>

      <section className="playlist-content">
        <div className="playlist-tabs">
          <button
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            All Playlists
          </button>

          <button
            className={filter === "mine" ? "active" : ""}
            onClick={() => setFilter("mine")}
          >
            My Playlists
          </button>

          <button
            className={filter === "public" ? "active" : ""}
            onClick={() => setFilter("public")}
          >
            Public
          </button>
        </div>

        {loading ? (
          <div className="playlist-message">
            Loading Playlists...
          </div>
        ) : error ? (
          <div className="playlist-message playlist-error">
            {error}
            <button onClick={loadPlaylists}>Try Again</button>
          </div>
        ) : filteredPlaylists.length === 0 ? (
          <div className="playlist-empty">
            <div className="playlist-empty-icon">▤</div>

            <h2>No Playlists Yet</h2>

            <p>
              Create your first playlist and save videos you love.
            </p>

            <Link
              href="/playlists/create"
              className="create-playlist-btn"
            >
              Create Your First Playlist
            </Link>
          </div>
        ) : (
          <div className="playlist-grid">
            {filteredPlaylists.map((playlist) => (
              <Link
                href={`/playlists/${playlist.id}`}
                className="playlist-card"
                key={playlist.id}
              >
                <div className="playlist-cover">
                  {playlist.thumbnail ? (
                    <img
                      src={playlist.thumbnail}
                      alt={playlist.title}
                    />
                  ) : (
                    <div className="playlist-cover-placeholder">
                      THRONES
                    </div>
                  )}

                  <div className="playlist-video-count">
                    ▷ {playlist.videoCount || 0} Videos
                  </div>
                </div>

                <div className="playlist-card-info">
                  <div>
                    <h3>{playlist.title}</h3>

                    <p>
                      {playlist.description ||
                        "No description added"}
                    </p>

                    <span className="playlist-creator">
                      By {playlist.creatorName}
                    </span>
                  </div>

                  <span
                    className={`playlist-visibility ${
                      playlist.visibility
                    }`}
                  >
                    {playlist.visibility === "public"
                      ? "PUBLIC"
                      : "PRIVATE"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <nav className="playlist-bottom-nav">
        <Link href="/">Home</Link>
        <Link href="/explore">Explore</Link>
        <Link href="/create" className="playlist-create-nav">
          +
        </Link>
        <Link href="/shorts">Shorts</Link>
        <Link href="/profile">Profile</Link>
      </nav>
    </main>
  );
}