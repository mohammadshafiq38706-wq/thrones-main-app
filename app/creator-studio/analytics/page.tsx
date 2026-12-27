"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import BottomNavigation from "../../components/BottomNavigation";
import "./analytics.css";

type Video = {
  id: string;
  title: string | null;
  thumbnail_url: string | null;
  views: number | null;
  is_short: boolean | null;
  created_at: string;
  status: string | null;
};

type PerformanceVideo = Video & { likes: number };

const number = (value: number) => new Intl.NumberFormat("en-IN", { notation: value >= 100000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);

export default function CreatorAnalyticsPage() {
  const [videos, setVideos] = useState<PerformanceVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creatorName, setCreatorName] = useState("Creator");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        window.location.href = "/login?next=%2Fcreator-studio%2Fanalytics";
        return;
      }

      const [{ data: profile }, { data, error: videosError }] = await Promise.all([
        supabase.from("profiles").select("display_name,username").eq("id", user.id).maybeSingle(),
        supabase.from("videos").select("id,title,thumbnail_url,views,is_short,created_at,status").eq("user_id", user.id).eq("status", "published").order("created_at", { ascending: false }),
      ]);
      if (videosError) throw videosError;
      setCreatorName(profile?.display_name || profile?.username || "Creator");

      const ownVideos = (data || []) as Video[];
      const ids = ownVideos.map((video) => video.id);
      const { data: likeRows, error: likesError } = ids.length
        ? await supabase.from("video_likes").select("video_id").in("video_id", ids)
        : { data: [], error: null };
      if (likesError) throw likesError;

      const likeCounts = new Map<string, number>();
      (likeRows || []).forEach((row: { video_id: string }) => likeCounts.set(row.video_id, (likeCounts.get(row.video_id) || 0) + 1));
      setVideos(ownVideos.map((video) => ({ ...video, likes: likeCounts.get(video.id) || 0 })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analytics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadAnalytics(); }, [loadAnalytics]);

  const stats = useMemo(() => {
    const views = videos.reduce((sum, video) => sum + Number(video.views || 0), 0);
    const likes = videos.reduce((sum, video) => sum + video.likes, 0);
    const shorts = videos.filter((video) => video.is_short).length;
    return { views, likes, videos: videos.length, shorts, regular: videos.length - shorts, average: videos.length ? Math.round(views / videos.length) : 0 };
  }, [videos]);

  const topVideos = useMemo(() => [...videos].sort((a, b) => Number(b.views || 0) - Number(a.views || 0)).slice(0, 5), [videos]);

  return (
    <main className="th-analytics-page">
      <header className="ta-header">
        <Link href="/profile/content" className="ta-back" aria-label="Back to content manager">←</Link>
        <div className="ta-brand"><span>THRONES CREATOR STUDIO</span><h1>Analytics</h1></div>
        <Link href="/profile/content" className="ta-manage-link">Manage content</Link>
      </header>

      <section className="ta-main">
        <div className="ta-welcome">
          <div><span className="ta-eyebrow">YOUR CHANNEL PERFORMANCE</span><h2>Welcome back, {creatorName}</h2><p>Understand how your published videos and Shorts are performing.</p></div>
          <button onClick={() => void loadAnalytics()} disabled={loading}>↻ Refresh</button>
        </div>

        {error && <div className="ta-error" role="alert"><b>Analytics unavailable</b><p>{error}</p><button onClick={() => void loadAnalytics()}>Try again</button></div>}

        {loading ? <div className="ta-loading">Loading your creator analytics…</div> : !error && <>
          <div className="ta-note">Lifetime totals · Based on published content currently available in THRONES</div>
          <div className="ta-stats-grid">
            <article className="ta-stat ta-stat-primary"><span>Total views</span><strong>{number(stats.views)}</strong><small>Across all published videos</small><i>◉</i></article>
            <article className="ta-stat"><span>Published content</span><strong>{number(stats.videos)}</strong><small>{stats.regular} videos · {stats.shorts} Shorts</small><i>▣</i></article>
            <article className="ta-stat"><span>Total likes</span><strong>{number(stats.likes)}</strong><small>Likes on your published videos</small><i>♡</i></article>
            <article className="ta-stat"><span>Average views</span><strong>{number(stats.average)}</strong><small>Views per published item</small><i>↗</i></article>
          </div>

          <div className="ta-section-heading"><div><span className="ta-eyebrow">CONTENT INSIGHTS</span><h2>Top performing content</h2><p>Ranked by lifetime views</p></div><Link href="/profile/content">View all content ↗</Link></div>

          {topVideos.length ? <div className="ta-table">
            {topVideos.map((video, index) => <article className="ta-video-row" key={video.id}>
              <span className="ta-rank">{String(index + 1).padStart(2, "0")}</span>
              <div className="ta-thumb">{video.thumbnail_url ? <img src={video.thumbnail_url} alt="" /> : <span>▶</span>}</div>
              <div className="ta-video-title"><b>{video.title || "Untitled content"}</b><small>{video.is_short ? "SHORT" : "VIDEO"} · {new Date(video.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small></div>
              <div className="ta-metric"><b>{number(Number(video.views || 0))}</b><small>views</small></div>
              <div className="ta-metric ta-likes"><b>{number(video.likes)}</b><small>likes</small></div>
            </article>)}
          </div> : <div className="ta-empty"><span>▣</span><h3>Your analytics will appear here</h3><p>Publish a video or Short to start seeing performance data.</p><Link href="/create">Create content</Link></div>}

          <div className="ta-bottom-grid">
            <article className="ta-info-card"><span className="ta-info-icon">▤</span><div><h3>Content mix</h3><p>{stats.regular} standard videos and {stats.shorts} Shorts are published on your profile.</p></div><div className="ta-mix"><span style={{ width: stats.videos ? `${stats.regular / stats.videos * 100}%` : "0%" }} /><span style={{ width: stats.videos ? `${stats.shorts / stats.videos * 100}%` : "0%" }} /></div><small>Videos {stats.regular} · Shorts {stats.shorts}</small></article>
            <article className="ta-info-card"><span className="ta-info-icon">✦</span><div><h3>Creator tip</h3><p>Use a clear title and thumbnail, then review your top content regularly to understand what your audience enjoys.</p></div><Link href="/profile/content">Manage your content ↗</Link></article>
          </div>
          <p className="ta-disclaimer">Note: THRONES currently stores lifetime view totals, not per-day view history or watch-time events. This dashboard does not estimate daily views, watch time, or audience retention.</p>
        </>}
      </section>
      <BottomNavigation />
    </main>
  );
}
