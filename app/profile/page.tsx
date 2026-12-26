"use client";

import BottomNavigation from "../components/BottomNavigation";
import NotificationBell from "../components/NotificationBell";
import { useCallback, useEffect, useState } from "react";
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
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw authError;
      }

      if (!user) {
        setProfile(null);
        setVideos([]);
        setLikedVideos([]);
        setLoading(false);
        return;
      }

      // PROFILE
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select(
            "id, username, display_name, bio, avatar_url"
          )
          .eq("id", user.id)
          .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (!profileData) {
        setProfile(null);
        setVideos([]);
        setLikedVideos([]);
        setError("Profile not found. Please complete your profile.");
        return;
      }

      setProfile(profileData);

      // USER VIDEOS
      const { data: videoData, error: videoError } =
        await supabase
          .from("videos")
          .select(
            "id, title, video_url, thumbnail_url, views, is_short"
          )
          .eq("user_id", user.id)
          .eq("status", "published")
          .order("created_at", { ascending: false });

      if (videoError) {
        throw videoError;
      }

      setVideos(videoData || []);

      // FOLLOWERS
      const { count: followerCount, error: followerError } =
        await supabase
          .from("creator_follows")
          .select("*", {
            count: "exact",
            head: true,
          })
          .eq("creator_id", user.id);

      if (followerError) {
        throw followerError;
      }

      setFollowers(followerCount || 0);

      // FOLLOWING
      const { count: followingCount, error: followingError } =
        await supabase
          .from("creator_follows")
          .select("*", {
            count: "exact",
            head: true,
          })
          .eq("follower_id", user.id);

      if (followingError) {
        throw followingError;
      }

      setFollowing(followingCount || 0);

      // LIKED VIDEOS
      const { data: likedData, error: likedError } =
        await supabase
          .from("video_likes")
          .select("video_id")
          .eq("user_id", user.id);

      if (likedError) {
        throw likedError;
      }

      if (likedData && likedData.length > 0) {
        const ids = likedData.map((item) => item.video_id);

        const { data: likedVideoData, error: likedVideoError } =
          await supabase
            .from("videos")
            .select(
              "id, title, video_url, thumbnail_url, views, is_short"
            )
            .in("id", ids)
            .eq("status", "published")
            .order("created_at", { ascending: false });

        if (likedVideoError) {
          throw likedVideoError;
        }

        setLikedVideos(likedVideoData || []);
      } else {
        setLikedVideos([]);
      }
    } catch (err) {
      console.error("Profile loading error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // SHARE PROFILE
  async function shareProfile() {
    if (!profile || sharing) return;

    setSharing(true);

    const url = `${window.location.origin}/user/${profile.id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "THRONES Profile",
          text: `Check out ${
            profile.display_name || "this creator"
          } on THRONES`,
          url,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        alert("Profile link copied!");
      } else {
        window.prompt("Copy your profile link:", url);
      }
    } catch (err) {
      if (
        err instanceof Error &&
        err.name !== "AbortError"
      ) {
        console.error("Share error:", err);
        window.prompt("Copy your profile link:", url);
      }
    } finally {
      setSharing(false);
    }
  }

  // LOADING
  if (loading) {
    return (
      <main className="th-profile-page">
        <div className="th-profile-loading">
          <div className="th-loader" />
          <p>Loading THRONES Profile...</p>
        </div>

        <BottomNavigation />
      </main>
    );
  }

  // LOGIN REQUIRED
  if (!profile) {
    return (
      <main className="th-profile-page">
        <div className="th-profile-loading">
          <h2>
            {error ? "Profile Unavailable" : "Login Required"}
          </h2>

          <p>
            {error ||
              "Please login to access your THRONES Profile."}
          </p>

          {error ? (
            <button onClick={loadProfile}>
              Try Again
            </button>
          ) : (
            <Link href="/login">
              Login to THRONES
            </Link>
          )}
        </div>

        <BottomNavigation />
      </main>
    );
  }

  const displayName =
    profile.display_name || "THRONES User";

  const posts = videos.filter(
    (video) => !video.is_short
  );

  const shorts = videos.filter(
    (video) => video.is_short
  );

  const visibleVideos =
    activeTab === "posts"
      ? posts
      : activeTab === "shorts"
        ? shorts
        : likedVideos;

  return (
    <main className="th-profile-page">

      {/* BACKGROUND */}
      <div className="th-profile-glow th-glow-one" />
      <div className="th-profile-glow th-glow-two" />

      {/* HEADER */}
      <header className="th-profile-header">
        <Link href="/" className="th-profile-logo">
          THRONES<span>.</span>
        </Link>

        <div className="th-profile-header-actions">
          <NotificationBell />
          <Link
          href="/profile/settings"
          className="th-settings-btn"
          aria-label="Settings"
        >
          ⚙
          </Link>
        </div>
      </header>

      {/* PROFILE CARD */}
      <section className="th-profile-card">

        <div className="th-profile-cover">
          <div className="th-cover-orb" />

          <span className="th-cover-label">
            CREATE YOUR WORLD
          </span>
        </div>

        <div className="th-profile-main">

          {/* AVATAR */}
          <div className="th-profile-avatar-wrap">

            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={`${displayName} profile`}
                className="th-profile-avatar"
              />
            ) : (
              <div className="th-profile-avatar th-avatar-placeholder">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <span className="th-online-dot" />

          </div>

          {/* NAME */}
          <div className="th-profile-name-row">

            <div>
              <h1>{displayName}</h1>

              <p className="th-profile-username">
                @{profile.username || "thronesuser"}
              </p>
            </div>

            <span className="th-creator-badge">
              ✦ CREATOR
            </span>

          </div>

          {/* BIO */}
          <p className="th-profile-bio">
            {profile.bio ||
              "Welcome to my THRONES world. ✨"}
          </p>

          {/* STATS */}
          <div className="th-profile-stats">

            <div className="th-stat">
              <strong>
                {posts.length.toLocaleString()}
              </strong>
              <span>Posts</span>
            </div>

            <Link
              href="/profile/followers"
              className="th-stat"
            >
              <strong>
                {followers.toLocaleString()}
              </strong>
              <span>Followers</span>
            </Link>

            <Link
              href="/profile/following"
              className="th-stat"
            >
              <strong>
                {following.toLocaleString()}
              </strong>
              <span>Following</span>
            </Link>

          </div>

          {/* ACTIONS */}
          <div className="th-profile-actions">

            <Link
              href="/profile/edit"
              className="th-edit-btn"
            >
              Edit Profile
            </Link>

            <button
              onClick={shareProfile}
              className="th-share-btn"
              disabled={sharing}
            >
              {sharing
                ? "Sharing..."
                : "↗ Share Profile"}
            </button>

          </div>

          {/* PUBLIC PROFILE */}
          <Link
            href={`/user/${profile.id}`}
            className="th-public-profile-link"
          >
            View Public Profile →
          </Link>

        </div>
      </section>

      {/* CONTENT */}
      <section className="th-profile-content">

        <div className="th-content-heading">

          <div>
            <h2>My Content</h2>
            <p>Your creative universe</p>
          </div>

          <Link
            href="/create"
            className="th-create-btn"
          >
            + Create
          </Link>

        </div>

        {/* DATA ERROR */}
        {error && (
          <div className="th-empty-content">
            <h3>Some profile data could not load</h3>
            <p>{error}</p>

            <button onClick={loadProfile}>
              Retry
            </button>
          </div>
        )}

        {/* TABS */}
        <div className="th-profile-tabs">

          <button
            className={
              activeTab === "posts" ? "active" : ""
            }
            onClick={() => setActiveTab("posts")}
          >
            ▦ Posts
          </button>

          <button
            className={
              activeTab === "shorts" ? "active" : ""
            }
            onClick={() => setActiveTab("shorts")}
          >
            ▷ Shorts
          </button>

          <button
            className={
              activeTab === "liked" ? "active" : ""
            }
            onClick={() => setActiveTab("liked")}
          >
            ♡ Liked
          </button>

        </div>

        {/* EMPTY STATE */}
        {visibleVideos.length === 0 ? (

          <div className="th-empty-content">

            <div className="th-empty-icon">
              ✦
            </div>

            <h3>
              {activeTab === "posts"
                ? "No Posts Yet"
                : activeTab === "shorts"
                  ? "No Shorts Yet"
                  : "No Liked Videos"}
            </h3>

            <p>
              {activeTab === "liked"
                ? "Videos you like will appear here."
                : "Your creative journey starts here."}
            </p>

            {activeTab !== "liked" && (
              <Link href="/create">
                Upload Your First Video
              </Link>
            )}

          </div>

        ) : (

          /* VIDEO GRID */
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
                      loading="lazy"
                    />
                  ) : (
                    <div className="th-video-placeholder">
                      ▶
                    </div>
                  )}

                  {video.is_short && (
                    <span className="th-short-label">
                      SHORT
                    </span>
                  )}

                  <span className="th-video-play">
                    ▶
                  </span>

                </div>

                <div className="th-video-info">

                  <h3>{video.title}</h3>

                  <span>
                    ◉{" "}
                    {Number(
                      video.views || 0
                    ).toLocaleString()}{" "}
                    views
                  </span>

                </div>

              </Link>

            ))}

          </div>

        )}

      </section>

      {/* SHARED BOTTOM NAVIGATION */}
      <BottomNavigation />

    </main>
  );
}