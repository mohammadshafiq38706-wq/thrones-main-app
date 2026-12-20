"use client";

import {
  useEffect,
  useState,
  useRef,
  type FormEvent,
  type SyntheticEvent,
} from "react";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import GifEmojiPicker from "../../components/GifEmojiPicker";
import "./watch.css";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  likes_count: number;
  is_short: boolean;
  created_at: string;
};

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};

type Comment = {
  id: string;
  user_id: string;
  comment_text: string;
  created_at: string;
  profile?: Profile;
};

type Playlist = {
  id: string;
  user_id: string;
  title: string;
  visibility: "public" | "private";
};

export default function WatchPage() {
  const params = useParams();
  const router = useRouter();

  const videoId = params.id as string;

  const videoRef = useRef<HTMLVideoElement>(null);

  const watchSecondsRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const viewSubmittedRef = useRef(false);
  const trackingVideoRef = useRef<string | null>(null);

  const [video, setVideo] = useState<Video | null>(null);
  const [creator, setCreator] = useState<Profile | null>(null);
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);

  const [userId, setUserId] = useState<string | null>(null);

  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);

  const [likesCount, setLikesCount] = useState(0);
  const [commentText, setCommentText] = useState("");

  const [loading, setLoading] = useState(true);
  const [sendingComment, setSendingComment] = useState(false);

  // GIF / Emoji
  const [showGifEmoji, setShowGifEmoji] = useState(false);

  // Playlist
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [userPlaylists, setUserPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylistIds, setSelectedPlaylistIds] = useState<string[]>([]);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [playlistActionId, setPlaylistActionId] = useState("");
  const [playlistMessage, setPlaylistMessage] = useState("");

  useEffect(() => {
    if (videoId) {
      watchSecondsRef.current = 0;
      lastTimeRef.current = null;
      viewSubmittedRef.current = false;
      trackingVideoRef.current = videoId;
      loadVideo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  function getGuestViewerKey() {
    const storageKey = "thrones_guest_viewer_id";
    let key = localStorage.getItem(storageKey);

    if (!key) {
      key =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      localStorage.setItem(storageKey, key);
    }

    return key;
  }

  async function recordView() {
    if (viewSubmittedRef.current) return;
    if (!videoId || trackingVideoRef.current !== videoId) return;
    if (watchSecondsRef.current < 10) return;

    viewSubmittedRef.current = true;

    try {
      const viewerKey = getGuestViewerKey();

      const { data, error } = await supabase.rpc("record_video_view", {
        p_video_id: videoId,
        p_viewer_key: viewerKey,
        p_watch_seconds: Math.floor(watchSecondsRef.current),
      });

      if (error) {
        console.error("View tracking error:", error);
        viewSubmittedRef.current = false;
        return;
      }

      if (data === true) {
        setVideo((previous) => {
          if (!previous || previous.id !== videoId) return previous;

          return {
            ...previous,
            views: Number(previous.views || 0) + 1,
          };
        });
      }
    } catch (error) {
      console.error("View tracking failed:", error);
      viewSubmittedRef.current = false;
    }
  }

  function handleVideoPlay() {
    const currentVideo = videoRef.current;
    if (!currentVideo) return;
    lastTimeRef.current = currentVideo.currentTime;
  }

  function handleTimeUpdate(event: SyntheticEvent<HTMLVideoElement>) {
    const currentVideo = event.currentTarget;

    if (currentVideo.paused || currentVideo.seeking) {
      lastTimeRef.current = currentVideo.currentTime;
      return;
    }

    if (viewSubmittedRef.current) return;
    if (trackingVideoRef.current !== videoId) return;

    const currentTime = currentVideo.currentTime;

    if (lastTimeRef.current === null) {
      lastTimeRef.current = currentTime;
      return;
    }

    const difference = currentTime - lastTimeRef.current;

    if (difference > 0 && difference <= 2) {
      watchSecondsRef.current += difference;
    }

    lastTimeRef.current = currentTime;

    if (watchSecondsRef.current >= 10) {
      recordView();
    }
  }

  function handleVideoPause() {
    lastTimeRef.current = null;
  }

  async function loadVideo() {
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setUserId(user?.id || null);

      const { data: videoData, error } = await supabase
        .from("videos")
        .select("*")
        .eq("id", videoId)
        .eq("status", "published")
        .maybeSingle();

      if (error || !videoData) {
        setVideo(null);
        setLoading(false);
        return;
      }

      setVideo(videoData);

      const { data: creatorData } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .eq("id", videoData.user_id)
        .maybeSingle();

      setCreator(creatorData);

      const { count: likeCount } = await supabase
        .from("video_likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", videoId);

      setLikesCount(likeCount || 0);

      if (user) {
        const { data: likeData } = await supabase
          .from("video_likes")
          .select("id")
          .eq("video_id", videoId)
          .eq("user_id", user.id)
          .maybeSingle();

        setLiked(!!likeData);

        const { data: savedData } = await supabase
          .from("saved_videos")
          .select("id")
          .eq("video_id", videoId)
          .eq("user_id", user.id)
          .maybeSingle();

        setSaved(!!savedData);

        const { data: followData } = await supabase
          .from("creator_follows")
          .select("id")
          .eq("follower_id", user.id)
          .eq("creator_id", videoData.user_id)
          .maybeSingle();

        setFollowing(!!followData);
      } else {
        setLiked(false);
        setSaved(false);
        setFollowing(false);
      }

      await loadComments();

      const { data: relatedData } = await supabase
        .from("videos")
        .select(
          "id,user_id,title,description,video_url,thumbnail_url,views,likes_count,is_short,created_at"
        )
        .eq("status", "published")
        .neq("id", videoId)
        .order("created_at", { ascending: false })
        .limit(8);

      setRelatedVideos(relatedData || []);
    } catch (error) {
      console.error("Watch page error:", error);
    } finally {
      setLoading(false);
    }
  }

  async function loadComments() {
    const { data, error } = await supabase
      .from("video_comments")
      .select("id,user_id,comment_text,created_at")
      .eq("video_id", videoId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error || !data) {
      setComments([]);
      return;
    }

    const userIds = [...new Set(data.map((item) => item.user_id))];

    let profiles: Profile[] = [];

    if (userIds.length > 0) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", userIds);

      profiles = profileData || [];
    }

    setComments(
      data.map((comment) => ({
        ...comment,
        profile: profiles.find((profile) => profile.id === comment.user_id),
      }))
    );
  }

  function handleGifEmojiSelect(item: {
    type: "emoji" | "gif";
    value: string;
  }) {
    if (item.type === "emoji") {
      setCommentText((previous) => previous + item.value);
      return;
    }

    alert("GIF sending integration will be added in the next step.");
  }

  async function openPlaylistModal() {
    if (!userId) {
      router.push("/login");
      return;
    }

    setPlaylistModalOpen(true);
    setPlaylistLoading(true);
    setPlaylistMessage("");

    try {
      const { data: playlists, error } = await supabase
        .from("playlists")
        .select("id,user_id,title,visibility")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const myPlaylists = (playlists || []) as Playlist[];
      setUserPlaylists(myPlaylists);

      if (myPlaylists.length > 0) {
        const ids = myPlaylists.map((p) => p.id);

        const { data: existing, error: existingError } = await supabase
          .from("playlist_videos")
          .select("playlist_id")
          .in("playlist_id", ids)
          .eq("video_id", videoId);

        if (existingError) throw existingError;

        setSelectedPlaylistIds(
          (existing || []).map((item) => item.playlist_id)
        );
      } else {
        setSelectedPlaylistIds([]);
      }
    } catch (error) {
      console.error("Playlist loading error:", error);
      const message = error instanceof Error ? error.message : "";
      setPlaylistMessage(message || "Playlists load nahi ho payi.");
    } finally {
      setPlaylistLoading(false);
    }
  }

  async function togglePlaylist(playlist: Playlist) {
    if (!userId) {
      router.push("/login");
      return;
    }

    setPlaylistActionId(playlist.id);
    setPlaylistMessage("");

    const alreadyAdded = selectedPlaylistIds.includes(playlist.id);

    try {
      if (alreadyAdded) {
        const { error } = await supabase
          .from("playlist_videos")
          .delete()
          .eq("playlist_id", playlist.id)
          .eq("video_id", videoId);

        if (error) throw error;

        setSelectedPlaylistIds((previous) =>
          previous.filter((id) => id !== playlist.id)
        );

        setPlaylistMessage("Video removed from playlist.");
      } else {
        const { error } = await supabase.from("playlist_videos").insert({
          playlist_id: playlist.id,
          video_id: videoId,
        });

        if (error) throw error;

        setSelectedPlaylistIds((previous) => [...previous, playlist.id]);

        setPlaylistMessage("Video added to playlist successfully.");
      }
    } catch (error) {
      console.error("Playlist update error:", error);
      const message = error instanceof Error ? error.message : "";
      setPlaylistMessage(message || "Playlist update nahi ho payi.");
    } finally {
      setPlaylistActionId("");
    }
  }

  async function handleLike() {
    if (!userId) {
      router.push("/login");
      return;
    }

    if (!video) return;

    try {
      if (liked) {
        const { error } = await supabase
          .from("video_likes")
          .delete()
          .eq("video_id", videoId)
          .eq("user_id", userId);

        if (error) throw error;

        setLiked(false);
        setLikesCount((previous) => Math.max(0, previous - 1));
      } else {
        const { error } = await supabase.from("video_likes").insert({
          video_id: videoId,
          user_id: userId,
        });

        if (error) throw error;

        setLiked(true);
        setLikesCount((previous) => previous + 1);
      }
    } catch (error) {
      console.error("Like error:", error);
    }
  }

  async function handleSave() {
    if (!userId) {
      router.push("/login");
      return;
    }

    try {
      if (saved) {
        const { error } = await supabase
          .from("saved_videos")
          .delete()
          .eq("video_id", videoId)
          .eq("user_id", userId);

        if (error) throw error;

        setSaved(false);
      } else {
        const { error } = await supabase.from("saved_videos").insert({
          video_id: videoId,
          user_id: userId,
        });

        if (error) throw error;

        setSaved(true);
      }
    } catch (error) {
      console.error("Save error:", error);
    }
  }

  async function handleFollow() {
    if (!userId) {
      router.push("/login");
      return;
    }

    if (!creator || creator.id === userId) return;

    try {
      if (following) {
        const { error } = await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", userId)
          .eq("creator_id", creator.id);

        if (error) throw error;

        setFollowing(false);
      } else {
        const { error } = await supabase.from("creator_follows").insert({
          follower_id: userId,
          creator_id: creator.id,
        });

        if (error) throw error;

        setFollowing(true);
      }
    } catch (error) {
      console.error("Follow error:", error);
    }
  }

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId) {
      router.push("/login");
      return;
    }

    const message = commentText.trim();

    if (!message) return;

    setSendingComment(true);

    try {
      const { error } = await supabase.from("video_comments").insert({
        video_id: videoId,
        user_id: userId,
        comment_text: message,
      });

      if (error) throw error;

      setCommentText("");
      setShowGifEmoji(false);

      await loadComments();
    } catch (error) {
      console.error("Comment error:", error);
      alert("Comment post nahi ho paya.");
    } finally {
      setSendingComment(false);
    }
  }

  async function handleShare() {
    const shareUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: video?.title || "THRONES Video",
          text: "Watch this video on THRONES!",
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert("Video link copied!");
      }
    } catch (error) {
      console.error("Share error:", error);
    }
  }

  if (loading) {
    return (
      <main className="watch-page">
        <div className="watch-loading">Loading video...</div>
      </main>
    );
  }

  if (!video) {
    return (
      <main className="watch-page">
        <div className="watch-loading">
          <h2>Video not found</h2>
          <Link href="/">Go to Home</Link>
        </div>
      </main>
    );
  }

  const creatorName =
    creator?.display_name || creator?.username || "THRONES Creator";

  return (
    <main className="watch-page">
      <header className="watch-header">
        <Link href="/" className="watch-logo">
          THRONES
        </Link>

        <div className="watch-header-actions">
          <Link href="/search">Search</Link>
          <Link href="/notifications">Notifications</Link>
          <Link href="/profile">Profile</Link>
        </div>
      </header>

      <div className="watch-layout">
        <section className="watch-main">
          <div className="watch-player">
            <video
              ref={videoRef}
              src={video.video_url}
              poster={video.thumbnail_url || undefined}
              controls
              playsInline
              preload="metadata"
              onPlay={handleVideoPlay}
              onTimeUpdate={handleTimeUpdate}
              onPause={handleVideoPause}
              onEnded={recordView}
            />
          </div>

          <div className="watch-video-info">
            <h1>{video.title}</h1>

            <div className="watch-video-meta">
              <span>{Number(video.views || 0).toLocaleString()} views</span>
              <span>{new Date(video.created_at).toLocaleDateString()}</span>
            </div>

            <div className="watch-actions">
              <button
                type="button"
                onClick={handleLike}
                className={liked ? "active" : ""}
              >
                {liked ? "♥ Liked" : "♡ Like"} ({likesCount})
              </button>

              <button type="button" onClick={handleSave}>
                {saved ? "✓ Saved" : "▣ Save"}
              </button>

              <button type="button" onClick={openPlaylistModal}>
                ▤ Add to Playlist
              </button>

              <button type="button" onClick={handleShare}>
                ↗ Share
              </button>
            </div>

            <div className="watch-creator">
              <Link href={`/user/${creator?.id || video.user_id}`}>
                {creator?.avatar_url ? (
                  <img src={creator.avatar_url} alt={creatorName} />
                ) : (
                  <div className="watch-avatar-placeholder">
                    {creatorName.charAt(0).toUpperCase()}
                  </div>
                )}
              </Link>

              <div className="watch-creator-details">
                <Link href={`/user/${creator?.id || video.user_id}`}>
                  <strong>{creatorName}</strong>
                </Link>
                <span>Creator</span>
              </div>

              {userId !== video.user_id && (
                <button
                  type="button"
                  onClick={handleFollow}
                  className="watch-follow-btn"
                >
                  {following ? "Following" : "Follow"}
                </button>
              )}
            </div>

            <div className="watch-description">
              <p>{video.description || "No description available."}</p>
            </div>
          </div>

          <section className="watch-comments">
            <h2>Comments ({comments.length})</h2>

            <form
              onSubmit={handleCommentSubmit}
              className="watch-comment-form"
            >
              <textarea
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Write a comment..."
                rows={3}
              />

              <div className="watch-comment-tools">
                <button
                  type="button"
                  className="watch-emoji-toggle"
                  onClick={() => setShowGifEmoji((previous) => !previous)}
                >
                  😊 GIF / Emoji
                </button>

                <button
                  type="submit"
                  disabled={sendingComment || !commentText.trim()}
                >
                  {sendingComment ? "Posting..." : "Post Comment"}
                </button>
              </div>

              {showGifEmoji && (
                <div className="watch-gif-emoji-container">
                  <GifEmojiPicker
                    onSelect={handleGifEmojiSelect}
                    onClose={() => setShowGifEmoji(false)}
                  />
                </div>
              )}
            </form>

            <div className="watch-comment-list">
              {comments.length === 0 ? (
                <p className="watch-no-comments">
                  No comments yet. Be the first to comment!
                </p>
              ) : (
                comments.map((comment) => {
                  const name =
                    comment.profile?.display_name ||
                    comment.profile?.username ||
                    "User";

                  return (
                    <div className="watch-comment-item" key={comment.id}>
                      {comment.profile?.avatar_url ? (
                        <img src={comment.profile.avatar_url} alt={name} />
                      ) : (
                        <div className="watch-comment-avatar">
                          {name.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="watch-comment-content">
                        <strong>{name}</strong>
                        <p>{comment.comment_text}</p>
                        <small>
                          {new Date(comment.created_at).toLocaleString()}
                        </small>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </section>

        <aside className="watch-sidebar">
          <h2>Related Videos</h2>

          {relatedVideos.map((item) => (
            <Link
              href={`/watch/${item.id}`}
              className="watch-related-card"
              key={item.id}
            >
              <div className="watch-related-thumbnail">
                {item.thumbnail_url ? (
                  <img src={item.thumbnail_url} alt={item.title} />
                ) : (
                  <div className="watch-related-placeholder">THRONES</div>
                )}
              </div>

              <div className="watch-related-info">
                <strong>{item.title}</strong>
                <span>{Number(item.views || 0).toLocaleString()} views</span>
              </div>
            </Link>
          ))}
        </aside>
      </div>

      {playlistModalOpen && (
        <div
          className="playlist-modal-overlay"
          onClick={() => setPlaylistModalOpen(false)}
        >
          <div
            className="playlist-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="playlist-modal-header">
              <h2>Add to Playlist</h2>

              <button type="button" onClick={() => setPlaylistModalOpen(false)}>
                ✕
              </button>
            </div>

            {playlistLoading ? (
              <p>Loading playlists...</p>
            ) : userPlaylists.length === 0 ? (
              <div className="playlist-empty">
                <p>You haven&apos;t created any playlists yet.</p>
                <Link href="/playlists/create">+ Create Playlist</Link>
              </div>
            ) : (
              <div className="playlist-modal-list">
                {userPlaylists.map((playlist) => {
                  const isAdded = selectedPlaylistIds.includes(playlist.id);

                  return (
                    <button
                      type="button"
                      key={playlist.id}
                      className="playlist-modal-item"
                      onClick={() => togglePlaylist(playlist)}
                      disabled={playlistActionId === playlist.id}
                    >
                      <span>{playlist.title}</span>

                      <span>
                        {playlistActionId === playlist.id
                          ? "Please wait..."
                          : isAdded
                            ? "✓ Added"
                            : "+ Add"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {playlistMessage && (
              <p className="playlist-modal-message">{playlistMessage}</p>
            )}

            <div className="playlist-modal-footer">
              <Link href="/playlists/create">+ Create New Playlist</Link>

              <Link href="/playlists">View All My Playlists</Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
