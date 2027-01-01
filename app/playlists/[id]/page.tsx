"use client";


import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "../playlists.css";
import "./details.css";

type Playlist = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  visibility: "public" | "private";
  created_at: string;
};

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  created_at: string;
};

type PlaylistItem = {
  id: string;
  playlist_id: string;
  video_id: string;
  position: number;
};

export default function PlaylistDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const playlistId = params.id as string;

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [items, setItems] = useState<PlaylistItem[]>([]);
  const [creatorName, setCreatorName] = useState("THRONES Creator");

  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [removingId, setRemovingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (playlistId) loadPlaylist();
  }, [playlistId]);

  async function loadPlaylist() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const currentUserId = user?.id || "";
      setUserId(currentUserId);

      const { data: playlistData, error: playlistError } =
        await supabase
          .from("playlists")
          .select("*")
          .eq("id", playlistId)
          .single();

      if (playlistError) throw playlistError;

      if (
        playlistData.visibility === "private" &&
        playlistData.user_id !== currentUserId
      ) {
        throw new Error("This is a private playlist.");
      }

      setPlaylist(playlistData);

      const { data: profile } = await supabase
        .from("profiles")
        .select("username, display_name")
        .eq("id", playlistData.user_id)
        .maybeSingle();

      setCreatorName(
        profile?.display_name ||
          profile?.username ||
          "THRONES Creator"
      );

      const { data: itemData, error: itemError } = await supabase
        .from("playlist_videos")
        .select("*")
        .eq("playlist_id", playlistId)
        .order("position", { ascending: true })
        .order("added_at", { ascending: true });

      if (itemError) throw itemError;

      const playlistItems = (itemData || []) as PlaylistItem[];
      setItems(playlistItems);

      const videoIds = playlistItems.map((item) => item.video_id);

      if (videoIds.length === 0) {
        setVideos([]);
        return;
      }

      const { data: videoData, error: videoError } = await supabase
        .from("videos")
        .select(
          "id, user_id, title, description, video_url, thumbnail_url, views, created_at"
        )
        .in("id", videoIds);

      if (videoError) throw videoError;

      const orderedVideos = videoIds
        .map((id) => videoData?.find((video) => video.id === id))
        .filter(Boolean) as Video[];

      setVideos(orderedVideos);
    } catch (err: any) {
      console.error("Playlist error:", err);
      setError(err.message || "Playlist load nahi ho payi.");
    } finally {
      setLoading(false);
    }
  }

  async function removeVideo(videoId: string) {
    if (!playlist || playlist.user_id !== userId) return;

    const confirmed = window.confirm(
      "Is video ko playlist se remove karna hai?"
    );

    if (!confirmed) return;

    setRemovingId(videoId);

    try {
      const { error } = await supabase
        .from("playlist_videos")
        .delete()
        .eq("playlist_id", playlistId)
        .eq("video_id", videoId);

      if (error) throw error;

      setItems((previous) =>
        previous.filter((item) => item.video_id !== videoId)
      );

      setVideos((previous) =>
        previous.filter((video) => video.id !== videoId)
      );
    } catch (err: any) {
      alert(err.message || "Video remove nahi hua.");
    } finally {
      setRemovingId("");
    }
  }

  async function deletePlaylist() {
    if (!playlist || playlist.user_id !== userId) return;

    const confirmed = window.confirm(
      "Kya aap poori playlist delete karna chahte hain? Ye action undo nahi hoga."
    );

    if (!confirmed) return;

    setDeleting(true);

    try {
      const { error } = await supabase
        .from("playlists")
        .delete()
        .eq("id", playlistId)
        .eq("user_id", userId);

      if (error) throw error;

      router.push("/playlists");
    } catch (err: any) {
      alert(err.message || "Playlist delete nahi hui.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="playlists-page">
      
        <div className="playlist-message">
          Loading Playlist...
        </div>
      </main>
    );
  }

  if (error || !playlist) {
    return (
      <main className="playlists-page">
        <div className="playlist-message playlist-error">
          {error || "Playlist not found."}

          <Link href="/playlists">
            Back to Playlists
          </Link>
        </div>
      </main>
    );
  }

  const isOwner = playlist.user_id === userId;

  return (
    <main className="playlists-page playlist-details-page">
      <PageBuilderScreenContent screen="playlist-detail" />
      <header className="playlists-header">
        <Link href="/" className="playlist-brand">
          THRONES<span>.</span>
        </Link>

        <div className="playlist-header-actions">
          <Link href="/search">⌕</Link>
          <Link href="/profile">Profile</Link>
        </div>
      </header>

      <section className="playlist-details-hero">
        <div className="playlist-details-cover">
          {videos[0]?.thumbnail_url ? (
            <img
              src={videos[0].thumbnail_url}
              alt={playlist.title}
            />
          ) : (
            <div className="playlist-details-placeholder">
              THRONES
            </div>
          )}
        </div>

        <div className="playlist-details-info">
          <span className="playlist-eyebrow">
            THRONES COLLECTION
          </span>

          <h1>{playlist.title}</h1>

          <p>
            {playlist.description || "No description added."}
          </p>

          <div className="playlist-details-meta">
            <span>By {creatorName}</span>
            <span>{videos.length} Videos</span>
            <span>
              {playlist.visibility === "public"
                ? "🌐 Public"
                : "🔒 Private"}
            </span>
          </div>

          {isOwner && (
            <div className="playlist-owner-actions">
              <button
                className="playlist-delete-btn"
                onClick={deletePlaylist}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete Playlist"}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="playlist-details-content">
        <div className="playlist-video-heading">
          <div>
            <h2>Playlist Videos</h2>
            <p>Videos collected in this playlist.</p>
          </div>

          <Link href="/playlists">
            ← All Playlists
          </Link>
        </div>

        {videos.length === 0 ? (
          <div className="playlist-empty">
            <div className="playlist-empty-icon">▷</div>
            <h2>No Videos Yet</h2>
            <p>
              Add videos to this playlist to build your collection.
            </p>

            <Link href="/explore" className="create-playlist-btn">
              Explore Videos
            </Link>
          </div>
        ) : (
          <div className="playlist-video-list">
            {videos.map((video, index) => (
              <div
                className="playlist-video-row"
                key={video.id}
              >
                <span className="playlist-video-number">
                  {index + 1}
                </span>

                <Link
                  href={`/watch/${video.id}`}
                  className="playlist-video-thumb"
                >
                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                    />
                  ) : (
                    <div className="playlist-video-no-thumb">
                      THRONES
                    </div>
                  )}

                  <span>▶</span>
                </Link>

                <Link
                  href={`/watch/${video.id}`}
                  className="playlist-video-details"
                >
                  <h3>{video.title}</h3>

                  <p>
                    {video.description || "THRONES Video"}
                  </p>

                  <small>
                    {Number(video.views || 0).toLocaleString()} Views
                  </small>
                </Link>

                {isOwner && (
                  <button
                    className="playlist-remove-btn"
                    onClick={() => removeVideo(video.id)}
                    disabled={removingId === video.id}
                  >
                    {removingId === video.id
                      ? "Removing..."
                      : "Remove"}
                  </button>
                )}
              </div>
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