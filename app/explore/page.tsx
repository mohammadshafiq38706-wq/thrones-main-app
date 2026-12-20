"use client";

import BottomNavigation from "../components/BottomNavigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import NotificationBell from "../components/NotificationBell";
import "./explore.css";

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
      .limit(60);

    if (error) {
      setError("Videos load nahi ho sake.");
      setLoading(false);
      return;
    }

    const videoData = (data || []) as Video[];

    const userIds = [
      ...new Set(videoData.map((v) => v.user_id)),
    ];

    const profiles: Record<
      string,
      {
        display_name: string | null;
        username: string | null;
        avatar_url: string | null;
      }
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
    const text = search.toLowerCase();

    const matchesSearch =
      video.title.toLowerCase().includes(text) ||
      (video.description || "").toLowerCase().includes(text) ||
      (video.creator || "").toLowerCase().includes(text);

    const matchesCategory =
      category === "All" ||
      (video.category || "").toLowerCase() ===
        category.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="explore-page">

      {/* HEADER */}

      <header className="explore-header">

        <Link href="/" className="explore-logo">
          <span>T</span>
          THRONES
        </Link>

        <div className="explore-header-actions">

          <Link href="/search" className="explore-search-icon">
            ⌕
          </Link>

          <NotificationBell />

          <Link href="/profile" className="explore-profile">
            Profile
          </Link>

        </div>

      </header>

      {/* SEARCH */}

      <section className="explore-top">

        <div className="explore-heading">
          <span>DISCOVER YOUR UNIVERSE</span>
          <h1>Explore</h1>
        </div>

        <div className="explore-search">

          <span>⌕</span>

          <input
            type="search"
            placeholder="Search videos and creators..."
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

      {/* CATEGORY FILTER */}

      <section className="explore-categories">

        {categories.map((item) => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            className={
              category === item ? "selected" : ""
            }
          >
            {item}
          </button>
        ))}

      </section>

      {/* FEED HEADING */}

      <section className="explore-feed-section">

        <div className="explore-feed-heading">
          <div>
            <h2>
              {search ? "Search Results" : "Discover"}
            </h2>
            <p>Discover something extraordinary.</p>
          </div>

          <button
            className="explore-refresh"
            onClick={loadVideos}
          >
            ↻
          </button>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="explore-message">
            <div className="explore-loader"></div>
            Loading discoveries...
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="explore-message">
            {error}
            <button onClick={loadVideos}>
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY */}

        {!loading &&
          !error &&
          filteredVideos.length === 0 && (
            <div className="explore-empty">
              <div>✦</div>
              <h3>Nothing to Discover Yet</h3>
              <p>
                Try another search or category.
              </p>
            </div>
          )}

        {/* INSTAGRAM STYLE GRID */}

        {!loading &&
          !error &&
          filteredVideos.length > 0 && (

            <div className="explore-instagram-grid">

              {filteredVideos.map((video, index) => (

                <Link
                  href={`/watch/${video.id}`}
                  className={`explore-tile tile-${index % 10}`}
                  key={video.id}
                  title={video.title}
                >

                  <div className="explore-tile-media">

                    {video.thumbnail_url ? (
                      <img
                        src={video.thumbnail_url}
                        alt={video.title}
                        loading="lazy"
                      />
                    ) : (
                      <video
                        src={video.video_url}
                        muted
                        playsInline
                        preload="none"
                      />
                    )}

                    <div className="explore-tile-overlay">

                      <div className="explore-tile-play">
                        ▶
                      </div>

                      <div className="explore-tile-info">

                        <div className="explore-tile-creator">

                          {video.avatar ? (
                            <img
                              src={video.avatar}
                              alt=""
                            />
                          ) : (
                            <span>
                              {(video.creator || "T")
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                          )}

                          <strong>
                            {video.creator}
                          </strong>

                        </div>

                        <h3>{video.title}</h3>

                        <div className="explore-tile-stats">
                          <span>
                            ▶ {Number(video.views || 0).toLocaleString()}
                          </span>

                          <span>
                            ♥ {Number(video.likes_count || 0).toLocaleString()}
                          </span>
                        </div>

                      </div>

                    </div>

                    <div className="explore-tile-category">
                      {video.category || "Entertainment"}
                    </div>

                  </div>

                </Link>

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

        <Link
          href="/explore"
          className="thrones-nav-item nav-active"
        >
          <span>⌕</span>
          <span>Explore</span>
        </Link>

        <Link
          href="/create"
          className="thrones-nav-item create-nav-item"
        >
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