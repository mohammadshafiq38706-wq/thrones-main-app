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

  // View Tracking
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

  // Playlist States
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
  }, [videoId]);

  // Guest Viewer ID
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

  // Record Real View
  async function recordView() {
    if (viewSubmittedRef.current) return;
    if (!videoId || trackingVideoRef.current !== videoId) return;
    if (watchSecondsRef.current < 10) return;

    viewSubmittedRef.current = true;

    try {
      const viewerKey = getGuestViewerKey();

      const { data, error } = await supabase.rpc(
        "record_video_view",
        {
          p_video_id: videoId,
          p_viewer_key: viewerKey,
          p_watch_seconds: Math.floor(watchSecondsRef.current),
        }
      );

      if (error) {
        console.error("View tracking error:", error);
        viewSubmittedRef.current = false;
        return;
      }

      if (data === true) {
        setVideo((previous) => {
          if (!previous || previous.id !== videoId) {
            return previous;
          }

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

  function handleTimeUpdate(
    event: SyntheticEvent<HTMLVideoElement>
  ) {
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

    const result = data.map((comment) => ({
      ...comment,
      profile: profiles.find(
        (profile) => profile.id === comment.user_id
      ),
    }));

    setComments(result);
  }

  // OPEN PLAYLIST MODAL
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

        const { data: existing, error: existingError } =
          await supabase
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

    } catch (error: any) {
      console.error("Playlist loading error:", error);
      setPlaylistMessage(
        error.message || "Playlists load nahi ho payi."
      );
    } finally {
      setPlaylistLoading(false);
    }
  }

  // ADD OR REMOVE VIDEO FROM PLAYLIST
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
        const { error } = await supabase
          .from("playlist_videos")
          .insert({
            playlist_id: playlist.id,
            video_id: videoId,
          });

        if (error) throw error;

        setSelectedPlaylistIds((previous) => [
          ...previous,
          playlist.id,
        ]);

        setPlaylistMessage("Video added to playlist successfully.");
      }
    } catch (error: any) {
      console.error("Playlist update error:", error);
      setPlaylistMessage(
        error.message || "Playlist update nahi ho payi."
      );
    } finally {
      setPlaylistActionId("");
    }
  }

  async function handleLike() {
    if (!userId) {
      router.push("/login");
      return;
    }

    if (liked) {
      const { error } = await supabase
        .from("video_likes")
        .delete()
        .eq("video_id", videoId)
        .eq("user_id", userId);

      if (!error) {
        setLiked(false);
        setLikesCount((count) => Math.max(0, count - 1));
      }
    } else {
      const { error } = await supabase
        .from("video_likes")
        .insert({
          video_id: videoId,
          user_id: userId,
        });

      if (!error) {
        setLiked(true);
        setLikesCount((count) => count + 1);
      }
    }
  }

  async function handleSave() {
    if (!userId) {
      router.push("/login");
      return;
    }

    if (saved) {
      const { error } = await supabase
        .from("saved_videos")
        .delete()
        .eq("video_id", videoId)
        .eq("user_id", userId);

      if (!error) setSaved(false);
    } else {
      const { error } = await supabase
        .from("saved_videos")
        .insert({
          video_id: videoId,
          user_id: userId,
        });

      if (!error) setSaved(true);
    }
  }

  async function handleFollow() {
    if (!userId) {
      router.push("/login");
      return;
    }

    if (!creator || creator.id === userId) return;

    if (following) {
      const { error } = await supabase
        .from("creator_follows")
        .delete()
        .eq("follower_id", userId)
        .eq("creator_id", creator.id);

      if (!error) setFollowing(false);
    } else {
      const { error } = await supabase
        .from("creator_follows")
        .insert({
          follower_id: userId,
          creator_id: creator.id,
        });

      if (!error) setFollowing(true);
    }
  }

  async function handleComment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId) {
      router.push("/login");
      return;
    }

    const text = commentText.trim();

    if (!text) return;

    setSendingComment(true);

    const { error } = await supabase
      .from("video_comments")
      .insert({
        video_id: videoId,
        user_id: userId,
        comment_text: text,
      });

    if (!error) {
      setCommentText("");
      await loadComments();
    } else {
      alert("Comment could not be posted.");
    }

    setSendingComment(false);
  }

  async function handleShare() {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: video?.title || "THRONES Video",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Video link copied!");
      }
    } catch {
      // Sharing cancelled
    }
  }

  if (loading) {
    return (
      <div className="watch-loading">
        <div className="watch-loader" />
        <p>Loading Video...</p>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="watch-loading">
        <h2>Video Not Found</h2>
        <p>This video may have been removed or is unavailable.</p>
        <Link href="/">Back to Home</Link>
      </div>
    );
  }

  const creatorName =
    creator?.display_name || "THRONES Creator";

  return (
    <main className="watch-page">

      <header className="watch-header">
        <Link href="/" className="watch-logo">
          THRONES<span>.</span>
        </Link>

        <Link href="/profile" className="watch-profile-link">
          My Profile
        </Link>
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
              onPause={handleVideoPause}
              onSeeking={() => {
                lastTimeRef.current = null;
              }}
              onTimeUpdate={handleTimeUpdate}
            />
          </div>

          <div className="watch-details">

            <h1>{video.title}</h1>

            <p className="watch-views">
              {Number(video.views || 0).toLocaleString()} views
              {" · "}
              {new Date(video.created_at).toLocaleDateString()}
            </p>

            {creator && (
              <div className="watch-creator">

                <Link
                  href={`/user/${creator.id}`}
                  className="watch-creator-info"
                >
                  {creator.avatar_url ? (
                    <img
                      src={creator.avatar_url}
                      alt={creatorName}
                    />
                  ) : (
                    <div className="watch-avatar-placeholder">
                      {creatorName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div>
                    <strong>{creatorName}</strong>
                    <span>
                      @{creator.username || "thronesuser"}
                    </span>
                  </div>
                </Link>

                {userId !== creator.id && (
                  <button
                    className={`watch-follow-btn ${
                      following ? "following" : ""
                    }`}
                    onClick={handleFollow}
                  >
                    {following ? "Following" : "Follow"}
                  </button>
                )}

              </div>
            )}

            <div className="watch-actions">

              <button
                className={liked ? "selected" : ""}
                onClick={handleLike}
              >
                {liked ? "♥" : "♡"} {likesCount.toLocaleString()}
              </button>

              <button onClick={handleShare}>
                ↗ Share
              </button>

              <button
                className={saved ? "selected" : ""}
                onClick={handleSave}
              >
                {saved ? "★ Saved" : "☆ Save"}
              </button>

              <button
                onClick={openPlaylistModal}
                className="watch-playlist-btn"
              >
                ▤ Add to Playlist
              </button>

            </div>

            <div className="watch-description">
              <h3>Description</h3>
              <p>
                {video.description || "No description available."}
              </p>
            </div>

          </div>

          <section className="watch-comments">

            <h2>
              Comments ({comments.length})
            </h2>

            <form
              className="watch-comment-form"
              onSubmit={handleComment}
            >
              <input
                type="text"
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={2000}
              />

              <button
                type="submit"
                disabled={sendingComment || !commentText.trim()}
              >
                {sendingComment ? "Posting..." : "Post"}
              </button>
            </form>

            <div className="watch-comment-list">

              {comments.length === 0 ? (
                <p className="watch-no-comments">
                  No comments yet. Be the first to comment!
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    className="watch-comment"
                    key={comment.id}
                  >

                    {comment.profile?.avatar_url ? (
                      <img
                        src={comment.profile.avatar_url}
                        alt="User"
                      />
                    ) : (
                      <div className="watch-comment-avatar">
                        {(comment.profile?.display_name || "U")
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                    <div className="watch-comment-body">
                      <strong>
                        {comment.profile?.display_name || "THRONES User"}
                      </strong>

                      <p>{comment.comment_text}</p>

                      <span>
                        {new Date(comment.created_at).toLocaleString()}
                      </span>
                    </div>

                  </div>
                ))
              )}

            </div>

          </section>

        </section>

        <aside className="watch-related">

          <h2>More Videos</h2>

          {relatedVideos.map((item) => (
            <Link
              href={`/watch/${item.id}`}
              className="watch-related-card"
              key={i              key={item.id}
            >
              {item.thumbnail_url ? (
                <img
                  src={item.thumbnail_url}
                  alt={item.title}
                />
              ) : (
                <div className="watch-related-placeholder">
                  THRONES
                </div>
              )}

              <div>
                <strong>{item.title}</strong>
                <span>
                  {Number(item.views || 0).toLocaleString()} views
                </span>
              </div>
            </Link>
          ))}

        </aside>

      </div>

      {/* PLAYLIST MODAL */}
      {playlistModalOpen && (
        <div
          className="playlist-modal-overlay"
          onClick={() => setPlaylistModalOpen(false)}
        >
          <div
            className="playlist-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="playlist-modal-header">
              <h2>Add to Playlist</h2>

              <button
                onClick={() => setPlaylistModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <Link
              href="/playlists/create"
              className="playlist-create-link"
            >
              ＋ Create New Playlist
            </Link>

            {playlistLoading ? (
              <p className="playlist-modal-message">
                Loading playlists...
              </p>
            ) : userPlaylists.length === 0 ? (
              <p className="playlist-modal-message">
                You haven't created any playlists yet.
              </p>
            ) : (
              <div className="playlist-modal-list">
                {userPlaylists.map((playlist) => {
                  const isAdded =
                    selectedPlaylistIds.includes(playlist.id);

                  return (
                    <button
                      key={playlist.id}
                      className={`playlist-modal-item ${
                        isAdded ? "added" : ""
                      }`}
                      onClick={() => togglePlaylist(playlist)}
                      disabled={playlistActionId === playlist.id}
                    >
                      <span>
                        <strong>{playlist.title}</strong>
                        <small>
                          {playlist.visibility === "public"
                            ? "Public"
                            : "Private"}
                        </small>
                      </span>

                      <span>

                      <span>
                        {playlistActionId === playlist.id
                          ? "..."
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
              <p className="playlist-modal-message">
                {playlistMessage}
              </p>
            )}

            <Link
              href="/playlists"
              className="playlist-view-all"
            >
              View All My Playlists
            </Link>
          </div>
        </div>
      )}

    </main>
  );
}