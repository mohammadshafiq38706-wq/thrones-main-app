"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./hashtag.css";
import "./hashtag.css";

type Video = { id: string; title: string; description: string | null; thumbnail_url: string | null; views: number | null; is_short: boolean | null };
type SocialItem = { id: string; caption: string | null; media_url: string; media_type: string; created_at: string };

export default function HashtagPage() {
  const params = useParams<{ tag: string }>();
  const tag = decodeURIComponent(params.tag || "").replace(/^#/, "").toLowerCase();
  const [videos, setVideos] = useState<Video[]>([]);
  const [posts, setPosts] = useState<SocialItem[]>([]);
  const [stories, setStories] = useState<SocialItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [videoResult, postResult, storyResult] = await Promise.all([
        supabase.from("videos").select("id,title,description,thumbnail_url,views,is_short").eq("status", "published").contains("hashtags", [tag]).order("created_at", { ascending: false }).limit(40),
        supabase.from("social_posts").select("id,caption,media_url,media_type,created_at").contains("hashtags", [tag]).order("created_at", { ascending: false }).limit(40),
        supabase.from("stories").select("id,caption,media_url,media_type,created_at").contains("hashtags", [tag]).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(40),
      ]);
      if (!active) return;
      setVideos(videoResult.error ? [] : (videoResult.data || []) as Video[]);
      setPosts(postResult.error ? [] : (postResult.data || []) as SocialItem[]);
      setStories(storyResult.error ? [] : (storyResult.data || []) as SocialItem[]);
      setLoading(false);
    }
    if (tag && /^[a-z0-9_]{1,30}$/.test(tag)) void load();
    else setLoading(false);
    return () => { active = false; };
  }, [tag]);

  const total = videos.length + posts.length + stories.length;
  return (
    <main className="thrones-hashtag-page">
      <header><Link href="/">THRONES</Link><Link href="/search">Search</Link></header>
      <section className="hashtag-hero"><span>THRONES DISCOVERY</span><h1>#{tag}</h1><p>Explore videos, posts and active stories with this hashtag.</p><strong>{total} results</strong></section>
      {loading ? <p className="hashtag-state">Finding content…</p> : total === 0 ? <p className="hashtag-state">No public content found for this hashtag yet.</p> : <>
        {videos.length > 0 && <section className="hashtag-section"><h2>Videos & Reels</h2><div className="hashtag-grid">{videos.map((item) => <Link className="hashtag-video-card" href={`/watch/${item.id}`} key={item.id}>{item.thumbnail_url ? <img src={item.thumbnail_url} alt="" /> : <div className="hashtag-placeholder">▶</div>}<div><b>{item.title}</b><small>{Number(item.views || 0).toLocaleString()} views · {item.is_short ? "Reel" : "Video"}</small></div></Link>)}</div></section>}
        {posts.length > 0 && <section className="hashtag-section"><h2>Community Posts</h2><div className="hashtag-social-grid">{posts.map((item) => <article key={item.id}>{item.media_type === "video" ? <video src={item.media_url} controls playsInline /> : <img src={item.media_url} alt="" />}<p>{item.caption}</p></article>)}</div></section>}
        {stories.length > 0 && <section className="hashtag-section"><h2>Active Stories</h2><div className="hashtag-social-grid">{stories.map((item) => <article key={item.id}>{item.media_type === "video" ? <video src={item.media_url} controls playsInline /> : <img src={item.media_url} alt="" />}<p>{item.caption}</p></article>)}</div></section>}
      </>}
      <footer><Link href="/create">Create with #{tag} ↗</Link></footer>
    </main>
  );
}
