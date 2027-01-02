"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import CreatorVerifiedBadge from "./CreatorVerifiedBadge";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  category: string | null;
  views: number | null;
  created_at: string;
  is_short: boolean | null;
  creator: string;
  avatar: string | null;
};

type VideoFeedProps = {
  category?: string;
};

export default function VideoFeed({ category = "All" }: VideoFeedProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  const playerRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    let active = true;

    async function loadVideos() {
      setLoading(true);
      setError("");

      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;

      // Authenticated viewers receive personalized ranking. Guest browsing keeps
      // the existing public chronological query and does not call the private feed RPC.
      if (userId) {
        const { data, error: videosError } = await supabase.rpc("get_thrones_recommended_videos", {
          p_feed: category === "Trending" ? "trending" : category === "Following" ? "following" : category === "Latest" ? "latest" : "for_you",
          p_category: ["All", "For You", "Following", "Trending", "Latest"].includes(category) ? null : category,
          p_limit: 60,
          p_offset: 0,
        });

        if (videosError) {
          if (active) {
            setError("Personalized feed abhi load nahi ho saka. Dobara try karein.");
            setLoading(false);
          }
          return;
        }

        const result = (data || []).filter((video: any) => Boolean(video.user_id) && Boolean(video.video_url)).map((video: any) => ({
          ...video,
          avatar: video.avatar_url || null,
        })) as Video[];

        if (active) {
          setVideos(result);
          setLoading(false);
        }
        return;
      }

      const { data, error: videosError } = await supabase
        .from("videos")
        .select("id,user_id,title,description,video_url,thumbnail_url,category,views,created_at,is_short")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(60);

      if (videosError) {
        if (active) {
          setError("Videos abhi load nahi ho sake. Dobara try karein.");
          setLoading(false);
        }
        return;
      }

      const rows = (data || []).filter((video) => Boolean(video.user_id) && Boolean(video.video_url));
      const userIds = [...new Set(rows.map((video) => video.user_id))];
      const { data: profileRows, error: profilesError } = userIds.length
        ? await supabase.from("profiles").select("id,display_name,username,avatar_url").in("id", userIds)
        : { data: [], error: null };

      if (profilesError) {
        if (active) {
          setError("Creator details load nahi ho sake. Dobara try karein.");
          setLoading(false);
        }
        return;
      }

      const profiles = new Map((profileRows || []).map((profile) => [profile.id, profile]));
      const result = rows.flatMap((video) => {
        const profile = profiles.get(video.user_id);
        if (!profile) return [];
        return [{
          ...video,
          creator: profile.display_name || profile.username || "Creator",
          avatar: profile.avatar_url || null,
        } as Video];
      });

      if (active) {
        setVideos(result);
        setLoading(false);
      }
    }

    loadVideos();
    return () => { active = false; };
  }, [category]);

  const visibleVideos = useMemo(() => {
    const filtered = ["All", "For You", "Following", "Trending", "Latest"].includes(category)
      ? [...videos]
      : videos.filter((video) => (video.category || "").toLowerCase() === category.toLowerCase());

    if (category === "Trending") {
      return filtered.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    }
    return filtered;
  }, [videos, category]);

  async function playVideo(id: string) {
    const current = playerRefs.current[id];
    if (!current) return;

    Object.entries(playerRefs.current).forEach(([key, player]) => {
      if (key !== id && player) player.pause();
    });

    try {
      if (current.paused) {
        await current.play();
        setPlaying(id);
      } else {
        current.pause();
        setPlaying(null);
      }
    } catch {
      setError("Video play nahi ho saka. Dobara try karein.");
    }
  }

  async function shareVideo(video: Video) {
    const url = `${window.location.origin}${video.is_short ? `/shorts?id=${video.id}` : `/watch/${video.id}`}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title, url });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // Sharing was cancelled or is unavailable.
    }
  }

  return (
    <section className="video-section">
      <div className="video-heading">
        <div>
          <span className="section-label">WATCH SOMETHING AMAZING</span>
          <h2>Discover Videos</h2>
        </div>
        <span className="version">THRONES</span>
      </div>

      {loading ? (
        <p className="video-feed-message">Loading videos...</p>
      ) : error ? (
        <p className="video-feed-message" role="alert">{error}</p>
      ) : visibleVideos.length === 0 ? (
        <div className="video-feed-message">
          {category === "All" ? "Abhi koi published video nahi hai." : `${category} category mein abhi videos nahi hain.`}
          <p><Link href="/explore">Explore all videos</Link></p>
        </div>
      ) : (
        <div className="video-grid">
          {visibleVideos.map((video) => (
            <article className={`video-card home-media-card ${video.is_short ? "home-short-card" : "home-regular-card"}`} key={video.id}>
              <div className={`video-thumbnail ${video.is_short ? "home-short-thumbnail" : "home-regular-thumbnail"}`}>
                {video.is_short && <span className="home-media-badge">SHORT</span> }
                <video
                  ref={(element) => { playerRefs.current[video.id] = element; }}
                  src={video.video_url}
                  poster={video.thumbnail_url || undefined}
                  controls
                  playsInline
                  preload="none"
                  onPlay={() => setPlaying(video.id)}
                  onPause={() => setPlaying((current) => current === video.id ? null : current)}
                  onEnded={() => setPlaying(null)}
                />
                {playing !== video.id && (
                  <button className="play-button" onClick={() => playVideo(video.id)} aria-label={`Play ${video.title}`}>▶</button>
                )}
              </div>

              <div className="video-info">
                <div className="creator-avatar">
                  {video.avatar ? <img src={video.avatar} alt="" /> : video.creator.charAt(0).toUpperCase()}
                </div>
                <div className="video-details">
                  <h3><Link href={video.is_short ? `/shorts?id=${video.id}` : `/watch/${video.id}`}>{video.title || (video.is_short ? "Untitled Short" : "Untitled video")}</Link></h3>
                  <p>{video.creator} <CreatorVerifiedBadge userId={video.user_id} /></p>
                  <p>{Number(video.views || 0).toLocaleString()} views · {new Date(video.created_at).toLocaleDateString()}</p>
                  {video.category && <p>{video.category}</p>}
                </div>
              </div>

              <div className="video-actions">
                <Link href={video.is_short ? `/shorts?id=${video.id}` : `/watch/${video.id}`}>{video.is_short ? "▶ Watch Short" : "▶ Watch"}</Link>
                <button type="button" onClick={() => shareVideo(video)}>↗ Share</button>
                <Link href={video.is_short ? `/shorts?id=${video.id}` : `/watch/${video.id}#comments`}>💬 Comment</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
