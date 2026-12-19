"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type ShortVideo = {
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
};

export default function ShortsPage() {
  const [videos, setVideos] = useState<ShortVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState("");
  const [commentVideo, setCommentVideo] = useState("");
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState("");
  const [userId, setUserId] = useState("");
  const [earning, setEarning] = useState(0);
  const [message, setMessage] = useState("");

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    loadShorts();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("data-id");
          if (!id) return;

          const video = videoRefs.current[id];

          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            setActiveVideo(id);
            video?.play().catch(() => {});
          } else {
            video?.pause();
          }
        });
      },
      { threshold: [0.65] }
    );

    document.querySelectorAll(".short-card").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [videos]);

  async function loadShorts() {
    setLoading(true);

    const { data: auth } = await supabase.auth.getUser();
    const currentUser = auth.user?.id || "";
    setUserId(currentUser);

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
    const users = [...new Set(rows.map((v) => v.user_id))];

    const [profilesResult, likesResult, commentsResult, savesResult, earningsResult] =
      await Promise.all([
        users.length
          ? supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", users)
          : Promise.resolve({ data: [] }),
        ids.length
          ? supabase.from("video_likes").select("video_id,user_id").in("video_id", ids)
          : Promise.resolve({ data: [] }),
        ids.length
          ? supabase.from("video_comments").select("video_id").in("video_id", ids)
          : Promise.resolve({ data: [] }),
        currentUser && ids.length
          ? supabase.from("saved_videos").select("video_id").eq("user_id", currentUser).in("video_id", ids)
          : Promise.resolve({ data: [] }),
        currentUser
          ? supabase.from("earning_transactions").select("amount").eq("user_id", currentUser).in("earning_type", ["watch", "creator"]).in("status", ["pending", "approved", "paid"])
          : Promise.resolve({ data: [] })
      ]);

    const profiles = profilesResult.data || [];
    const likes = likesResult.data || [];
    const commentRows = commentsResult.data || [];
    const saves = savesResult.data || [];

    const formatted = rows.map((v) => {
      const profile = profiles.find((p: any) => p.id === v.user_id);

      return {
        ...v,
        creator: profile?.display_name || profile?.username || "THRONES Creator",
        avatar: profile?.avatar_url || null,
        liked: likes.some((l: any) => l.video_id === v.id && l.user_id === currentUser),
        saved: saves.some((s: any) => s.video_id === v.id),
        likes: likes.filter((l: any) => l.video_id === v.id).length,
        comments: commentRows.filter((c: any) => c.video_id === v.id).length,
      };
    });

    setVideos(formatted);

    const total = (earningsResult.data || []).reduce(
      (sum: number, item: any) => sum + Number(item.amount || 0),
      0
    );

    setEarning(total);
    setLoading(false);
  }

  async function toggleLike(video: ShortVideo) {
    if (!userId) {
      alert("Like karne ke liye login karein.");
      return;
    }

    const liked = !video.liked;

    setVideos((old) =>
      old.map((v) =>
        v.id === video.id
          ? { ...v, liked, likes: v.likes + (liked ? 1 : -1) }
          : v
      )
    );

    if (liked) {
      const { error } = await supabase.from("video_likes").insert({
        video_id: video.id,
        user_id: userId,
      });

      if (error) {
        alert(error.message);
        loadShorts();
      }
    } else {
      const { error } = await supabase
        .from("video_likes")
        .delete()
        .eq("video_id", video.id)
        .eq("user_id", userId);

      if (error) {
        alert(error.message);
        loadShorts();
      }
    }
  }

  async function toggleSave(video: ShortVideo) {
    if (!userId) {
      alert("Save karne ke liye login karein.");
      return;
    }

    if (video.saved) {
      const { error } = await supabase
        .from("saved_videos")
        .delete()
        .eq("video_id", video.id)
        .eq("user_id", userId);

      if (error) return alert(error.message);
    } else {
      const { error } = await supabase.from("saved_videos").insert({
        video_id: video.id,
        user_id: userId,
      });

      if (error) return alert(error.message);
    }

    setVideos((old) =>
      old.map((v) => v.id === video.id ? { ...v, saved: !v.saved } : v)
    );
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
      ? await supabase.from("profiles").select("id,display_name,username,avatar_url").in("id", ids)
      : { data: [] };

    setComments(rows.map((r) => ({
      ...r,
      creator: profiles?.find((p: any) => p.id === r.user_id)?.display_name || "THRONES User"
    })));
  }

  async function postComment() {
    if (!userId) return alert("Comment karne ke liye login karein.");
    if (!commentText.trim()) return;

    const { error } = await supabase.from("video_comments").insert({
      video_id: commentVideo,
      user_id: userId,
      comment: commentText.trim(),
    });

    if (error) return alert(error.message);

    setCommentText("");
    openComments(commentVideo);
    loadShorts();
  }

  async function shareVideo(video: ShortVideo) {
    const url = `${window.location.origin}/shorts?video=${video.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: video.title,
          text: "Watch this Short on THRONES!",
          url,
        });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      alert("Video link copied!");
    }
  }

  function formatCount(num: number) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return String(num);
  }

  return (
    <main className="shorts-page">

      <header className="shorts-header">
        <Link href="/" className="shorts-logo">THRONES</Link>
        <span>SHORTS</span>
        <Link href="/profile" className="shorts-wallet">
          ₹{earning.toFixed(2)}
        </Link>
      </header>

      {loading ? (
        <div className="shorts-loading">Loading Shorts...</div>
      ) : videos.length === 0 ? (
        <div className="shorts-empty">
          <h2>No Shorts Yet</h2>
          <p>Upload your first vertical Short on THRONES.</p>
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
                ref={(el) => { videoRefs.current[video.id] = el; }}
                src={video.video_url}
                poster={video.thumbnail_url || undefined}
                className="short-video"
                loop
                playsInline
                preload="metadata"
                onClick={() => {
                  const el = videoRefs.current[video.id];
                  if (!el) return;
                  el.paused ? el.play() : el.pause();
                }}
              />

              <div className="short-gradient" />

              <div className="short-top-label">THRONES • SHORTS</div>

              <div className="short-actions">
                <button onClick={() => toggleLike(video)}>
                  <span className={video.liked ? "liked" : ""}>
                    {video.liked ? "♥" : "♡"}
                  </span>
                  <small>{formatCount(video.likes)}</small>
                </button>

                <button onClick={() => openComments(video.id)}>
                  <span>💬</span>
                  <small>{formatCount(video.comments)}</small>
                </button>

                <button onClick={() => shareVideo(video)}>
                  <span>➤</span>
                  <small>Share</small>
                </button>

                <button onClick={() => toggleSave(video)}>
                  <span className={video.saved ? "saved" : ""}>
                    {video.saved ? "★" : "☆"}
                  </span>
                  <small>{video.saved ? "Saved" : "Save"}</small>
                </button>

                <button onClick={() => alert(
                  video.music_title
                    ? `${video.music_title} — ${video.music_artist || "Original Audio"}`
                    : "Original Audio"
                )}>
                  <span>♫</span>
                  <small>Music</small>
                </button>
              </div>

              <div className="short-details">
                <div className="short-creator">
                  {video.avatar ? (
                    <img src={video.avatar} alt="" />
                  ) : (
                    <div className="short-avatar">T</div>
                  )}
                  <strong>{video.creator}</strong>
                </div>

                <h3>{video.title}</h3>
                <p>{video.description}</p>

                <div className="short-music">
                  ♫ {video.music_title || "Original Audio"}
                  {video.music_artist ? ` • ${video.music_artist}` : ""}
                </div>

                <small>{formatCount(Number(video.views || 0))} views</small>
              </div>

              {activeVideo === video.id && (
                <div className="short-play-indicator">▶</div>
              )}
            </article>
          ))}
        </section>
      )}

      {commentVideo && (
        <div className="comment-overlay" onClick={() => setCommentVideo("")}>
          <div className="comment-panel" onClick={(e) => e.stopPropagation()}>
            <div className="comment-heading">
              <strong>Comments</strong>
              <button onClick={() => setCommentVideo("")}>✕</button>
            </div>

            <div className="comment-list">
              {comments.length === 0 ? (
                <p>No comments yet. Be the first!</p>
              ) : comments.map((c) => (
                <div className="comment-item" key={c.id}>
                  <strong>{c.creator}</strong>
                  <p>{c.comment}</p>
                </div>
              ))}
            </div>

            <div className="comment-input">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                maxLength={2000}
              />
              <button onClick={postComment}>Post</button>
            </div>
          </div>
        </div>
      )}

      <nav className="thrones-bottom-nav">
        <Link href="/">⌂<small>Home</small></Link>
        <Link href="/explore">⌕<small>Explore</small></Link>
        <Link href="/create" className="nav-create">＋<small>Create</small></Link>
        <Link href="/shorts" className="nav-active">▣<small>Shorts</small></Link>
        <Link href="/profile">♙<small>Profile</small></Link>
      </nav>

    </main>
  );
}