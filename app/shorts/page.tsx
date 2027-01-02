"use client";

import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import { Suspense, useEffect, useRef, useState } from "react";
import "./shorts.css";
import BottomNavigation from "../components/BottomNavigation";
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
  following: boolean;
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
  parent_id: string | null;
  replies?: Comment[];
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

function ShortsContent() {
  const searchParams = useSearchParams();

  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [partnerStatus, setPartnerStatus] = useState<string | null>(null);
  const [partnerViewerBalance, setPartnerViewerBalance] = useState(0);
  const [partnerEarnToast, setPartnerEarnToast] = useState("");

  const [commentVideo, setCommentVideo] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifInput, setShowGifInput] = useState(false);
  const [gifUrl, setGifUrl] = useState("");
  const [gifSearch, setGifSearch] = useState("");
  const [gifResults, setGifResults] = useState<{id:string;preview:string;url:string;title:string}[]>([]);
  const [gifLoading, setGifLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);

  const [playing, setPlaying] = useState("");
  const [heartAnimation, setHeartAnimation] = useState("");
  const [message, setMessage] = useState("");
  const [posting, setPosting] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shortWatchProgressRef = useRef<Record<string, { watched: number; last: number | null; recorded: boolean; sessionId: string }>>({});

  // LOAD SHORTS

  useEffect(() => {
    loadShorts();
  }, []);

  // AUTOMATIC VIDEO PLAYBACK

  useEffect(() => {
    if (!videos.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("data-id");

          if (!id) return;

          const video = videoRefs.current[id];

          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            if (video) {
              // Keep only the most visible Short playing at a time.
              Object.entries(videoRefs.current).forEach(([otherId, otherVideo]) => {
                if (otherId !== id) otherVideo?.pause();
              });

              // Mobile browsers block autoplay with sound. Start silently,
              // then let the user's first tap enable audio.
              video.muted = true;
              video.play()
                .then(() => setPlaying(id))
                .catch(() => setPlaying((current) => current === id ? "" : current));
            }
          } else {
            video?.pause();

            setPlaying((current) => (current === id ? "" : current));
          }
        });
      },
      { threshold: [0.55] }
    );

    document.querySelectorAll(".short-card").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [videos]);

  // LOAD SHORTS FROM DATABASE

  async function loadShorts() {
    setLoading(true);
    setMessage("");

    const { data: auth } = await supabase.auth.getUser();

    const uid = auth.user?.id || "";

    setUserId(uid);
    if (uid) {
      const [statusResult, walletResult] = await Promise.all([
        supabase.rpc("get_thrones_partner_status"),
        supabase.rpc("get_thrones_reward_wallets"),
      ]);
      if (!statusResult.error) setPartnerStatus((statusResult.data as string | null) || null);
      if (!walletResult.error && Array.isArray(walletResult.data)) {
        const viewerWallet = walletResult.data.find((wallet: { wallet_type: string; pending_balance?: number }) => wallet.wallet_type === "viewer_rewards");
        setPartnerViewerBalance(Number(viewerWallet?.pending_balance || 0));
      }
    }

    const feedResult = uid
      ? await supabase.rpc("get_thrones_recommended_videos", {
          p_feed: "shorts",
          p_category: null,
          p_limit: 50,
          p_offset: 0,
        })
      : await supabase
          .from("videos")
          .select("*")
          .eq("status", "published")
          .eq("is_short", true)
          .order("created_at", { ascending: false })
          .limit(50);

    const { data, error } = feedResult;

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const rows = ((data || []) as any[]).filter(
      (video: any) => !!video.user_id && !!video.video_url
    );

    const ids = rows.map((v) => v.id);

    const userIds = [...new Set(rows.map((v) => v.user_id))];

    const [profiles, likes, commentsResult, saves, shares, follows] = await Promise.all([
      userIds.length
        ? supabase
            .from("profiles")
            .select("id,username,display_name,avatar_url")
            .in("id", userIds)
        : Promise.resolve({ data: [], error: null }),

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

      uid && userIds.length
        ? supabase
            .from("creator_follows")
            .select("creator_id")
            .eq("follower_id", uid)
            .in("creator_id", userIds)
        : Promise.resolve({ data: [] }),
    ]);

    if (profiles.error) {
      setVideos([]);
      setMessage("Creator details load nahi ho sake. Dobara try karein.");
      setLoading(false);
      return;
    }

    const formatted: Video[] = rows
      .filter((video) => profiles.data?.some((profile: any) => profile.id === video.user_id))
      .map((v) => {
      const profile = profiles.data?.find((p: any) => p.id === v.user_id);

      return {
        ...v,

        creator:
          profile?.display_name || profile?.username || "Creator",

        avatar: profile?.avatar_url || null,

        liked: !!likes.data?.some(
          (l: any) => l.video_id === v.id && l.user_id === uid
        ),

        saved: !!saves.data?.some((s: any) => s.video_id === v.id),
        following: !!follows.data?.some((f: any) => f.creator_id === v.user_id),

        likes:
          likes.data?.filter((l: any) => l.video_id === v.id).length || 0,

        comments:
          commentsResult.data?.filter((c: any) => c.video_id === v.id)
            .length || 0,

        shares:
          shares.data?.filter((s: any) => s.video_id === v.id).length || 0,
      };
    });

    setVideos(formatted);
    setLoading(false);
  }

  // FORMAT COUNTS

  function formatCount(n: number) {
    if (n >= 1000000) {
      return (n / 1000000).toFixed(1) + "M";
    }

    if (n >= 1000) {
      return (n / 1000).toFixed(1) + "K";
    }

    return String(n);
  }

  // TOGGLE LIKE

  async function toggleLike(video: Video) {
    if (!userId) {
      setMessage("Please login to like videos.");
      return;
    }

    if (video.liked) {
      const { error } = await supabase
        .from("video_likes")
        .delete()
        .eq("video_id", video.id)
        .eq("user_id", userId);

      if (error) {
        setMessage(error.message);
        return;
      }

      setVideos((prev) =>
        prev.map((v) =>
          v.id === video.id
            ? { ...v, liked: false, likes: Math.max(0, v.likes - 1) }
            : v
        )
      );
    } else {
      const { error } = await supabase.from("video_likes").insert({
        video_id: video.id,
        user_id: userId,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      setVideos((prev) =>
        prev.map((v) =>
          v.id === video.id ? { ...v, liked: true, likes: v.likes + 1 } : v
        )
      );
    }
  }

  // TOGGLE SAVE

  async function toggleSave(video: Video) {
    if (!userId) {
      setMessage("Please login to save videos.");
      return;
    }

    if (video.saved) {
      const { error } = await supabase
        .from("saved_videos")
        .delete()
        .eq("video_id", video.id)
        .eq("user_id", userId);

      if (error) {
        setMessage(error.message);
        return;
      }

      setVideos((prev) =>
        prev.map((v) => (v.id === video.id ? { ...v, saved: false } : v))
      );
    } else {
      const { error } = await supabase.from("saved_videos").insert({
        video_id: video.id,
        user_id: userId,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      setVideos((prev) =>
        prev.map((v) => (v.id === video.id ? { ...v, saved: true } : v))
      );
    }
  }

  // FOLLOW / UNFOLLOW CREATOR
  async function toggleFollow(video: Video) {
    if (!userId) { setMessage("Please login to follow creators."); return; }
    if (video.user_id === userId) return;
    const wasFollowing = video.following;
    setVideos((prev) => prev.map((v) => v.user_id === video.user_id ? { ...v, following: !wasFollowing } : v));
    const result = wasFollowing
      ? await supabase.from("creator_follows").delete().eq("creator_id", video.user_id).eq("follower_id", userId)
      : await supabase.from("creator_follows").insert({ creator_id: video.user_id, follower_id: userId });
    if (result.error) {
      setVideos((prev) => prev.map((v) => v.user_id === video.user_id ? { ...v, following: wasFollowing } : v));
      setMessage(result.error.message);
    }
  }

  // SHARE VIDEO — native share with a reliable copy-link fallback
  async function shareVideo(video: Video) {
    const url = `${window.location.origin}/shorts?id=${video.id}`;
    let method: "native" | "copy_link" = "native";
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title || "THRONES Short", text: video.description || "", url });
      } else {
        method = "copy_link";
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const input = document.createElement("textarea");
          input.value = url;
          input.style.position = "fixed";
          input.style.opacity = "0";
          document.body.appendChild(input);
          input.select();
          const copied = document.execCommand("copy");
          input.remove();
          if (!copied) throw new Error("Could not copy link on this browser.");
        }
        setMessage("Short link copied. Share it with your friends!");
      }
      if (userId) {
        const { error } = await supabase.from("video_shares").insert({
          video_id: video.id, user_id: userId, share_method: method,
        });
        if (error) console.error("Share tracking error:", error.message);
        else setVideos((prev) => prev.map((v) => v.id === video.id ? { ...v, shares: v.shares + 1 } : v));
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") setMessage(error.message || "Sharing is unavailable.");
    }
  }

  // OPEN COMMENTS

  async function openComments(videoId: string) {
    setCommentVideo(videoId);
    setComments([]);
    setCommentText("");
    setShowEmojiPicker(false);
    setShowGifInput(false);
    setCommentsLoading(true);

    const { data, error } = await supabase
      .from("video_comments")
      .select("id,comment_text,user_id,created_at,parent_comment_id")
      .eq("video_id", videoId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Comments loading error:", error);
      setMessage(error.message);
      setCommentsLoading(false);
      return;
    }

    const userIds = [...new Set((data || []).map((c) => c.user_id))];

    const { data: profiles } = userIds.length
      ? await supabase
          .from("profiles")
          .select("id,username,display_name")
          .in("id", userIds)
      : { data: [] };

    const formatted: Comment[] = (data || []).map((c) => {
      const profile = profiles?.find((p: any) => p.id === c.user_id);

      return {
        id: c.id,
        comment: c.comment_text,
        user_id: c.user_id,
        created_at: c.created_at,
        creator: profile?.display_name || profile?.username || "User",
        isGif: /(?:^|\s)GIF:https?:\/\/\S+\.(?:gif|webp)(?:\?\S*)?/i.test(c.comment_text),
        parent_id: c.parent_comment_id || null,
      };
    });

    const byId = new Map(formatted.map((item) => [item.id, { ...item, replies: [] as Comment[] }]));
    const roots: Comment[] = [];
    byId.forEach((item) => { if (item.parent_id && byId.has(item.parent_id)) byId.get(item.parent_id)!.replies!.push(item); else roots.push(item); });
    setComments(roots);
    setCommentsLoading(false);
  }

  // SELECT EMOJI

  function selectEmoji(emoji: string) {
    setCommentText((prev) => prev + emoji);
  }

  // POST COMMENT

  async function postComment() {
    if (!userId) {
      setMessage("Please login to comment.");
      return;
    }

    const finalComment = commentText.trim();

    if (!finalComment || !commentVideo || posting) {
      return;
    }

    setPosting(true);

    const { data, error } = await supabase
      .from("video_comments")
      .insert({
        video_id: commentVideo,
        user_id: userId,
        comment_text: finalComment,
        parent_comment_id: replyingTo?.id || null,
      })
      .select("id,comment_text,user_id,created_at,parent_comment_id")
      .single();

    if (error) {
      setMessage(error.message);
      setPosting(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("username,display_name")
      .eq("id", userId)
      .maybeSingle();

    const newComment: Comment = {
      id: data.id,
      comment: data.comment_text,
      user_id: data.user_id,
      created_at: data.created_at,
      creator: profile?.display_name || profile?.username || "You",
      isGif: /(?:^|\s)GIF:https?:\/\/\S+\.(?:gif|webp)(?:\?\S*)?/i.test(data.comment_text),
      parent_id: data.parent_comment_id || null,
    };

    if (replyingTo) setComments((prev) => prev.map((item) => item.id === replyingTo.id ? { ...item, replies: [...(item.replies || []), newComment] } : item));
    else setComments((prev) => [...prev, newComment]);
    setReplyingTo(null);

    setVideos((prev) =>
      prev.map((v) =>
        v.id === commentVideo ? { ...v, comments: v.comments + 1 } : v
      )
    );

    setCommentText("");
    setPosting(false);
    setShowEmojiPicker(false);
  }

  // QUALIFIED SHORT VIEW TRACKING (90% watched, with seek jumps excluded)
  function handleShortPlay(videoId: string, element: HTMLVideoElement | null) {
    if (!element) return;
    const progress = shortWatchProgressRef.current[videoId] || { watched: 0, last: null, recorded: false, sessionId: crypto.randomUUID() };
    progress.last = element.currentTime;
    shortWatchProgressRef.current[videoId] = progress;
  }

  async function handleShortPause(videoId: string, element: HTMLVideoElement | null) {
    const progress = shortWatchProgressRef.current[videoId];
    if (progress) {
      progress.last = null;
      await flushShortWatchSignal(videoId, element, false);
    }
  }

  async function flushShortWatchSignal(videoId: string, element: HTMLVideoElement | null, ended: boolean) {
    const progress = shortWatchProgressRef.current[videoId];
    if (!userId || !progress || !element || !Number.isFinite(element.duration) || element.duration <= 0 || progress.watched <= 0) return;
    const { error } = await supabase.rpc("record_video_watch_signal", {
      p_session_id: progress.sessionId,
      p_video_id: videoId,
      p_watched_seconds: Number(progress.watched.toFixed(2)),
      p_duration_seconds: Number(element.duration.toFixed(2)),
      p_ended: ended,
    });
    if (error) console.error("Short watch signal tracking error:", error.message);
  }

  async function handleShortTimeUpdate(videoId: string, element: HTMLVideoElement | null) {
    if (!userId || !element || !Number.isFinite(element.duration) || element.duration <= 0) return;

    const progress = shortWatchProgressRef.current[videoId] || { watched: 0, last: null, recorded: false, sessionId: crypto.randomUUID() };
    const currentTime = element.currentTime;
    const previousTime = progress.last;
    progress.last = currentTime;

    if (previousTime !== null) {
      const delta = currentTime - previousTime;
      if (delta > 0 && delta <= 1.5) progress.watched += delta;
    }

    if (progress.recorded || progress.watched < element.duration * 0.9 || currentTime < element.duration * 0.9) {
      shortWatchProgressRef.current[videoId] = progress;
      return;
    }

    progress.recorded = true;
    shortWatchProgressRef.current[videoId] = progress;
    await flushShortWatchSignal(videoId, element, false);

    const { data, error } = await supabase.rpc("record_video_view", {
      p_video_id: videoId,
      p_watched_seconds: Number(progress.watched.toFixed(2)),
      p_duration_seconds: Number(element.duration.toFixed(2)),
      p_current_time_seconds: Number(currentTime.toFixed(2)),
    });

    if (error) {
      console.error("Short view tracking error:", error);
      progress.recorded = false;
      return;
    }

    if (data === true) {
      setVideos((previous) => previous.map((item) => item.id === videoId ? { ...item, views: Number(item.views || 0) + 1 } : item));
      if (partnerStatus === "approved") {
        const { data: walletData, error: walletError } = await supabase.rpc("get_thrones_reward_wallets");
        if (!walletError && Array.isArray(walletData)) {
          const viewerWallet = walletData.find((wallet: { wallet_type: string; pending_balance?: number }) => wallet.wallet_type === "viewer_rewards");
          const nextBalance = Number(viewerWallet?.pending_balance || 0);
          const earned = Math.max(0, nextBalance - partnerViewerBalance);
          setPartnerViewerBalance(nextBalance);
          if (earned > 0) {
            setPartnerEarnToast(`+${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(earned)} pending verification`);
            window.setTimeout(() => setPartnerEarnToast(""), 2600);
          }
        }
      }
    }
  }

  // VIDEO TAP / DOUBLE TAP

  function handleVideoTap(video: Video) {
    const now = Date.now();

    if (now - lastTap.current < 300) {
      setHeartAnimation(video.id);
      toggleLike(video);

      setTimeout(() => {
        setHeartAnimation("");
      }, 700);

      lastTap.current = 0;
      return;
    }

    lastTap.current = now;

    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
    }

    tapTimer.current = setTimeout(() => {
      const element = videoRefs.current[video.id];

      if (!element) return;

      if (element.paused) {
        element.muted = false;
        element.play()
          .then(() => setPlaying(video.id))
          .catch(() => {
            // If audio playback is blocked, retry silently so the feed still works.
            element.muted = true;
            element.play().then(() => setPlaying(video.id)).catch(() => {});
          });
      } else {
        element.pause();
        setPlaying("");
      }
    }, 300);
  }

  // CLOSE COMMENTS

  function closeComments() {
    setCommentVideo("");
    setComments([]);
    setCommentText("");
    setShowEmojiPicker(false);
    setShowGifInput(false);
    setGifUrl("");
    setGifSearch("");
    setGifResults([]);
    setReplyingTo(null);
  }

  // GIF INPUT

  function openGifInput() {
    const opening = !showGifInput; setShowGifInput(opening); setShowEmojiPicker(false);
    if (opening && !gifResults.length) searchGifs("");
  }

  function addGif(url = gifUrl.trim()) {
    if (!/^https:\/\/.+\.(gif|webp)(\?.*)?$/i.test(url)) { setMessage("Please choose a valid GIF."); return; }
    setCommentText((prev) => (prev ? `${prev} GIF:${url}` : `GIF:${url}`));
    setGifUrl(""); setShowGifInput(false); setGifResults([]);
  }

  async function searchGifs(query = gifSearch) {
    setGifLoading(true);
    try {
      const response = await fetch(query.trim() ? `/api/giphy?type=search&q=${encodeURIComponent(query.trim())}` : "/api/giphy?type=trending");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "GIF search is unavailable.");
      setGifResults(payload.gifs || []);
    } catch (error) { setMessage(error instanceof Error ? error.message : "GIF search failed."); }
    finally { setGifLoading(false); }
  }

  // SHARED SHORT LINK

  useEffect(() => {
    const id = searchParams.get("id");

    if (!id || !videos.length) return;

    const target = document.querySelector(`[data-id="${id}"]`);

    target?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [searchParams, videos]);

  // ACTIVE VIDEO

  const activeVideo = videos.find((v) => v.id === commentVideo);

  return (
    <main className="shorts-page">
      <PageBuilderScreenContent screen="shorts" />
      {/* HEADER */}

      <header className="shorts-header">
        <Link href="/" className="shorts-logo">
          THRONES
        </Link>

        <strong>SHORTS</strong>

        <div className="shorts-header-actions">
          <Link href="/search" aria-label="Search">
            <Icon name="search" />
          </Link>
          <Link href="/viewer-rewards" className="short-rewards-link" aria-label="Viewer Rewards">₹</Link>
          <NotificationBell />
        </div>
      </header>

      {/* MESSAGE */}

      {message && (
        <div className="shorts-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="shorts-loading">
          <div className="shorts-spinner" />
          <p>Loading Shorts...</p>
        </div>
      )}

      {/* EMPTY */}

      {!loading && !videos.length && (
        <div className="shorts-empty">
          <h2>No Shorts Found</h2>
          <p>Published Shorts will appear here.</p>

          <button onClick={loadShorts}>Try Again</button>
        </div>
      )}

      {/* SHORTS FEED */}

      {!loading && videos.length > 0 && (
        <section className="shorts-feed">
          {videos.map((video) => (
            <article className="short-card" data-id={video.id} key={video.id}>
              {/* VIDEO */}

              <div className="short-video-container">
                <Link href="/partner-program" className="partner-short-live" aria-label="Open THRONES Partner Program">
                  <span className="partner-short-live-icon">♛</span>
                  <span className="partner-short-live-copy">
                    <strong>{partnerStatus === "approved" ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(partnerViewerBalance) : "THRONES Partner"}</strong>
                    <small>{partnerStatus === "approved" ? "PENDING REWARDS · LIVE" : partnerStatus === "pending" ? "APPLICATION REVIEW" : "EARN ON VALID SHORTS"}</small>
                  </span>
                  <span className="partner-short-live-dot" />
                </Link>
                {partnerEarnToast && <div className="partner-short-earned" role="status">✦ {partnerEarnToast}</div>}
                <video
                  ref={(el) => {
                    videoRefs.current[video.id] = el;
                  }}
                  src={video.video_url}
                  poster={video.thumbnail_url || undefined}
                  className="short-video"
                  loop
                  playsInline
                  muted
                  preload="auto"
                  onPlay={(event) => { setPlaying(video.id); handleShortPlay(video.id, event.currentTarget); }}
                  onPause={(event) => { void handleShortPause(video.id, event.currentTarget); }}
                  onTimeUpdate={(event) => handleShortTimeUpdate(video.id, event.currentTarget)}
                  onError={() => setMessage("This Short could not be played. Please try another video.")}

                  onClick={() => handleVideoTap(video)}
                />

                {/* PLAY / PAUSE */}

                {playing !== video.id && (
                  <div className="short-play-icon" aria-hidden="true">
                    <Icon name="play" />
                  </div>
                )}

                {/* DOUBLE TAP LIKE */}

                {heartAnimation === video.id && (
                  <div className="short-heart-animation">
                    <Icon name="heart" filled />
                  </div>
                )}

                {/* RIGHT ACTIONS */}

                <div className="short-actions">
                  <button
                    onClick={(event) => { event.stopPropagation(); toggleLike(video); }}
                    className={video.liked ? "active" : ""}
                    aria-label="Like"
                  >
                    <Icon name="heart" filled={video.liked} />
                    <span>{formatCount(video.likes)}</span>
                  </button>

                  <button
                    onClick={(event) => { event.stopPropagation(); openComments(video.id); }}
                    aria-label="Comments"
                  >
                    <Icon name="comment" />
                    <span>{formatCount(video.comments)}</span>
                  </button>

                  <button
                    onClick={(event) => { event.stopPropagation(); toggleSave(video); }}
                    className={video.saved ? "active" : ""}
                    aria-label="Save"
                  >
                    <Icon name="bookmark" filled={video.saved} />
                    <span>Save</span>
                  </button>

                  <button
                    onClick={(event) => { event.stopPropagation(); shareVideo(video); }}
                    aria-label="Share"
                  >
                    <Icon name="share" />
                    <span>{formatCount(video.shares)}</span>
                  </button>
                </div>

                {/* VIDEO DETAILS */}

                <div className="short-details">
                  <div className="short-creator-row">
                  <Link
                    href={`/user/${video.user_id}`}
                    className="short-creator"
                  >
                    {video.avatar ? (
                      <img src={video.avatar} alt={video.creator} />
                    ) : (
                      <div className="short-avatar-placeholder">
                        {video.creator.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <strong>{video.creator}</strong>
                  </Link>
                  {userId && userId !== video.user_id && (
                    <button type="button" className="short-follow-button" onClick={() => toggleFollow(video)}>
                      {video.following ? "Following" : "Follow"}
                    </button>
                  )}
                  </div>

                  <h3>{video.title}</h3>
                  <small>{formatCount(Number(video.views || 0))} views</small>

                  {video.description && <p>{video.description}</p>}

                  {video.music_title && (
                    <div className="short-music">
                      <Icon name="music" />
                      <span>
                        {video.music_title}
                        {video.music_artist ? ` · ${video.music_artist}` : ""}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* COMMENTS OVERLAY */}

      {commentVideo && (
        <div className="short-comments-backdrop" onClick={closeComments}>
          <section
            className="short-comments-panel"
            onClick={(e) => e.stopPropagation()}
          >
            {/* COMMENTS HEADER */}

            <div className="short-comments-header">
              <h3>
                Comments ({activeVideo?.comments || comments.length})
              </h3>

              <button onClick={closeComments} aria-label="Close comments">
                ×
              </button>
            </div>

            {/* COMMENTS LIST */}

            <div className="short-comments-list">
              {commentsLoading && (
                <div className="short-comments-loading">Loading comments...</div>
              )}

              {!commentsLoading && comments.length === 0 && (
                <div className="short-no-comments">
                  <h4>No comments yet</h4>
                  <p>Be the first to comment.</p>
                </div>
              )}

              {!commentsLoading && comments.map((comment) => (
                <div className="short-comment-thread" key={comment.id}>
                  <div className="short-comment">
                    <div className="short-comment-avatar">{comment.creator.charAt(0).toUpperCase()}</div>
                    <div className="short-comment-content"><strong>{comment.creator}</strong>
                      {comment.isGif ? <><p>{comment.comment.replace(/\s*GIF:https?:\/\/\S+\.(?:gif|webp)(?:\?\S*)?/i, "").trim()}</p><img className="short-comment-gif" src={(comment.comment.match(/GIF:(https?:\/\/\S+\.(?:gif|webp)(?:\?\S*)?)/i)?.[1]) || ""} alt="GIF comment" loading="lazy" /></> : <p>{comment.comment}</p>}
                      <small>{new Date(comment.created_at).toLocaleString()}</small>
                      {userId && <button className="short-reply-button" onClick={() => { setReplyingTo(comment); setCommentText(""); }}>Reply</button>}
                    </div>
                  </div>
                  {!!comment.replies?.length && <div className="short-comment-replies">{comment.replies.map((reply) => (
                    <div className="short-comment short-reply" key={reply.id}>
                      <div className="short-comment-avatar">{reply.creator.charAt(0).toUpperCase()}</div>
                      <div className="short-comment-content"><strong>{reply.creator}</strong>
                        {reply.isGif ? <><p>{reply.comment.replace(/\s*GIF:https?:\/\/\S+\.(?:gif|webp)(?:\?\S*)?/i, "").trim()}</p><img className="short-comment-gif" src={(reply.comment.match(/GIF:(https?:\/\/\S+\.(?:gif|webp)(?:\?\S*)?)/i)?.[1]) || ""} alt="GIF reply" loading="lazy" /></> : <p>{reply.comment}</p>}
                        <small>{new Date(reply.created_at).toLocaleString()}</small>
                      </div>
                    </div>
                  ))}</div>}
                </div>
              ))}
            </div>

            {/* EMOJI PICKER */}

            {showEmojiPicker && (
              <div className="short-emoji-picker">
                {EMOJIS.map((emoji) => (
                  <button key={emoji} onClick={() => selectEmoji(emoji)}>
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* GIF INPUT */}

            {showGifInput && <div className="short-gif-input">
              <div className="short-gif-search-row">
                <input type="search" placeholder="Search GIFs..." value={gifSearch} onChange={(e) => setGifSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") searchGifs(); }} />
                <button type="button" onClick={() => searchGifs()} disabled={gifLoading}>{gifLoading ? "…" : "Search"}</button>
              </div>
              <div className="short-gif-results">{gifLoading && <span>Finding GIFs…</span>}
                {!gifLoading && gifResults.map((gif) => <button type="button" key={gif.id} onClick={() => addGif(gif.url)} aria-label={gif.title || "Use GIF"}><img src={gif.preview} alt={gif.title || "GIF"} loading="lazy" /></button>)}
              </div><small>Powered by GIPHY</small>
            </div>}

            {/* COMMENT INPUT */}

            {replyingTo && <div className="short-replying-banner">Replying to <strong>{replyingTo.creator}</strong><button onClick={() => setReplyingTo(null)}>Cancel</button></div>}
            <div className="short-comment-input">
              <button
                type="button"
                onClick={() => {
                  setShowEmojiPicker((prev) => !prev);
                  setShowGifInput(false);
                }}
                aria-label="Emoji"
              >
                😊
              </button>

              <button type="button" onClick={openGifInput} aria-label="GIF">
                GIF
              </button>

              <input
                type="text"
                placeholder={replyingTo ? "Write a reply..." : "Write a comment..."}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    postComment();
                  }
                }}
              />

              <button
                type="button"
                onClick={postComment}
                disabled={!commentText.trim() || posting}
              >
                {posting ? "..." : "Post"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* BOTTOM NAVIGATION */}

      <BottomNavigation />
    </main>
  );
}

export default function ShortsPage() {
  return (
    <Suspense fallback={null}>
      <ShortsContent />
    </Suspense>
  );
}