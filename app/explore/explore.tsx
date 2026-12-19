"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import "./explore.css";

type Video = {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  video_url: string;
  category: string | null;
  views: number;
  created_at: string;
  user_id: string;
};

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  followers_count: number;
};

const categories = [
  "All",
  "Entertainment",
  "Gaming",
  "Music",
  "Education",
  "Technology",
  "Sports",
  "Comedy",
  "Lifestyle",
];

export default function ExplorePage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [creators, setCreators] = useState<Profile[]>([]);
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExplore();
  }, []);

  async function loadExplore() {
    setLoading(true);

    const [videoResult, creatorResult] = await Promise.all([
      supabase
        .from("videos")
        .select("*")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(60),

      supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url, followers_count")
        .order("followers_count", { ascending: false })
        .limit(12),
    ]);

    if (!videoResult.error) {
      setVideos(videoResult.data || []);
    }

    if (!creatorResult.error) {
      setCreators(creatorResult.data || []);
    }

    setLoading(false);
  }

  const filteredVideos =
    category === "All"
      ? videos
      : videos.filter(
          (video) =>
            video.category?.toLowerCase() === category.toLowerCase()
        );

  const trendingVideos = [...videos]
    .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
    .slice(0, 8);

  const latestVideos = [...videos]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    )
    .slice(0, 8);

  function VideoCard({ video }: { video: Video }) {
    return (
      <Link href={`/watch/${video.id}`} className="explore-video-card">
        <div className="explore-thumbnail">
          {video.thumbnail_url ? (
            <img src={video.thumbnail_url} alt={video.title} />
          ) : (
            <div className="explore-no-thumbnail">THRONES</div>
          )}
        </div>

        <div className="explore-video-info">
          <h3>{video.title}</h3>
          <p>
            {Number(video.views || 0).toLocaleString()} views
            {" · "}
            {video.category || "Entertainment"}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <main className="explore-page">
      <header className="explore-header">
        <Link href="/" className="explore-logo">
          THRONES<span>.</span>
        </Link>
        <h1>Explore</h1>
        <Link href="/search" className="explore-search">
          Search
        </Link>
      </header>

      <section className="explore-hero">
        <span>DISCOVER SOMETHING NEW</span>
        <h2>Explore Your World.</h2>
        <p>Discover trending videos, creators and fresh content.</p>
      </section>

      <section className="explore-categories">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? "active" : ""}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </section>

      {loading ? (
        <div className="explore-loading">Loading Explore...</div>
      ) : (
        <>
          {category === "All" && (
            <section className="explore-section">
              <div className="explore-section-heading">
                <div>
                  <span>POPULAR RIGHT NOW</span>
                  <h2>🔥 Trending Videos</h2>
                </div>
              </div>

              <div className="explore-video-grid">
                {trendingVideos.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </section>
          )}

          {category === "All" && (
            <section className="explore-section">
              <div className="explore-section-heading">
                <div>
                  <span>CREATORS TO DISCOVER</span>
                  <h2>👥 Suggested Creators</h2>
                </div>
              </div>

              <div className="explore-creators">
                {creators.map((creator) => (
                  <Link
                    href={`/user/${creator.id}`}
                    className="explore-creator-card"
                    key={creator.id}
                  >
                    {creator.avatar_url ? (
                      <img src={creator.avatar_url} alt="" />
                    ) : (
                      <div className="creator-avatar-placeholder">
                        {(creator.display_name || "T")
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                    <h3>{creator.display_name || "THRONES Creator"}</h3>
                    <p>
                      @{creator.username || "creator"}
                    </p>
                    <span>
                      {Number(creator.followers_count || 0).toLocaleString()}{" "}
                      followers
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="explore-section">
            <div className="explore-section-heading">
              <div>
                <span>FRESH CONTENT</span>
                <h2>🆕 {category === "All" ? "Latest Videos" : category}</h2>
              </div>
            </div>

            {filteredVideos.length > 0 ? (
              <div className="explore-video-grid">
                {(category === "All"
                  ? latestVideos
                  : filteredVideos
                ).map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            ) : (
              <div className="explore-empty">
                No videos found in this category.
              </div>
            )}
          </section>

          {category === "All" && (
            <section className="explore-section">
              <div className="explore-section-heading">
                <div>
                  <span>MOST WATCHED</span>
                  <h2>📈 Most Viewed</h2>
                </div>
              </div>

              <div className="explore-video-grid">
                {trendingVideos.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <nav className="explore-bottom-nav">
        <Link href="/">Home</Link>
        <Link href="/explore" className="selected">Explore</Link>
        <Link href="/create">Create</Link>
        <Link href="/shorts">Shorts</Link>
        <Link href="/profile">Profile</Link>
      </nav>
    </main>
  );
}