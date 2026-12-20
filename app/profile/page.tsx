"use client";


import BottomNavigation from "../components/BottomNavigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import "./profile.css";

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
};

type Video = {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  is_short: boolean;
};

type Tab = "posts" | "shorts" | "liked";

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [likedVideos, setLikedVideos] = useState<Video[]>([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>("posts");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      setProfile(profileData);

      const { data: videoData } = await supabase
        .from("videos")
        .select("id,title,video_url,thumbnail_url,views,is_short")
        .eq("user_id", user.id)
        .eq("status", "published")
        .order("created_at", { ascending: false });

      setVideos(videoData || []);

      const { count: followerCount } = await supabase
        .from("creator_follows")
        .select("*", { count: "exact", head: true })
        .eq("creator_id", user.id);

      const { count: followingCount } = await supabase
        .from("creator_follows")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", user.id);

      setFollowers(followerCount || 0);
      setFollowing(followingCount || 0);

      const { data: likedData } = await supabase
        .from("video_likes")
        .select("video_id")
        .eq("user_id", user.id);

      if (likedData && likedData.length > 0) {
        const ids = likedData.map((item) => item.video_id);

        const { data: likedVideoData } = await supabase
          .from("videos")
          .select("id,title,video_url,thumbnail_url,views,is_short")
          .in("id", ids)
          .eq("status", "published");

        setLikedVideos(likedVideoData || []);
      } else {
        setLikedVideos([]);
      }
    } catch (error) {
      console.error("Profile loading error:", error);
    } finally {
      setLoading(false);
    }
  }

  async function shareProfile() {
    if (!profile) return;

    const url = `${window.location.origin}/user/${profile.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "THRONES Profile",
          text: `Check out ${profile.display_name || "this creator"} on THRONES`,
          url,
        });
      } catch {
        // Sharing cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        alert("Profile link copied!");
      } catch {
        alert("Unable to copy profile link.");
      }
    }
  }

  if (loading) {
    return (
      <div className="th-profile-loading">
        <div className="th-loader" />
        <p>Loading THRONES Profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="th-profile-loading">
        <h2>Login Required</h2>
        <Link href="/login">Login to THRONES</Link>
      </div>
    );
  }

  const displayName = profile.display_name || "THRONES User";

  const visibleVideos =
    activeTab === "posts"
      ? videos.filter((video) => !video.is_short)
      : activeTab === "shorts"
        ? videos.filter((video) => video.is_short)
        : likedVideos;

  return (
    <main className="th-profile-page">

      {/* Background Effects */}
      <div className="th-profile-glow th-glow-one" />
      <div className="th-profile-glow th-glow-two" />

      {/* Header */}
      <header className="th-profile-header">
        <Link href="/" className="th-profile-logo">
          THRONES<span>.</span>
        </Link>

        <Link href="/profile/settings" className="th-settings-btn">
          ⚙
        </Link>
      </header>

      {/* Profile Card */}
      <section className="th-profile-card">

        <div className="th-profile-cover">
          <div className="th-cover-orb" />
          <span className="th-cover-label">
            CREATE YOUR WORLD
          </span>
        </div>

        <div className="th-profile-main">

          {/* Avatar */}
          <div className="th-profile-avatar-wrap">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Profile"
                className="th-profile-avatar"
              />
            ) : (
              <div className="th-profile-avatar th-avatar-placeholder">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <span className="th-online-dot" />
          </div>

          <div className="th-profile-name-row">
            <div>
              <h1>{displayName}</h1>
              <p className="th-profile-username">
                @{profile.username || "thronesuser"}
              </p>
            </div>

            <span className="th-creator-badge">✦ CREATOR</span>
          </div>

          <p className="th-profile-bio">
            {profile.bio || "Welcome to my THRONES world. ✨"}
          </p>

          {/* Stats */}<div className="th-profile-stats">

  <div className="th-stat">
    <strong>{videos.length}</strong>
    <span>Posts</span>
  </div>

  <Link href="/profile/followers" className="th-stat">
    <strong>{followers.toLocaleString()}</strong>
    <span>Followers</span>
  </Link>

  <Link href="/profile/following" className="th-stat">
    <strong>{following.toLocaleString()}</strong>
    <span>Following</span>
  </Link>

</div>

          {/* Actions */}
          <div className="th-profile-actions">

            <Link href="/profile/edit" className="th-edit-btn">
              Edit Profile
            </Link>

            <button
              onClick={shareProfile}
              className="th-share-btn"
            >
              ↗ Share Profile
            </button>

          </div>

          <Link
            href={`/user/${profile.id}`}
            className="th-public-profile-link"
          >
            View Public Profile →
          </Link>

        </div>
      </section>

      {/* Content */}
      <section className="th-profile-content">

        <div className="th-content-heading">
          <div>
            <h2>My Content</h2>
            <p>Your creative universe</p>
          </div>

          <Link href="/create" className="th-create-btn">
            + Create
          </Link>
        </div>

        {/* Tabs */}
        <div className="th-profile-tabs">

          <button
            className={activeTab === "posts" ? "active" : ""}
            onClick={() => setActiveTab("posts")}
          >
            ▦ Posts
          </button>

          <button
            className={activeTab === "shorts" ? "active" : ""}
            onClick={() => setActiveTab("shorts")}
          >
            ▷ Shorts
          </button>

          <button
            className={activeTab === "liked" ? "active" : ""}
            onClick={() => setActiveTab("liked")}
          >
            ♡ Liked
          </button>

        </div>

        {/* Video Grid */}
        {visibleVideos.length === 0 ? (

          <div className="th-empty-content">
            <div className="th-empty-icon">✦</div>
            <h3>No content yet</h3>
            <p>Your creative journey starts here.</p>
            <Link href="/create">Upload Your First Video</Link>
          </div>

        ) : (

          <div className="th-profile-grid">

            {visibleVideos.map((video) => (

              <Link
                href={`/watch/${video.id}`}
                key={video.id}
                className="th-video-card"
              >

                <div className="th-video-thumb">

                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                    />
                  ) : (
                    <div className="th-video-placeholder">
                      ▶
                    </div>
                  )}

                  {video.is_short && (
                    <span className="th-short-label">SHORT</span>
                  )}

                  <span className="th-video-play">▶</span>

                </div>

                <div className="th-video-info">
                  <h3>{video.title}</h3>
                  <span>
                    ◉ {Number(video.views || 0).toLocaleString()} views
                  </span>
                </div>

              </Link>

            ))}

          </div>

        )}

      </section>

      {/* Bottom Navigation */}
      <nav className="th-profile-bottom-nav">

        <Link href="/">
          <span>⌂</span>
          Home
        </Link>

        <Link href="/explore">
          <span>⌕</span>
          Explore
        </Link>

        <Link href="/create" className="th-nav-create">
          <span>+</span>
</Link>

        <Link href="/shorts">
          <span>▷</span>
          Shorts
        </Link>

        <Link href="/profile" className="th-nav-active">
          <span>◉</span>
          Profile
        </Link>

      </nav>

    </main>
  );
}