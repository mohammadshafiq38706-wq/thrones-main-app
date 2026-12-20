"use client";

import "./shorts.css";
import BottomNavigation from "../components/BottomNavigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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

type Comment = {
  id: string;
  comment: string;
  user_id: string;
  created_at: string;
  creator: string;
  isGif?: boolean;
};

const EMOJIS = [
  "😀", "😂", "🥰", "😍", "😎", "🤩",
  "😊", "❤️", "🔥", "👏", "🙌", "💯",
  "🤣", "😭", "😘", "🥳", "😮", "😢",
  "👍", "👎", "💖", "✨", "🎉", "🚀",
  "💪", "🤝", "🙏", "💀", "🌟", "😇",
];

function Icon({
  name,
  filled = false,
}: {
  name: string;
  filled?: boolean;
}) {
  const common = {
    width: 25,
    height: 25,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );

    case "heart":
      return (
        <svg {...common} fill={filled ? "currentColor" : "none"}>
          <path d="M20.8 8.7c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" />
        </svg>
      );

    case "comment":
      return (
        <svg {...common}>
          <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-9.5A7.5 7.5 0 0 1 10.5 4h2A7.5 7.5 0 0 1 20 11.5Z" />
        </svg>
      );

    case "share":
      return (
        <svg {...common}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.7 10.5 6.6-4M8.7 13.5l6.6 4" />
        </svg>
      );

    case "bookmark":
      return (
        <svg {...common} fill={filled ? "currentColor" : "none"}>
          <path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z" />
        </svg>
      );

    case "music":
      return (
        <svg {...common}>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );

    case "play":
      return (
        <svg {...common}>
          <path d="m8 5 11 7-11 7z" fill="currentColor" />
        </svg>
      );

    case "pause":
      return (
        <svg {...common}>
          <path d="M8 5v14M16 5v14" strokeWidth="3" />
        </svg>
      );

    default:
      return null;
  }
}

export default function ShortsPage() {
  const searchParams = useSearchParams();

  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");

  const [commentVideo, setCommentVideo] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifInput, setShowGifInput] = useState(false);
  const [gifUrl, setGifUrl] = useState("");

  const [playing, setPlaying] = useState("");
  const [heartAnimation, setHeartAnimation] = useState("");
  const [message, setMessage] = useState("");
  const [posting, setPosting] = useState(false);

  const videoRefs = useRef<
    Record<string, HTMLVideoElement | null>
  >({});

  const lastTap = useRef(0);

  const tapTimer = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  useEffect(() => {
    loadShorts();
  }, []);

  // Automatic video playback

  useEffect(() => {
    if (!videos.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("data-id");

          if (!id) return;

          const video = videoRefs.current[id];

          if (
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.7
          ) {
            video?.play()
              .then(() => setPlaying(id))
              .catch(() => {});
          } else {
            video?.pause();

            setPlaying((current) =>
              current === id ? "" : current
            );
          }
        });
      },
      { threshold: [0.7] }
    );

    document.querySelectorAll(".short-card").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [videos]);

  // Load Shorts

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

    const userIds = [
      ...new Set(rows.map((v) => v.user_id)),
    ];

    const [
      profiles,
      likes,
      commentsResult,
      saves,
      shares,
    ] = await Promise.all([
      userIds.length
        ? supabase
            .from("profiles")
            .select("id,username,display_name,avatar_url")
            .in("id", userIds)
        : Promise.resolve({ data: [] }),

      ids.length
        ? supabase
            .from("video_likes")
            .select("video_id,user_id")
            .in("video_id", ids)
        : Promise.resolve({ data: [] }),

      ids.length
        ? supabase
            .from("video_comments")
            .select("video_id")
            .in("video_id", ids)
        : Promise.resolve({ data: [] }),

      uid && ids.length
        ? supabase
            .from("saved_videos")
            .select("video_id")
            .eq("user_id", uid)
            .in("video_id", ids)
        : Promise.resolve({ data: [] }),

      ids.length
        ? supabase
            .from("video_shares")
            .select("video_id")
            .in("video_id", ids)
        : Promise.resolve({ data: [] }),
    ]);

    const formatted: Video[] = rows.map((v) => {
      const profile = profiles.data?.find(
        (p: any) => p.id === v.user_id
      );

      return {
        ...v,

        creator:
          profile?.display_name ||
          profile?.username ||
          "THRONES Creator",

        avatar: profile?.avatar_url || null,

        liked: !!likes.data?.some(
          (l: any) =>
            l.video_id === v.id &&
            l.user_id === uid
        ),

        saved: !!saves.data?.some(
          (s: any) => s.video_id === v.id
        ),

        likes:
          likes.data?.filter(
            (l: any) => l.video_id === v.id
          ).length || 0,

        comments:
          commentsResult.data?.filter(
            (c: any) => c.video_id === v.id
          ).length || 0,

        shares:
          shares.data?.filter(
            (s: any) => s.video_id === v.id
          ).length || 0,
      };
    });

    setVideos(formatted);
    setLoading(false);
  }

  // Format counts

  function formatCount(n: number) {
    if (n >= 1000000) {
      return (n / 1000000).toFixed(1) + "M";
    }

    if (n >= 1000) {
      return (n / 1000).toFixed(1) + "K";
    }

    return String(n);
  }
  // LIKE SHORT

  async function toggleLike(video: Video) {
    if (!userId) {
      alert("Please login first.");
      return;
    }

    const next = !video.liked;

    setVideos((old) =>
      old.map((v) =>
        v.id === video.id
          ? {
              ...v,
              liked: next,
              likes: Math.max(
                0,
                v.likes + (next ? 1 : -1)
              ),
            }
          : v
      )
    );

    const result = next
      ? await supabase.from("video_likes").insert({
          video_id: video.id,
          user_id: userId,
        })
      : await supabase
          .from("video_likes")
          .delete()
          .eq("video_id", video.id)
          .eq("user_id", userId);

    if (result.error) {
      alert(result.error.message);
      loadShorts();
    }
  }

  // SAVE SHORT

  async function toggleSave(video: Video) {
    if (!userId) {
      alert("Please login first.");
      return;
    }

    const next = !video.saved;

    setVideos((old) =>
      old.map((v) =>
        v.id === video.id
          ? { ...v, saved: next }
          : v
      )
    );

    const result = next
      ? await supabase.from("saved_videos").insert({
          video_id: video.id,
          user_id: userId,
        })
      : await supabase
          .from("saved_videos")
          .delete()
          .eq("video_id", video.id)
          .eq("user_id", userId);

    if (result.error) {
      alert(result.error.message);
      loadShorts();
    }
  }

  // SHARE SHORT

  async function shareVideo(video: Video) {
    const url =
      `${window.location.origin}/shorts?video=${video.id}`;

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
        const { error } = await supabase
          .from("video_shares")
          .insert({
            video_id: video.id,
            user_id: userId,
            share_method: method,
          });

        if (!error) {
          setVideos((old) =>
            old.map((v) =>
              v.id === video.id
                ? { ...v, shares: v.shares + 1 }
                : v
            )
          );
        }
      }
    } catch (error: any) {
      if (error.name !== "AbortError") {
        alert("Unable to share this video.");
      }
    }
  }

  // OPEN COMMENTS

  async function openComments(videoId: string) {
    setCommentVideo(videoId);
    setCommentText("");
    setGifUrl("");
    setShowEmojiPicker(false);
    setShowGifInput(false);

    const { data, error } = await supabase
      .from("video_comments")
      .select("id,comment,user_id,created_at")
      .eq("video_id", videoId)
      .order("created_at", { ascending: false });

    if (error) {
      alert(error.message);
      return;
    }

    const rows = data || [];

    const ids = [
      ...new Set(rows.map((r) => r.user_id)),
    ];

    const { data: profiles } = ids.length
      ? await supabase
          .from("profiles")
          .select("id,display_name,username,avatar_url")
          .in("id", ids)
      : { data: [] };

    setComments(
      rows.map((r) => {
        const profile = profiles?.find(
          (p: any) => p.id === r.user_id
        );

        return {
          ...r,
          creator:
            profile?.display_name ||
            profile?.username ||
            "THRONES User",
          isGif: r.comment.startsWith("GIF:"),
        };
      })
    );
  }

  // EMOJI SELECT

  function selectEmoji(emoji: string) {
    setCommentText((old) => old + emoji);
    setShowEmojiPicker(false);
  }

  // POST TEXT OR GIF COMMENT

  async function postComment() {
    if (!userId) {
      alert("Please login first.");
      return;
    }

    if (posting) return;

    const text = commentText.trim();
    const gif = gifUrl.trim();

    if (!text && !gif) return;

    let finalComment = text;

    if (gif) {
      try {
        const parsed = new URL(gif);

        if (
          parsed.protocol !== "https:" ||
          !/\.(gif)(\?.*)?$/i.test(parsed.href)
        ) {
          alert(
            "Please enter a direct HTTPS GIF image URL ending in .gif"
          );
          return;
        }

        finalComment = `GIF:${parsed.href}`;

        if (text) {
          finalComment += ` ${text}`;
        }
      } catch {
        alert("Please enter a valid GIF URL.");
        return;
      }
    }

    setPosting(true);

    const { error } = await supabase
      .from("video_comments")
      .insert({
        video_id: commentVideo,
        user_id: userId,
        comment: finalComment,
      });

    setPosting(false);

    if (error) {
      alert(error.message);
      return;
    }

    setCommentText("");
    setGifUrl("");
    setShowGifInput(false);
    setShowEmojiPicker(false);

    await openComments(commentVideo);
    await loadShorts();
  }

  // DOUBLE TAP LIKE / SINGLE TAP PLAY

  function handleVideoTap(video: Video) {
    const now = Date.now();

    if (now - lastTap.current < 300) {
      if (!video.liked) {
        toggleLike(video);
      }

      setHeartAnimation(video.id);

      setTimeout(() => {
        setHeartAnimation("");
      }, 750);

      lastTap.current = 0;

      if (tapTimer.current) {
        clearTimeout(tapTimer.current);
      }

      return;
    }

    lastTap.current = now;

    tapTimer.current = setTimeout(() => {
      const el = videoRefs.current[video.id];

      if (!el) return;

      if (el.paused) {
        el.play()
          .then(() => setPlaying(video.id))
          .catch(() => {});
      } else {
        el.pause();
        setPlaying("");
      }
    }, 300);
  }

  // CLOSE COMMENT PANEL

  function closeComments() {
    setCommentVideo("");
    setCommentText("");
    setGifUrl("");
    setShowEmojiPicker(false);
    setShowGifInput(false);
  }

  // GIF IMAGE RENDER DATA

  function getGifUrl(comment: string) {
    if (!comment.startsWith("GIF:")) return null;

    const match = comment.match(
      /^GIF:(https:\/\/\S+?\.gif(?:\?\S*)?)/i
    );

    return match?.[1] || null;
  }

  function getCommentText(comment: string) {
    if (!comment.startsWith("GIF:")) return comment;

    return comment.replace(
      /^GIF:https:\/\/\S+?\.gif(?:\?\S*)?\s*/i,
      ""
    );
  }
  // OPEN SHORT FROM SHARED LINK

  useEffect(() => {
    const selectedId = searchParams.get("video");

    if (!selectedId || !videos.length) return;

    const timer = setTimeout(() => {
      const element = document.querySelector(
        `[data-id="${selectedId}"]`
      );

      element?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [videos, searchParams]);

  const activeVideo = videos.find(
    (video) => video.id === commentVideo
  );

  return (
    <main className="shorts-page">

      {/* HEADER */}

      <header className="shorts-header">

        <Link href="/" className="shorts-logo">
          THRONES
        </Link>

        <strong>SHORTS</strong>

        <div className="shorts-header-actions">

          <Link
            href="/search"
            className="shorts-search-link"
            aria-label="Search"
          >
            <Icon name="search" />
          </Link>

          <NotificationBell />

          <Link
            href="/explore"
            className="shorts-explore-link"
          >
            Explore
          </Link>

          <Link
            href="/profile"
            className="shorts-wallet"
          >
            Profile
          </Link>

        </div>

      </header>

      {/* LOADING */}

      {loading ? (

        <div className="shorts-loading">
          <div className="shorts-loader" />
          <h3>Loading THRONES Shorts...</h3>
          <p>Preparing your entertainment</p>
        </div>

      ) : message ? (

        <div className="shorts-empty">
          <h2>Unable to Load Shorts</h2>
          <p>{message}</p>
          <button onClick={loadShorts}>
            Try Again
          </button>
        </div>

      ) : videos.length === 0 ? (

        <div className="shorts-empty">
          <h2>No Shorts Yet</h2>
          <p>Be the first creator to upload a Short.</p>

          <Link href="/create">
            Create Your First Short
          </Link>
        </div>

      ) : (

        /* SHORTS FEED */

        <section className="shorts-feed">

          {videos.map((video) => (

            <article
              className="short-card"
              data-id={video.id}
              key={video.id}
            >

              {/* VIDEO */}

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

              {/* PLAY / PAUSE */}

              {playing !== video.id && (
                <div className="short-play-indicator">
                  <Icon name="play" />
                </div>
              )}

              {/* DOUBLE TAP HEART */}

              {heartAnimation === video.id && (
                <div className="double-heart">
                  <Icon name="heart" filled />
                </div>
              )}

              <div className="short-top-label">
                THRONES · SHORTS
              </div>

              {/* ACTION BUTTONS */}

              <div className="short-actions">

                <button
                  className={`engage-button ${
                    video.liked ? "engaged liked" : ""
                  }`}
                  onClick={() => toggleLike(video)}
                  aria-label="Like video"
                >
                  <span className="engage-icon">
                    <Icon
                      name="heart"
                      filled={video.liked}
                    />
                  </span>

                  <small>
                    {formatCount(video.likes)}
                  </small>
                </button>

                <button
                  className="engage-button"
                  onClick={() => openComments(video.id)}
                  aria-label="Comments"
                >
                  <span className="engage-icon">
                    <Icon name="comment" />
                  </span>

                  <small>
                    {formatCount(video.comments)}
                  </small>
                </button>

                <button
                  className="engage-button"
                  onClick={() => shareVideo(video)}
                  aria-label="Share video"
                >
                  <span className="engage-icon">
                    <Icon name="share" />
                  </span>

                  <small>
                    {formatCount(video.shares)}
                  </small>
                </button>

                <button
                  className={`engage-button ${
                    video.saved ? "engaged saved" : ""
                  }`}
                  onClick={() => toggleSave(video)}
                  aria-label="Save video"
                >
                  <span className="engage-icon">
                    <Icon
                      name="bookmark"
                      filled={video.saved}
                    />
                  </span>

                  <small>
                    {video.saved ? "Saved" : "Save"}
                  </small>
                </button>

                <button
                  className="engage-button music-button"
                  onClick={() =>
                    alert(
                      video.music_title
                        ? `${video.music_title} — ${
                            video.music_artist || "Original Audio"
                          }`
                        : "Original Audio"
                    )
                  }
                >
                  <span className="engage-icon">
                    <Icon name="music" />
                  </span>

                  <small>Music</small>
                </button>

              </div>

              {/* VIDEO DETAILS */}

              <div className="short-details">

                <Link
                  href={`/user/${video.user_id}`}
                  className="short-creator"
                >

                  {video.avatar ? (
                    <img
                      src={video.avatar}
                      alt={video.creator}
                    />
                  ) : (
                    <div className="short-avatar">
                      {video.creator.charAt(0).toUpperCase()}
                    </div>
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

      {/* COMMENTS OVERLAY */}

      {commentVideo && (

        <div
          className="comment-overlay"
          onClick={closeComments}
        >

          <div
            className="comment-panel"
            onClick={(e) => e.stopPropagation()}
          >

            {/* COMMENT HEADER */}

            <div className="comment-heading">

              <div>
                <strong>Comments</strong>

                <small>
                  {comments.length} conversations
                </small>
              </div>

              <button
                onClick={closeComments}
                aria-label="Close comments"
              >
                ✕
              </button>

            </div>

            {/* COMMENT LIST */}

            <div className="comment-list">

              {comments.length === 0 ? (

                <div className="comment-empty">
                  <div>💬</div>
                  <h3>No comments yet</h3>
                  <p>Start the conversation!</p>
                </div>

              ) : (

                comments.map((c) => {

                  const gif = getGifUrl(c.comment);
                  const text = getCommentText(c.comment);

                  return (

                    <div
                      className="comment-item"
                      key={c.id}
                    >

                      <div className="comment-avatar">
                        {c.creator.charAt(0).toUpperCase()}
                      </div>

                      <div className="comment-content">

                        <strong>{c.creator}</strong>

                        {gif && (
                          <img
                            src={gif}
                            alt="GIF reply"
                            className="comment-gif"
                            loading="lazy"
                          />
                        )}

                        {text && (
                          <p>{text}</p>
                        )}

                      </div>

                    </div>

                  );

                })

              )}

            </div>

            {/* EMOJI PICKER */}

            {showEmojiPicker && (

              <div className="emoji-picker">

                <div className="picker-heading">
                  <strong>Choose Emoji</strong>

                  <button
                    onClick={() => setShowEmojiPicker(false)}
                  >
                    ✕
                  </button>
                </div>

                <div className="emoji-grid">

                  {EMOJIS.map((emoji) => (

                    <button
                      key={emoji}
                      onClick={() => selectEmoji(emoji)}
                    >
                      {emoji}
                    </button>

                  ))}

                </div>

              </div>

            )}

            {/* GIF URL PICKER */}

            {showGifInput && (

              <div className="gif-picker">

                <div className="picker-heading">
                  <strong>Add GIF</strong>

                  <button
                    onClick={() => setShowGifInput(false)}
                  >
                    ✕
                  </button>
                </div>

                <input
                  type="url"
                  value={gifUrl}
                  onChange={(e) => setGifUrl(e.target.value)}
                  placeholder="Paste direct GIF image URL..."
                />

                <p>
                  Use a direct HTTPS image URL ending in .gif
                </p>

                {gifUrl && (
                  <img
                    src={gifUrl}
                    alt="GIF preview"
                    className="gif-preview"
                  />
                )}

              </div>

            )}

            {/* COMMENT INPUT */}

            <div className="comment-input-area">

              <div className="comment-tools">

                <button
                  onClick={() => {
                    setShowEmojiPicker(!showEmojiPicker);
                    setShowGifInput(false);
                  }}
                  aria-label="Add emoji"
                >
                  😊
                </button>

                <button
                  onClick={() => {
                    setShowGifInput(!showGifInput);
                    setShowEmojiPicker(false);
                  }}
                  aria-label="Add GIF"
                >
                  GIF
                </button>

              </div>

              <div className="comment-input">

                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      postComment();
                    }
                  }}
                  placeholder="Write a comment..."
                  maxLength={2000}
                />

                <button
                  onClick={postComment}
                  disabled={
                    posting ||
                    (!commentText.trim() && !gifUrl.trim())
                  }
                >
                  {posting ? "..." : "Send"}
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

      {/* SHARED BOTTOM NAVIGATION */}

      <BottomNavigation />

    </main>
  );
}