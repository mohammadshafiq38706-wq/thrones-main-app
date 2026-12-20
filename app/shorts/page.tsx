"use client";

import BottomNavigation from "../components/BottomNavigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import NotificationBell from "../components/NotificationBell";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string | null;
  music_title: string | null;
  music_artist: string | null;
  views: number;
  creator: string;
  avatar: string | null;
  liked: boolean;
  saved: boolean;
  likes: number;
  comments: number;
  shares: number;
};

function Icon({ name, filled = false }: { name: string; filled?: boolean }) {
  const common = {
    width: 27,
    height: 27,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "home":
      return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" /></svg>;

    case "search":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;

    case "plus":
      return <svg {...common}><path d="M12 5v14M5 12h14" strokeWidth="2.5" /></svg>;

    case "shorts":
      return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m10 9 5 3-5 3z" /></svg>;

    case "user":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;

    case "heart":
      return <svg {...common} fill={filled ? "currentColor" : "none"}><path d="M20.8 8.7c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" /></svg>;

    case "comment":
      return <svg {...common}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-9.5A7.5 7.5 0 0 1 10.5 4h2A7.5 7.5 0 0 1 20 11.5Z" /><path d="M8 12h8M8 9h5" /></svg>;

    case "share":
      return <svg {...common}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.5 6.6-4M8.7 13.5l6.6 4" /></svg>;

    case "bookmark":
      return <svg {...common} fill={filled ? "currentColor" : "none"}><path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z" /></svg>;

    case "music":
      return <svg {...common}><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>;

    default:
      return null;
  }
}

export default function ShortsPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [commentVideo, setCommentVideo] = useState("");
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState("");
  const [playing, setPlaying] = useState("");
  const [heartAnimation, setHeartAnimation] = useState("");
  const [message, setMessage] = useState("");

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadShorts();
  }, []);

  useEffect(() => {
    if (!videos.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = entry.target.getAttribute("data-id");
        if (!id) return;

        const video = videoRefs.current[id];

        if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
          video?.play()
            .then(() => setPlaying(id))
            .catch(() => {});
        } else {
          video?.pause();
          setPlaying((current) => current === id ? "" : current);
        }
      });
    }, { threshold: [0.7] });

    document.querySelectorAll(".short-card").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [videos]);

  async function loadShorts() {
    setLoading(true);
    setMessage("");

    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id || "";
    setUserId(uid);

    const { data, error } = await supabase
      .from("videos")
      .select("*")
      .eq("status", "published")
      .eq("is_short", true)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const rows = data || [];
    const ids = rows.map((v) => v.id);
    const userIds = [...new Set(rows.map((v) => v.user_id))];

    const [profiles, likes, comments, saves, shares] = await Promise.all([
      userIds.length
        ? supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", userIds)
        : Promise.resolve({ data: [] }),

      ids.length
        ? supabase.from("video_likes").select("video_id,user_id").in("video_id", ids)
        : Promise.resolve({ data: [] }),

      ids.length
        ? supabase.from("video_comments").select("video_id").in("video_id", ids)
        : Promise.resolve({ data: [] }),

      uid && ids.length
        ? supabase.from("saved_videos").select("video_id").eq("user_id", uid).in("video_id", ids)
        : Promise.resolve({ data: [] }),

      ids.length
        ? supabase.from("video_shares").select("video_id").in("video_id", ids)
        : Promise.resolve({ data: [] }),
    ]);

    const formatted = rows.map((v) => {
      const profile = profiles.data?.find((p: any) => p.id === v.user_id);

      return {
        ...v,
        creator: profile?.display_name || profile?.username || "THRONES Creator",
        avatar: profile?.avatar_url || null,
        liked: !!likes.data?.some((l: any) => l.video_id === v.id && l.user_id === uid),
        saved: !!saves.data?.some((s: any) => s.video_id === v.id),
        likes: likes.data?.filter((l: any) => l.video_id === v.id).length || 0,
        comments: comments.data?.filter((c: any) => c.video_id === v.id).length || 0,
        shares: shares.data?.filter((s: any) => s.video_id === v.id).length || 0,
      };
    });

    setVideos(formatted);
    setLoading(false);
  }

  function formatCount(n: number) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return String(n);
  }

  async function toggleLike(video: Video) {
    if (!userId) return alert("Please login first.");

    const next = !video.liked;

    setVideos((old) => old.map((v) =>
      v.id === video.id
        ? { ...v, liked: next, likes: Math.max(0, v.likes + (next ? 1 : -1)) }
        : v
    ));

    const result = next
      ? await supabase.from("video_likes").insert({ video_id: video.id, user_id: userId })
      : await supabase.from("video_likes").delete().eq("video_id", video.id).eq("user_id", userId);

    if (result.error) {
      alert(result.error.message);
      loadShorts();
    }
  }

  async function toggleSave(video: Video) {
    if (!userId) return alert("Please login first.");

    const next = !video.saved;

    setVideos((old) => old.map((v) =>
      v.id === video.id ? { ...v, saved: next } : v
    ));

    const result = next
      ? await supabase.from("saved_videos").insert({ video_id: video.id, user_id: userId })
      : await supabase.from("saved_videos").delete().eq("video_id", video.id).eq("user_id", userId);

    if (result.error) {
      alert(result.error.message);
      loadShorts();
    }
  }

  async function shareVideo(video: Video) {
    const url = `${window.location.origin}/shorts?video=${video.id}`;
    let method: "native" | "copy_link" = "native";

    try {
      if (navigator.share) {
        await navigator.share({
          title: video.title,
          text: "Watch this Short on THRONES!",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        method = "copy_link";
        alert("Link copied!");
      }

      if (userId) {
        const { error } = await supabase.from("video_shares").insert({
          video_id: video.id,
          user_id: userId,
          share_method: method,
        });

        if (!error) {
          setVideos((old) => old.map((v) =>
            v.id === video.id ? { ...v, shares: v.shares + 1 } : v
          ));
        }
      }
    } catch (error: any) {
      if (error.name !== "AbortError") {
        alert("Unable to share this video.");
      }
    }
  }

  async function openComments(videoId: string) {
    setCommentVideo(videoId);

    const { data, error } = await supabase
      .from("video_comments")
      .select("id,comment,user_id,created_at")
      .eq("video_id", videoId)
      .order("created_at", { ascending: false });

    if (error) return alert(error.message);

    const rows = data || [];
    const ids = [...new Set(rows.map((r) => r.user_id))];

    const { data: profiles } = ids.length
      ? await supabase.from("profiles").select("id,display_name,username").in("id", ids)
      : { data: [] };

    setComments(rows.map((r) => ({
      ...r,
      creator:
        profiles?.find((p: any) => p.id === r.user_id)?.display_name ||
        "THRONES User",
    })));
  }

  async function postComment() {
    if (!userId) return alert("Please login first.");
    if (!commentText.trim()) return;

    const { error } = await supabase.from("video_comments").insert({
      video_id: commentVideo,
      user_id: userId,
      comment: commentText.trim(),
    });

    if (error) return alert(error.message);

    setCommentText("");
    await openComments(commentVideo);
    loadShorts();
  }

  function handleVideoTap(video: Video) {
    const now = Date.now();

    if (now - lastTap.current < 300) {
      if (!video.liked) {
        toggleLike(video);
        setHeartAnimation(video.id);
        setTimeout(() => setHeartAnimation(""), 750);
      }

      lastTap.current = 0;

      if (tapTimer.current) clearTimeout(tapTimer.current);
      return;
    }

    lastTap.current = now;

    tapTimer.current = setTimeout(() => {
      const el = videoRefs.current[video.id];
      if (!el) return;

      if (el.paused) {
        el.play().catch(() => {});
        setPlaying(video.id);
      } else {
        el.pause();
        setPlaying("");
      }
    }, 300);
  }

  return (
    <main className="shorts-page">

      {/* UPDATED HEADER */}

      <header className="shorts-header">

        <Link href="/" className="shorts-logo">
          THRONES
        </Link>

        <strong>SHORTS</strong>

        <div className="shorts-header-actions">

          <Link href="/search" className="shorts-search-link" aria-label="Search">
            <Icon name="search" />
          </Link>

          <NotificationBell />

          <Link href="/explore" className="shorts-explore-link">
            Explore
          </Link>

          <Link href="/profile" className="shorts-wallet">
            Profile
          </Link>

        </div>

      </header>

      {loading ? (
        <div className="shorts-loading">
          Loading Shorts...
        </div>
      ) : message ? (
        <div className="shorts-empty">
          <h2>Unable to Load Shorts</h2>
          <p>{message}</p>
          <button onClick={loadShorts}>Try Again</button>
        </div>
      ) : videos.length === 0 ? (
        <div className="shorts-empty">
          <h2>No Shorts Yet</h2>
          <p>Upload your first vertical Short.</p>
          <Link href="/create">Create Short</Link>
        </div>
      ) : (
        <section className="shorts-feed">

          {videos.map((video) => (

            <article
              className="short-card"
              data-id={video.id}
              key={video.id}
            >

              <video
                ref={(el) => {
                  videoRefs.current[video.id] = el;
                }}
                src={video.video_url}
                poster={video.thumbnail_url || undefined}
                className="short-video"
                loop
                playsInline
                preload="metadata"
                onClick={() => handleVideoTap(video)}
              />

              <div className="short-gradient" />

              {heartAnimation === video.id && (
                <div className="double-heart">
                  <Icon name="heart" filled />
                </div>
              )}

              <div className="short-top-label">
                THRONES · SHORTS
              </div>

              <div className="short-actions">

                <button
                  className={`engage-button ${video.liked ? "engaged liked" : ""}`}
                  onClick={() => toggleLike(video)}
                  aria-label="Like video"
                >
                  <span className="engage-icon">
                    <Icon name="heart" filled={video.liked} />
                  </span>
                  <small>{formatCount(video.likes)}</small>
                </button>

                <button
                  className="engage-button"
                  onClick={() => openComments(video.id)}
                  aria-label="Comments"
                >
                  <span className="engage-icon">
                    <Icon name="comment" />
                  </span>
                  <small>{formatCount(video.comments)}</small>
                </button>

                <button
                  className="engage-button"
                  onClick={() => shareVideo(video)}
                  aria-label="Share video"
                >
                  <span className="engage-icon">
                    <Icon name="share" />
                  </span>
                  <small>{formatCount(video.shares)}</small>
                </button>

                <button
                  className={`engage-button ${video.saved ? "engaged saved" : ""}`}
                  onClick={() => toggleSave(video)}
                  aria-label="Save video"
                >
                  <span className="engage-icon">
                    <Icon name="bookmark" filled={video.saved} />
                  </span>
                  <small>{video.saved ? "Saved" : "Save"}</small>
                </button>

                <button
                  className="engage-button music-button"
                  onClick={() => alert(
                    video.music_title
                      ? `${video.music_title} — ${video.music_artist || "Original Audio"}`
                      : "Original Audio"
                  )}
                  aria-label="Music information"
                >
                  <span className="engage-icon">
                    <Icon name="music" />
                  </span>
                  <small>Music</small>
                </button>

              </div>

              <div className="short-details">

                {/* CLICKABLE CREATOR PROFILE */}

                <Link
                  href={`/user/${video.user_id}`}
                  className="short-creator"
                >

                  {video.avatar ? (
                    <img src={video.avatar} alt="" />
                  ) : (
                    <div className="short-avatar">T</div>
                  )}

                  <strong>{video.creator}</strong>

                </Link>

                <h3>{video.title}</h3>

                <p>{video.description}</p>

                <div className="short-music">
                  <Icon name="music" />
                  <span>
                    {video.music_title || "Original Audio"}
                  </span>
                </div>

                <small>
                  {formatCount(Number(video.views || 0))} views
                </small>

              </div>

              {playing === video.id && (
                <div className="short-playing-dot" />
              )}

            </article>

          ))}

        </section>
      )}

      {/* COMMENTS */}

      {commentVideo && (
        <div
          className="comment-overlay"
          onClick={() => setCommentVideo("")}
        >
          <div
            className="comment-panel"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="comment-heading">
              <strong>Comments</strong>
              <button onClick={() => setCommentVideo("")}>
                ✕
              </button>
            </div>

            <div className="comment-list">

              {comments.length === 0 ? (
                <p>No comments yet. Be the first!</p>
              ) : (
                comments.map((c) => (
                  <div className="comment-item" key={c.id}>
                    <strong>{c.creator}</strong>
                    <p>{c.comment}</p>
                  </div>
                ))
              )}

            </div>

            <div className="comment-input">

              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                maxLength={2000}
              />

              <button onClick={postComment}>
                Post
              </button>

            </div>

          </div>
        </div>
      )}

      {/* BOTTOM NAVIGATION */}

      <nav className="thrones-bottom-nav">

        <Link href="/">
          <Icon name="home" />
          <small>Home</small>
        </Link>

        <Link href="/explore">
          <Icon name="search" />
          <small>Explore</small>
        </Link>

        <Link href="/create" className="nav-create">
          <Icon name="plus" />
        </Link>

        <Link href="/shorts" className="nav-active">
          <Icon name="shorts" />
          <small>Shorts</small>
        </Link>

        <Link href="/profile">
          <Icon name="user" />
          <small>Profile</small>
        </Link>

      </nav>

    </main>
  );
}