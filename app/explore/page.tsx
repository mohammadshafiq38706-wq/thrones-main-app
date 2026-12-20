"use client";

<NotificationBell />
import NotificationBell from "../components/NotificationBell";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  category: string | null;
  views: number;
  likes_count: number;
  created_at: string;
  creator?: string;
  avatar?: string | null;
};

const categories = [
  "All",
  "Gaming",
  "Entertainment",
  "Music",
  "Technology",
  "Sports",
  "Education",
  "Lifestyle",
];

export default function ExplorePage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadVideos();
  }, []);

  async function loadVideos() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("videos")
      .select(`
        id,
        user_id,
        title,
        description,
        video_url,
        thumbnail_url,
        category,
        views,
        likes_count,
        created_at
      `)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      setError("Videos load nahi ho sake. Please try again.");
      setLoading(false);
      return;
    }

    const videoData = (data || []) as Video[];

    const userIds = [...new Set(videoData.map((v) => v.user_id))];

    let profiles: Record<
      string,
      { display_name: string | null; username: string | null; avatar_url: string | null }
    > = {};

    if (userIds.length > 0) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, display_name, username, avatar_url")
        .in("id", userIds);

      (profileData || []).forEach((p) => {
        profiles[p.id] = {
          display_name: p.display_name,
          username: p.username,
          avatar_url: p.avatar_url,
        };
      });
    }

    const finalVideos = videoData.map((video) => ({
      ...video,
      creator:
        profiles[video.user_id]?.display_name ||
        profiles[video.user_id]?.username ||
        "THRONES Creator",
      avatar: profiles[video.user_id]?.avatar_url || null,
    }));

    setVideos(finalVideos);
    setLoading(false);
  }

  const filteredVideos = videos.filter((video) => {
    const matchesSearch =
      video.title.toLowerCase().includes(search.toLowerCase()) ||
      (video.description || "").toLowerCase().includes(search.toLowerCase()) ||
      (video.creator || "").toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" ||
      (video.category || "").toLowerCase() === category.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="explore-page">

      {/* HEADER */}
      <header className="explore-header">

        <Link href="/" className="explore-logo">
          <span>T</span> THRONES
        </Link>

        <Link href="/profile" className="explore-profile">
          Profile
        </Link>

      </header>

      {/* HERO */}
      <section className="explore-hero">

        <span className="explore-eyebrow">
          DISCOVER YOUR UNIVERSE
        </span>

        <h1>
          Explore <span>THRONES.</span>
        </h1>

        <p>
          Discover videos, creators and trending content.
        </p>

        {/* SEARCH */}
        <div className="explore-search">

          <span>⌕</span>

          <input
            type="search"
            placeholder="Search videos or creators..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch("")}>
              ✕
            </button>
          )}

        </div>

      </section>

      {/* CATEGORIES */}
      <section className="explore-categories">

        {categories.map((item) => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            className={category === item ? "selected" : ""}
          >
            {item}
          </button>
        ))}

      </section>

      {/* VIDEO SECTION */}
      <section className="explore-content">

        <div className="explore-section-heading">

          <div>
            <span>FRESH CONTENT</span>
            <h2>
              {search ? "Search Results" : "Latest Videos"}
            </h2>
          </div>

          <button onClick={loadVideos}>
            ↻ Refresh
          </button>

        </div>

        {loading ? (

          <div className="explore-message">
            <div className="explore-loader"></div>
            Loading videos...
          </div>

        ) : error ? (

          <div className="explore-message">
            {error}
            <button onClick={loadVideos}>Try Again</button>
          </div>

        ) : filteredVideos.length === 0 ? (

          <div className="explore-empty">
            <div>✦</div>
            <h3>No Videos Found</h3>
            <p>
              Videos will appear here when creators publish them.
            </p>
          </div>

        ) : (

          <div className="explore-video-grid">

            {filteredVideos.map((video) => (

              <article className="explore-video-card" key={video.id}>

                <div className="explore-video-player">

                  <video
                    controls
                    playsInline
                    preload="none"
                    poster={video.thumbnail_url || undefined}
                  >
                    <source src={video.video_url} />
                    Your browser does not support video playback.
                  </video>

                </div>

                <div className="explore-video-info">

                  <div className="explore-creator-avatar">

                    {video.avatar ? (
                      <img src={video.avatar} alt={video.creator} />
                    ) : (
                      (video.creator || "T").charAt(0).toUpperCase()
                    )}

                  </div>

                  <div className="explore-video-details">

                    <h3>{video.title}</h3>

                    <p>{video.creator}</p>

                    <div className="explore-video-meta">
                      <span>
                        {Number(video.views || 0).toLocaleString()} views
                      </span>

                      <span>•</span>

                      <span>
                        {video.category || "Entertainment"}
                      </span>
                    </div>

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

      </section>

      {/* BOTTOM NAVIGATION */}
      <nav className="thrones-bottom-nav">

        <Link href="/" className="thrones-nav-item">
          <span>⌂</span>
          <span>Home</span>
        </Link>

        <Link href="/explore" className="thrones-nav-item nav-active">
          <span>⌕</span>
          <span>Explore</span>
        </Link>

        <Link href="/create" className="thrones-nav-item create-nav-item">
          <div className="create-nav-circle">+</div>
          <span>Create</span>
        </Link>

        <Link href="/shorts" className="thrones-nav-item">
          <span>▣</span>
          <span>Shorts</span>
        </Link>

        <Link href="/profile" className="thrones-nav-item">
          <span>◉</span>
          <span>Profile</span>
        </Link>

      </nav>

    </main>
  );
}