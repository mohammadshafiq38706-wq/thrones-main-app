"use client";

import { useRef, useState } from "react";

const videos = [
  {
    id: 1,
    title: "Amazing Nature and Mountain Adventure",
    creator: "Nature World",
    views: "12K views",
    time: "2 days ago",
    thumbnail:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900",
    videoUrl:
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  },
  {
    id: 2,
    title: "Beautiful Ocean and Sunset Experience",
    creator: "Travel Universe",
    views: "8.5K views",
    time: "1 day ago",
    thumbnail:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900",
    videoUrl:
      "https://www.w3schools.com/html/mov_bbb.mp4",
  },
  {
    id: 3,
    title: "The Ultimate Gaming Experience",
    creator: "Gaming Zone",
    views: "25K views",
    time: "5 hours ago",
    thumbnail:
      "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900",
    videoUrl:
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  },
  {
    id: 4,
    title: "Explore the Beautiful City Lights",
    creator: "World Explorer",
    views: "5.2K views",
    time: "3 days ago",
    thumbnail:
      "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900",
    videoUrl:
      "https://www.w3schools.com/html/mov_bbb.mp4",
  },
];

export default function VideoFeed({ category = "All" }: { category?: string }) {
  const visibleVideos = category === "All" || category === "Trending"
    ? videos
    : category === "Gaming"
      ? videos.filter((video) => video.id === 3)
      : category === "Entertainment"
        ? videos.filter((video) => video.id !== 3)
        : [];
  const [liked, setLiked] = useState<number[]>([]);
  const [playing, setPlaying] = useState<number | null>(null);
  const playerRefs = useRef<Record<number, HTMLVideoElement | null>>({});

  const toggleLike = (id: number) => {
    setLiked((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : [...old, id]
    );
  };

  const playVideo = async (id: number) => {
    const currentVideo = playerRefs.current[id];

    if (!currentVideo) return;

    Object.entries(playerRefs.current).forEach(([key, video]) => {
      if (Number(key) !== id && video) {
        video.pause();
      }
    });

    try {
      if (currentVideo.paused) {
        await currentVideo.play();
        setPlaying(id);
      } else {
        currentVideo.pause();
        setPlaying(null);
      }
    } catch {
      alert("Video play nahi ho saka. Dobara try karein.");
    }
  };

  const shareVideo = async (title: string) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Link copied!");
      }
    } catch {
      // User cancelled sharing.
    }
  };

  return (
    <section className="video-section">
      <div className="video-heading">
        <div>
          <span className="section-label">
            WATCH SOMETHING AMAZING
          </span>
          <h2>Discover Videos</h2>
        </div>
        <span className="version">THRONES V4</span>
      </div>

      <div className="video-grid">
        {visibleVideos.map((video) => (
          <article className="video-card" key={video.id}>
            <div className="video-thumbnail">

              <video
                ref={(element) => {
                  playerRefs.current[video.id] = element;
                }}
                src={video.videoUrl}
                poster={video.thumbnail}
                controls
                playsInline
                preload="none"
                onPlay={() => setPlaying(video.id)}
                onPause={() => {
                  setPlaying((current) =>
                    current === video.id ? null : current
                  );
                }}
                onEnded={() => setPlaying(null)}
              />

              {playing !== video.id && (
                <button
                  className="play-button"
                  onClick={() => playVideo(video.id)}
                  aria-label="Play video"
                >
                  ▶
                </button>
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

              <button onClick={() => shareVideo(video.title)}>
                ↗ Share
              </button>

              <button
                onClick={() => alert("Comments coming soon!")}
              >
                💬 Comment
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}