"use client";

import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";

import BottomNavigation from "../../components/BottomNavigation";
import {
  useEffect,
  useState,
  useRef,
  type FormEvent,
} from "react";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import GifEmojiPicker from "../../components/GifEmojiPicker";
import CreatorVerifiedBadge from "../../components/CreatorVerifiedBadge";
import "./watch.css";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url?: string | null;
  category?: string | null;
  created_at?: string;
  views?: number | null;
  is_short?: boolean | null;
  hashtags?: string[] | null;
};

type Profile = {
  id: string;
  username?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
};

type Comment = {
  id: string;
  video_id: string;
  user_id: string;
  comment_text: string;
  created_at: string;
  parent_comment_id: string | null;
  is_pinned: boolean;
  edited_at: string | null;
  profile?: Profile;
  likes_count: number;
  liked_by_me: boolean;
};

type Playlist = {
  id: string;
  title: string;
  description?: string | null;
};

export default function WatchPage() {
  const params = useParams();
  const router = useRouter();

  const videoId = params.id as string;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const watchedSecondsRef = useRef(0);
  const lastPlaybackTimeRef = useRef<number | null>(null);
  const viewRecordedRef = useRef(false);
  const watchSessionIdRef = useRef<string | null>(null);
  const watchSignalSentRef = useRef(false);

  const [video, setVideo] = useState<Video | null>(null);
  const [views, setViews] = useState(0);
  const [creator, setCreator] = useState<Profile | null>(null);

  const [comments, setComments] = useState<Comment[]>([]);
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([]);

  const [userId, setUserId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [commentLoading, setCommentLoading] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [replyText, setReplyText] = useState("");

  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);

  const [editingCommentId, setEditingCommentId] =
    useState<string | null>(null);

  const [editingText, setEditingText] = useState("");

  const [commentSort, setCommentSort] =
    useState<"newest" | "top">("newest");

  const [commentActionId, setCommentActionId] =
    useState<string | null>(null);

  const [expandedReplies, setExpandedReplies] =
    useState<string[]>([]);

  const [reportingCommentId, setReportingCommentId] =
    useState<string | null>(null);

  const [reportReason, setReportReason] = useState("Spam");

  const [reportDetails, setReportDetails] = useState("");

  const [commentMessage, setCommentMessage] = useState("");

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);

  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);

  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);

  const [playlistVideoIds, setPlaylistVideoIds] =
    useState<string[]>([]);

  // -----------------------------
  // INITIAL LOAD
  // -----------------------------

  useEffect(() => {
    if (videoId) {
      loadVideo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // -----------------------------
  // LOAD VIDEO
  // -----------------------------

  async function loadVideo() {
    setLoading(true);
    watchedSecondsRef.current = 0;
    lastPlaybackTimeRef.current = null;
    viewRecordedRef.current = false;
    watchSessionIdRef.current = crypto.randomUUID();
    watchSignalSentRef.current = false;
    setViews(0);
    setVideo(null);
    setCreator(null);
    setComments([]);
    setRelatedVideos([]);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const currentUserId = user?.id || null;
      setUserId(currentUserId);

      const { data: videoData, error } = await supabase
        .from("videos")
        .select("*")
        .eq("id", videoId)
        .eq("status", "published")
        .single();

      if (error || !videoData) {
        setVideo(null);
        setLoading(false);
        return;
      }

      setVideo(videoData as Video);
      setViews(Number(videoData.views || 0));

      const { data: creatorData, error: creatorError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", videoData.user_id)
        .maybeSingle();

      // A published video without a readable creator profile must not be presented as a valid upload.
      if (creatorError || !creatorData) {
        setVideo(null);
        setCreator(null);
        return;
      }

      setCreator(creatorData as Profile);

      const { count: totalLikes } = await supabase
        .from("video_likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", videoId);

      setLikesCount(totalLikes || 0);

      if (currentUserId) {
        const { data: likeData } = await supabase
          .from("video_likes")
          .select("id")
          .eq("video_id", videoId)
          .eq("user_id", currentUserId)
          .maybeSingle();

        setLiked(!!likeData);

        const { data: saveData } = await supabase
          .from("saved_videos")
          .select("id")
          .eq("video_id", videoId)
          .eq("user_id", currentUserId)
          .maybeSingle();

        setSaved(!!saveData);

        const { data: followData } = await supabase
          .from("creator_follows")
          .select("id")
          .eq("creator_id", videoData.user_id)
          .eq("follower_id", currentUserId)
          .maybeSingle();

        setFollowing(!!followData);
      }

      await loadComments(currentUserId);

      let personalizedRelated: Video[] = [];

      if (currentUserId) {
        const { data: recommended, error: recommendationError } = await supabase.rpc(
          "get_thrones_recommended_videos",
          {
            p_feed: "for_you",
            p_category: videoData.category || null,
            p_limit: 30,
            p_offset: 0,
          }
        );

        if (!recommendationError && Array.isArray(recommended)) {
          personalizedRelated = recommended
            .filter((item: any) => item.id !== videoId && item.user_id && item.video_url)
            .slice(0, 10) as Video[];
        }
      }

      if (personalizedRelated.length) {
        setRelatedVideos(personalizedRelated);
      } else {
        // Keep the previous public related-video fallback for guests or an empty personalized pool.
        const { data: relatedData, error: relatedError } = await supabase
          .from("videos")
          .select("*")
          .eq("status", "published")
          .neq("id", videoId)
          .not("user_id", "is", null)
          .not("video_url", "is", null)
          .limit(10);

        if (relatedError || !relatedData?.length) {
          setRelatedVideos([]);
        } else {
          const relatedUserIds = [...new Set(relatedData.map((item) => item.user_id).filter(Boolean))];
          const { data: relatedProfiles, error: relatedProfilesError } = await supabase
            .from("profiles")
            .select("id")
            .in("id", relatedUserIds);
          const validCreatorIds = new Set((relatedProfiles || []).map((item) => item.id));
          setRelatedVideos(relatedProfilesError
            ? []
            : (relatedData.filter((item) => validCreatorIds.has(item.user_id)) as Video[]));
        }
      }
    } catch (error) {
      console.error("Video loading error:", error);
    } finally {
      setLoading(false);
    }
  }

  // -----------------------------
  // SECURE VIEW TRACKING
  // -----------------------------

  function handleVideoPlay() {
    const player = videoRef.current;
    watchSignalSentRef.current = false;
    if (player) lastPlaybackTimeRef.current = player.currentTime;
  }

  async function flushWatchSignal(ended = false) {
    const player = videoRef.current;
    if (!player || !video || !userId || !watchSessionIdRef.current || watchSignalSentRef.current) return;
    const duration = Number.isFinite(player.duration) ? player.duration : 0;
    if (duration <= 0 || watchedSecondsRef.current <= 0) return;

    const { error } = await supabase.rpc("record_video_watch_signal", {
      p_session_id: watchSessionIdRef.current,
      p_video_id: video.id,
      p_watched_seconds: Number(watchedSecondsRef.current.toFixed(2)),
      p_duration_seconds: Number(duration.toFixed(2)),
      p_ended: ended,
    });
    if (error) {
      console.error("Watch signal tracking error:", error);
      return;
    }
    watchSignalSentRef.current = true;
  }

  function handleVideoPause() {
    lastPlaybackTimeRef.current = null;
    void flushWatchSignal(false);
  }

  function handleVideoEnded() {
    lastPlaybackTimeRef.current = null;
    watchSignalSentRef.current = false;
    void flushWatchSignal(true);
  }

  async function handleVideoTimeUpdate() {
    const player = videoRef.current;
    if (!player || !video || !Number.isFinite(player.duration)) return;

    const currentTime = player.currentTime;
    const previousTime = lastPlaybackTimeRef.current;
    lastPlaybackTimeRef.current = currentTime;

    // Count only continuous playback progress; large jumps/seeks do not add watch time.
    if (previousTime !== null) {
      const delta = currentTime - previousTime;
      if (delta > 0 && delta <= 1.5) {
        watchedSecondsRef.current += delta;
      }
    }

    const duration = player.duration;
    const isShort = Boolean(video.is_short);
    const thresholdReached = isShort
      ? watchedSecondsRef.current >= duration * 0.9 && currentTime >= duration * 0.9
      : watchedSecondsRef.current >= 15;

    if (!thresholdReached || viewRecordedRef.current) return;

    viewRecordedRef.current = true;
    const { data, error } = await supabase.rpc("record_video_view", {
      p_video_id: video.id,
      p_watched_seconds: Number(watchedSecondsRef.current.toFixed(2)),
      p_duration_seconds: Number(duration.toFixed(2)),
      p_current_time_seconds: Number(currentTime.toFixed(2)),
    });

    if (error) {
      console.error("Video view tracking error:", error);
      viewRecordedRef.current = false;
      return;
    }

    if (data === true) setViews((count) => count + 1);
  }

  // -----------------------------
  // LOAD COMMENTS + REPLIES
  // -----------------------------

  async function loadComments(currentUserId: string | null = userId) {
    setCommentLoading(true);

    try {
      const { data, error } = await supabase
        .from("video_comments")
        .select(`
          id,
          video_id,
          user_id,
          comment_text,
          created_at,
          parent_comment_id,
          is_pinned,
          edited_at
        `)
        .eq("video_id", videoId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;

      const rows = data || [];

      if (rows.length === 0) {
        setComments([]);
        return;
      }

      const userIds = [
        ...new Set(rows.map((item) => item.user_id)),
      ];

      const commentIds = rows.map((item) => item.id);

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("id", userIds);

      const { data: commentLikes, error: commentLikesError } = await supabase
        .from("video_comment_likes")
        .select("comment_id,user_id")
        .in("comment_id", commentIds);

      if (profilesError || commentLikesError) {
        throw profilesError || commentLikesError;
      }

      const readableUserIds = new Set((profiles || []).map((profile) => profile.id));
      const finalComments: Comment[] = rows.filter((item) => readableUserIds.has(item.user_id)).map((item) => {
        const profile = profiles?.find(
          (p) => p.id === item.user_id
        );

        const likes = (commentLikes || []).filter(
          (like) => like.comment_id === item.id
        );

        return {
          ...item,
          profile: profile as Profile | undefined,
          likes_count: likes.length,
          liked_by_me:
            !!currentUserId &&
            likes.some((like) => like.user_id === currentUserId),
        };
      });

      setComments(finalComments);
    } catch (error) {
      console.error("Comments loading error:", error);
      setComments([]);
    } finally {
      setCommentLoading(false);
    }
  }

  // -----------------------------
  // GIF / EMOJI
  // -----------------------------

  function handleEmojiSelect(
    emoji: string,
    target: "comment" | "reply"
  ) {
    if (target === "reply") {
      setReplyText((previous) => previous + emoji);
    } else {
      setCommentText((previous) => previous + emoji);
    }
  }

  // -----------------------------
  // POST COMMENT
  // -----------------------------

  async function handleCommentSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!userId) {
      router.push("/login");
      return;
    }

    const text = commentText.trim();

    if (!text) return;

    const { error } = await supabase
      .from("video_comments")
      .insert({
        video_id: videoId,
        user_id: userId,
        comment_text: text,
        parent_comment_id: null,
      });

    if (error) {
      setCommentMessage("Comment post nahi hua.");
      return;
    }

    setCommentText("");
    setCommentMessage("Comment posted successfully.");

    await loadComments(userId);
  }

  // -----------------------------
  // POST REPLY
  // -----------------------------

  async function handleReplySubmit(
    event: FormEvent<HTMLFormElement>,
    parentId: string
  ) {
    event.preventDefault();

    if (!userId) {
      router.push("/login");
      return;
    }

    const text = replyText.trim();

    if (!text) return;

    const { error } = await supabase
      .from("video_comments")
      .insert({
        video_id: videoId,
        user_id: userId,
        comment_text: text,
        parent_comment_id: parentId,
      });

    if (error) {
      setCommentMessage("Reply post nahi hua.");
      return;
    }

    setReplyText("");
    setReplyingTo(null);

    setExpandedReplies((previous) =>
      previous.includes(parentId)
        ? previous
        : [...previous, parentId]
    );

    await loadComments(userId);
  }

  // -----------------------------
  // LIKE / UNLIKE COMMENT
  // -----------------------------

  async function handleCommentLike(comment: Comment) {
    if (!userId) {
      router.push("/login");
      return;
    }

    setCommentActionId(comment.id);

    try {
      if (comment.liked_by_me) {
        const { error } = await supabase
          .from("video_comment_likes")
          .delete()
          .eq("comment_id", comment.id)
          .eq("user_id", userId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("video_comment_likes")
          .insert({
            comment_id: comment.id,
            user_id: userId,
          });

        if (error) throw error;
      }

      await loadComments(userId);
    } catch (error) {
      console.error("Comment like error:", error);
    } finally {
      setCommentActionId(null);
    }
  }

  // -----------------------------
  // EDIT COMMENT
  // -----------------------------

  async function handleEditComment(commentId: string) {
    if (!userId) return;

    const text = editingText.trim();

    if (!text) return;

    const { error } = await supabase
      .from("video_comments")
      .update({
        comment_text: text,
        edited_at: new Date().toISOString(),
      })
      .eq("id", commentId)
      .eq("user_id", userId);

    if (error) {
      setCommentMessage("Comment edit nahi hua.");
      return;
    }

    setEditingCommentId(null);
    setEditingText("");

    await loadComments(userId);
  }

  // -----------------------------
  // DELETE COMMENT
  // -----------------------------

  async function handleDeleteComment(commentId: string) {
    if (!userId) return;

    const confirmed = window.confirm(
      "Kya aap is comment ko delete karna chahte hain?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("video_comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", userId);

    if (error) {
      setCommentMessage("Comment delete nahi hua.");
      return;
    }

    await loadComments(userId);
  }

  // -----------------------------
  // PIN / UNPIN COMMENT
  // -----------------------------

  async function handlePinComment(comment: Comment) {
    if (!userId || !video || userId !== video.user_id) {
      return;
    }

    const { error } = await supabase
      .from("video_comments")
      .update({
        is_pinned: !comment.is_pinned,
      })
      .eq("id", comment.id)
      .eq("video_id", video.id);

    if (error) {
      setCommentMessage(
        "Pin update nahi hua. Database permission check karein."
      );
      return;
    }

    await loadComments(userId);
  }

  // -----------------------------
  // REPORT COMMENT
  // -----------------------------

  async function handleReportComment(
    event: FormEvent<HTMLFormElement>,
    commentId: string
  ) {
    event.preventDefault();

    if (!userId) {
      router.push("/login");
      return;
    }

    const { error } = await supabase
      .from("video_comment_reports")
      .insert({
        comment_id: commentId,
        reporter_id: userId,
        reason: reportReason,
        details: reportDetails.trim(),
      });

    if (error) {
      setCommentMessage("Report submit nahi hua.");
      return;
    }

    setReportingCommentId(null);
    setReportDetails("");
    setCommentMessage("Report submitted successfully.");
  }

  // -----------------------------
  // SHOW / HIDE REPLIES
  // -----------------------------

  function toggleReplies(commentId: string) {
    setExpandedReplies((previous) =>
      previous.includes(commentId)
        ? previous.filter((id) => id !== commentId)
        : [...previous, commentId]
    );
  }

  // -----------------------------
  // VIDEO LIKE
  // -----------------------------

  async function handleVideoLike() {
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

      if (error) return;

      setLiked(false);
      setLikesCount((count) => Math.max(0, count - 1));
    } else {
      const { error } = await supabase
        .from("video_likes")
        .insert({
          video_id: videoId,
          user_id: userId,
        });

      if (error) return;

      setLiked(true);
      setLikesCount((count) => count + 1);
    }
  }

  // -----------------------------
  // SAVE VIDEO
  // -----------------------------

  async function handleSaveVideo() {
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

      if (error) return;

      setSaved(false);
    } else {
      const { error } = await supabase
        .from("saved_videos")
        .insert({
          video_id: videoId,
          user_id: userId,
        });

      if (error) return;

      setSaved(true);
    }
  }

  // -----------------------------
  // FOLLOW CREATOR
  // -----------------------------

  async function handleFollow() {
    if (!userId || !video) {
      router.push("/login");
      return;
    }

    if (userId === video.user_id) return;

    if (following) {
      const { error } = await supabase
        .from("creator_follows")
        .delete()
        .eq("creator_id", video.user_id)
        .eq("follower_id", userId);

      if (error) return;

      setFollowing(false);
    } else {
      const { error } = await supabase
        .from("creator_follows")
        .insert({
          creator_id: video.user_id,
          follower_id: userId,
        });

      if (error) return;

      setFollowing(true);
    }
  }

  // -----------------------------
  // SHARE VIDEO
  // -----------------------------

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
    } catch (error) {
      console.error("Share error:", error);
    }
  }

  // -----------------------------
  // PLAYLIST FUNCTIONS
  // -----------------------------

  async function loadPlaylists() {
    if (!userId) return;

    const { data } = await supabase
      .from("playlists")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    setPlaylists((data || []) as Playlist[]);
  }

  async function openPlaylistModal() {
    if (!userId) {
      router.push("/login");
      return;
    }

    await loadPlaylists();

    const { data } = await supabase
      .from("playlist_videos")
      .select("playlist_id")
      .eq("video_id", videoId);

    setPlaylistVideoIds(
      (data || []).map((item) => item.playlist_id)
    );

    setShowPlaylistModal(true);
  }

  async function togglePlaylist(playlistId: string) {
    if (!userId) return;

    const exists = playlistVideoIds.includes(playlistId);

    if (exists) {
      const { error } = await supabase
        .from("playlist_videos")
        .delete()
        .eq("playlist_id", playlistId)
        .eq("video_id", videoId);

      if (error) return;

      setPlaylistVideoIds((previous) =>
        previous.filter((id) => id !== playlistId)
      );
    } else {
      const { error } = await supabase
        .from("playlist_videos")
        .insert({
          playlist_id: playlistId,
          video_id: videoId,
        });

      if (error) return;

      setPlaylistVideoIds((previous) => [
        ...previous,
        playlistId,
      ]);
    }
  }

  // -----------------------------
  // SORT COMMENTS
  // -----------------------------

  const sortedComments = [...comments]
    .filter((comment) => !comment.parent_comment_id)
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) {
        return a.is_pinned ? -1 : 1;
      }

      if (commentSort === "top") {
        if (a.likes_count !== b.likes_count) {
          return b.likes_count - a.likes_count;
        }
      }

      return (
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
      );
    });

  // -----------------------------
  // COMMENT HELPERS
  // -----------------------------

  function getCommentName(comment: Comment) {
    return (
      comment.profile?.full_name ||
      comment.profile?.username ||
      "THRONES User"
    );
  }

  function getCommentAvatar(comment: Comment) {
    return comment.profile?.avatar_url || "";
  }

  // -----------------------------
  // RECURSIVE COMMENT CARD
  // -----------------------------

  function renderComment(comment: Comment, depth = 0) {
    const replies = comments
      .filter((item) => item.parent_comment_id === comment.id)
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() -
          new Date(b.created_at).getTime()
      );

    const isExpanded = expandedReplies.includes(comment.id);

    const isOwner = userId === comment.user_id;

    const isCreator =
      !!userId && !!video && userId === video.user_id;

    const isEditing = editingCommentId === comment.id;

    return (
      <div
        key={comment.id}
        className={`thrones-comment-card ${
          depth > 0 ? "thrones-comment-reply" : ""
        }`}
        style={{
          marginLeft: depth > 0 ? `${Math.min(depth, 3) * 22}px` : 0,
        }}
      >
        <div className="thrones-comment-header">
          <Link
            href={`/user/${comment.user_id}`}
            className="thrones-comment-avatar"
          >
            {getCommentAvatar(comment) ? (
              <img
                src={getCommentAvatar(comment)}
                alt={getCommentName(comment)}
              />
            ) : (
              <span>
                {getCommentName(comment).charAt(0).toUpperCase()}
              </span>
            )}
          </Link>

          <div className="thrones-comment-user-info">
            <Link
              href={`/user/${comment.user_id}`}
              className="thrones-comment-username"
            >
              {getCommentName(comment)}
            </Link>
            <CreatorVerifiedBadge userId={comment.user_id} />

            <span className="thrones-comment-time">
              {new Date(comment.created_at).toLocaleString()}
            </span>
          </div>

          {comment.is_pinned && (
            <span className="thrones-pinned-badge">
              📌 Pinned
            </span>
          )}
        </div>

        {/* COMMENT TEXT */}

        <div className="thrones-comment-body">
          {isEditing ? (
            <div className="thrones-edit-comment-box">
              <textarea
                value={editingText}
                onChange={(event) =>
                  setEditingText(event.target.value)
                }
                maxLength={3000}
                placeholder="Edit your comment..."
              />

              <div className="thrones-comment-edit-actions">
                <button
                  type="button"
                  onClick={() => handleEditComment(comment.id)}
                >
                  Save
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(null);
                    setEditingText("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p>{comment.comment_text}</p>

              {comment.edited_at && (
                <small className="thrones-edited-label">
                  Edited
                </small>
              )}
            </>
          )}
        </div>

        {/* COMMENT ACTIONS */}

        {!isEditing && (
          <div className="thrones-comment-actions">
            <button
              type="button"
              disabled={commentActionId === comment.id}
              onClick={() => handleCommentLike(comment)}
            >
              {comment.liked_by_me ? "♥" : "♡"} {comment.likes_count}
            </button>

            <button
              type="button"
              onClick={() => {
                setReplyingTo(comment);
                setReplyText("");
              }}
            >
              Reply
            </button>

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(comment.id);
                    setEditingText(comment.comment_text);
                  }}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteComment(comment.id)}
                >
                  Delete
                </button>
              </>
            )}

            {isCreator && (
              <button
                type="button"
                onClick={() => handlePinComment(comment)}
              >
                {comment.is_pinned ? "Unpin" : "Pin"}
              </button>
            )}

            {!isOwner && (
              <button
                type="button"
                onClick={() => {
                  setReportingCommentId(
                    reportingCommentId === comment.id
                      ? null
                      : comment.id
                  );
                }}
              >
                Report
              </button>
            )}
          </div>
        )}

        {/* REPLY FORM */}

        {replyingTo?.id === comment.id && (
          <form
            className="thrones-reply-form"
            onSubmit={(event) =>
              handleReplySubmit(event, comment.id)
            }
          >
            <textarea
              value={replyText}
              onChange={(event) =>
                setReplyText(event.target.value)
              }
              placeholder={`Reply to ${getCommentName(comment)}...`}
              maxLength={3000}
              required
            />

            <GifEmojiPicker
              onSelect={(item) => {
                if (item.type === "emoji") {
                  handleEmojiSelect(item.value, "reply");
                }
              }}
            />

            <div className="thrones-reply-actions">
              <button type="submit">Post Reply</button>

              <button
                type="button"
                onClick={() => {
                  setReplyingTo(null);
                  setReplyText("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* REPORT FORM */}

        {reportingCommentId === comment.id && (
          <form
            className="thrones-report-form"
            onSubmit={(event) =>
              handleReportComment(event, comment.id)
            }
          >
            <h4>Report Comment</h4>

            <select
              value={reportReason}
              onChange={(event) =>
                setReportReason(event.target.value)
              }
            >
              <option value="Spam">Spam</option>
              <option value="Harassment">Harassment</option>
              <option value="Hate Speech">Hate Speech</option>
              <option value="Inappropriate Content">
                Inappropriate Content
              </option>
              <option value="Misinformation">
                Misinformation
              </option>
              <option value="Other">Other</option>
            </select>

            <textarea
              value={reportDetails}
              onChange={(event) =>
                setReportDetails(event.target.value)
              }
              placeholder="Additional details (optional)"
              maxLength={1000}
            />

            <button type="submit">Submit Report</button>

            <button
              type="button"
              onClick={() => {
                setReportingCommentId(null);
                setReportDetails("");
              }}
            >
              Cancel
            </button>
          </form>
        )}

        {/* REPLIES */}

        {replies.length > 0 && (
          <div className="thrones-replies-section">
            <button
              type="button"
              className="thrones-toggle-replies"
              onClick={() => toggleReplies(comment.id)}
            >
              {isExpanded
                ? "Hide replies"
                : `View ${replies.length} ${
                    replies.length === 1 ? "reply" : "replies"
                  }`}
            </button>

            {isExpanded && (
              <div className="thrones-replies-list">
                {replies.map((reply) =>
                  renderComment(reply, depth + 1)
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // -----------------------------
  // COMMENTS SECTION JSX
  // -----------------------------

  function renderCommentsSection() {
    return (
      <section id="comments" className="thrones-comments-section">
        <div className="thrones-comments-title-row">
          <h2>
            Comments
            <span> ({comments.length})</span>
          </h2>

          <select
            value={commentSort}
            onChange={(event) =>
              setCommentSort(
                event.target.value as "newest" | "top"
              )
            }
          >
            <option value="newest">Newest</option>
            <option value="top">Top Comments</option>
          </select>
        </div>

        {/* NEW COMMENT FORM */}

        <form
          className="thrones-comment-form"
          onSubmit={handleCommentSubmit}
        >
          <textarea
            value={commentText}
            onChange={(event) =>
              setCommentText(event.target.value)
            }
            placeholder="Write a comment..."
            maxLength={3000}
            required
          />

          <GifEmojiPicker
            onSelect={(item) => {
              if (item.type === "emoji") {
                handleEmojiSelect(item.value, "comment");
              }
            }}
          />

          <button
            type="submit"
            disabled={!commentText.trim()}
          >
            Post Comment
          </button>
        </form>

        {commentMessage && (
          <p className="thrones-comment-message">
            {commentMessage}
          </p>
        )}

        {/* COMMENT LIST */}

        {commentLoading ? (
          <div className="thrones-comments-loading">
            Loading comments...
          </div>
        ) : sortedComments.length === 0 ? (
          <div className="thrones-no-comments">
            <h3>No comments yet</h3>
            <p>Be the first to share your thoughts.</p>
          </div>
        ) : (
          <div className="thrones-comments-list">
            {sortedComments.map((comment) =>
              renderComment(comment)
            )}
          </div>
        )}
      </section>
    );
  }

  // -----------------------------
  // LOADING STATE
  // -----------------------------

  if (loading) {
    return (
      <main className="thrones-watch-page">
        <div className="thrones-watch-loading">
          <div className="thrones-loader" />
          <p>Loading THRONES video...</p>
        </div>
      </main>
    );
  }

  // -----------------------------
  // VIDEO NOT FOUND
  // -----------------------------

  if (!video) {
    return (
      <main className="thrones-watch-page">
        <div className="thrones-video-not-found">
          <h2>Video Not Found</h2>
          <p>This video may have been removed or is unavailable.</p>

          <Link href="/">Back to Home</Link>
        </div>
      </main>
    );
  }

  // -----------------------------
  // MAIN JSX
  // -----------------------------

  return (
    <main className="thrones-watch-page">
      <PageBuilderScreenContent screen="watch" />
      {/* HEADER */}

      <header className="thrones-watch-header">
        <Link href="/" className="thrones-watch-logo">
          THRONES
        </Link>

        <span>Beyond Entertainment</span>

        <Link href="/explore" className="thrones-explore-link">
          Explore
        </Link>
      </header>

      <div className="thrones-watch-layout">
        {/* LEFT MAIN CONTENT */}

        <div className="thrones-watch-main">
          {/* VIDEO PLAYER */}

          <div className="thrones-player-container">
            <video
              ref={videoRef}
              className="thrones-video-player"
              src={video.video_url}
              poster={video.thumbnail_url || undefined}
              controls
              playsInline
              preload="metadata"
              onPlay={handleVideoPlay}
              onPause={handleVideoPause}
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={handleVideoEnded}
            />
          </div>

          {/* VIDEO DETAILS */}

          <section className="thrones-video-details">
            <h1>{video.title}</h1>

            <div className="thrones-video-meta">
              <span>{views.toLocaleString()} views</span>
              {video.category && <span>{video.category}</span>}

              {video.created_at && (
                <span>
                  {new Date(video.created_at).toLocaleDateString()}
                </span>
              )}
            </div>

            {/* VIDEO ACTIONS */}

            <div className="thrones-video-actions">
              <button
                type="button"
                onClick={handleVideoLike}
                className={liked ? "active" : ""}
              >
                {liked ? "♥ Liked" : "♡ Like"} ({likesCount})
              </button>

              <button type="button" onClick={handleSaveVideo}>
                {saved ? "✓ Saved" : "＋ Save"}
              </button>

              <button type="button" onClick={openPlaylistModal}>
                Add to Playlist
              </button>

              <button type="button" onClick={handleShare}>
                Share
              </button>
            </div>
          </section>

          {/* CREATOR DETAILS */}

          <section className="thrones-creator-section">
            <Link
              href={`/user/${video.user_id}`}
              className="thrones-creator-info"
            >
              <div className="thrones-creator-avatar">
                {creator?.avatar_url ? (
                  <img
                    src={creator.avatar_url}
                    alt={creator.full_name || "Creator"}
                  />
                ) : (
                  <span>
                    {(creator?.full_name || "C")
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                )}
              </div>

              <div>
                <h3>
                  {creator?.full_name ||
                    creator?.username ||
                    "THRONES Creator"}
                </h3>

                <span>Video Creator</span>
              </div>
            </Link>

            {userId !== video.user_id && (
              <button
                type="button"
                className={
                  following
                    ? "thrones-following-btn"
                    : "thrones-follow-btn"
                }
                onClick={handleFollow}
              >
                {following ? "Following" : "Follow"}
              </button>
            )}
          </section>

          {/* VIDEO DESCRIPTION */}

          <section className="thrones-video-description">
            <h3>Description</h3>

            <p>{video.description || "No description available."}</p>
            {!!video.hashtags?.length && (
              <div className="thrones-video-hashtags" aria-label="Video hashtags">
                {video.hashtags.map((tag) => <Link key={tag} href={"/hashtag/" + encodeURIComponent(tag)}>#{tag}</Link>)}
              </div>
            )}
          </section>

          {/* COMMENTS */}

          {renderCommentsSection()}
        </div>

        {/* RIGHT SIDEBAR */}

        <aside className="thrones-watch-sidebar">
          <h2>Related Videos</h2>

          {relatedVideos.length === 0 ? (
            <p className="thrones-no-related">
              No related videos available.
            </p>
          ) : (
            <div className="thrones-related-list">
              {relatedVideos.map((item) => (
                <Link
                  href={`/watch/${item.id}`}
                  key={item.id}
                  className="thrones-related-card"
                >
                  <div className="thrones-related-thumbnail">
                    {item.thumbnail_url ? (
                      <img
                        src={item.thumbnail_url}
                        alt={item.title}
                      />
                    ) : (
                      <div className="thrones-thumbnail-placeholder">
                        THRONES
                      </div>
                    )}
                  </div>

                  <div className="thrones-related-info">
                    <h3>{item.title}</h3>

                    <span>{item.category || "Video"}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* PLAYLIST MODAL */}

      {showPlaylistModal && (
        <div
          className="thrones-modal-overlay"
          onClick={() => setShowPlaylistModal(false)}
        >
          <div
            className="thrones-playlist-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="thrones-modal-header">
              <h2>Add to Playlist</h2>

              <button
                type="button"
                onClick={() => setShowPlaylistModal(false)}
              >
                ✕
              </button>
            </div>

            {playlists.length === 0 ? (
              <div className="thrones-empty-playlists">
                <p>No playlists found.</p>

                <Link href="/playlists/create">
                  Create Playlist
                </Link>
              </div>
            ) : (
              <div className="thrones-playlist-list">
                {playlists.map((playlist) => {
                  const selected = playlistVideoIds.includes(
                    playlist.id
                  );

                  return (
                    <button
                      type="button"
                      key={playlist.id}
                      className="thrones-playlist-option"
                      onClick={() => togglePlaylist(playlist.id)}
                    >
                      <span className="thrones-playlist-checkbox">
                        {selected ? "☑" : "☐"}
                      </span>

                      <span>{playlist.title}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              className="thrones-modal-close-btn"
              onClick={() => setShowPlaylistModal(false)}
            >
              Done
            </button>
          </div>
        </div>
      )
}<BottomNavigation />
    </main>
  );
}
