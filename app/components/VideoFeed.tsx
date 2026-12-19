"use client";

import { useState } from "react";

const videos = [
  {
    id: 1,
    title: "Amazing Nature and Mountain Adventure",
    creator: "Nature World",
    views: "12K views",
    time: "2 days ago",
    thumbnail: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900",
    duration: "12:45",
  },
  {
    id: 2,
    title: "Beautiful Ocean and Sunset Experience",
    creator: "Travel Universe",
    views: "8.5K views",
    time: "1 day ago",
    thumbnail: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900",
    duration: "08:32",
  },
  {
    id: 3,
    title: "The Ultimate Gaming Experience",
    creator: "Gaming Zone",
    views: "25K views",
    time: "5 hours ago",
    thumbnail: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900",
    duration: "15:20",
  },
  {
    id: 4,
    title: "Explore the Beautiful City Lights",
    creator: "World Explorer",
    views: "5.2K views",
    time: "3 days ago",
    thumbnail: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900",
    duration: "09:15",
  },
];

export default function VideoFeed() {
  const [liked, setLiked] = useState<number[]>([]);
  const [playing, setPlaying] = useState<number | null>(null);

  const toggleLike = (id: number) => {
    setLiked((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : [...old, id]
    );
  };

  const shareVideo = async (title: string) => {
    if (navigator.share) {
      await navigator.share({
        title,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert("Link copied!");
    }
  };

  return (
    <section className="video-section">
      <div className="video-heading">
        <div>
          <span className="section-label">WATCH SOMETHING AMAZING</span>
          <h2>Discover Videos</h2>
        </div>
        <span className="version">THRONES FEED</span>
      </div>

      <div className="video-grid">
        {videos.map((video) => (
          <article className="video-card" key={video.id}>
            <div className="video-thumbnail">
              {playing === video.id ? (
                <div className="video-placeholder">
                  <span>▶</span>
                  <p>Video player will be connected soon.</p>
                </div>
              ) : (
                <>
                  <img src={video.thumbnail} alt={video.title} />
                  <button
                    className="play-button"
                    onClick={() => setPlaying(video.id)}
                    aria-label="Play video"
                  >
                    ▶
                  </button>
                  <span className="duration">{video.duration}</span>
                </>
              )}
            </div>

            <div className="video-info">
              <div className="creator-avatar">
                {video.creator.charAt(0)}
              </div>

              <div className="video-details">
                <h3>{video.title}</h3>
                <p>{video.creator}</p>
                <p>{video.views} · {video.time}</p>
              </div>
            </div>

            <div className="video-actions">
              <button
                className={liked.includes(video.id) ? "liked" : ""}
                onClick={() => toggleLike(video.id)}
              >
                {liked.includes(video.id) ? "♥ Liked" : "♡ Like"}
              </button>

              <button
                onClick={() => shareVideo(video.title)}
              >
                ↗ Share
              </button>

              <button onClick={() => alert("Comments coming soon!")}>
                💬 Comment
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}