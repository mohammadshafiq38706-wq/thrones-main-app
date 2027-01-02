"use client";

import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import BottomNavigation from "../components/BottomNavigation";
import NotificationBell from "../components/NotificationBell";
import CreatorVerifiedBadge from "../components/CreatorVerifiedBadge";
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
  creator_categories: string[] | null;
  location: string | null;
  country: string | null;
  state_province: string | null;
  district: string | null;
  city: string | null;
  area_locality: string | null;
  postal_code: string | null;
};

type SocialPost = { id: string; caption: string; media_url: string; media_type: string; created_at: string; };

type Video = {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  is_short: boolean;
};

type Tab = "posts" | "videos" | "shorts" | "liked";

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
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

      // A guest has no Supabase session. Treat that as a normal
      // unauthenticated state instead of exposing "Auth session missing".
      if (!user) {
        setProfile(null);
        setVideos([]);
        setSocialPosts([]);
        setLikedVideos([]);
        setError("");
        setLoading(false);
        return;
      }

      if (authError) {
        throw authError;
      }

      // PROFILE
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select(
            "id, username, display_name, bio, avatar_url, creator_categories, location, country, state_province, district, city, area_locality, postal_code"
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

      const { data: socialPostData, error: socialPostError } = await supabase
        .from("social_posts")
        .select("id,caption,media_url,media_type,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (socialPostError) throw socialPostError;
      setSocialPosts(socialPostData || []);

      // FOLLOWERS
      const { count: followerCount, error: followerError } =
        await supabase
          .from("creator_follows")
          .select("*", {
            count: "exact",
            head: true,
          })
          .eq("creator_id", user.id)
          .eq("status", "accepted");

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
          .eq("follower_id", user.id)
          .eq("status", "accepted");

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

  const posts = socialPosts;

  const regularVideos = videos.filter((video) => !video.is_short);

  const shorts = videos.filter(
    (video) => video.is_short
  );

  const visibleVideos =
    activeTab === "videos"
      ? regularVideos
      : activeTab === "shorts"
        ? shorts
        : activeTab === "liked"
          ? likedVideos
          : [];

  return (
    <main className="th-profile-page">
      <PageBuilderScreenContent screen="profile" />

      {/* BACKGROUND */}
      <div className="th-profile-glow th-glow-one" />
      <div className="th-profile-glow th-glow-two" />

      {/* HEADER */}
      <header className="th-profile-header">
        <div className="th-profile-brand-row">
          <Link href="/" className="th-profile-logo">
            THRONES<span>.</span>
          </Link>
          <Link href="/partner-program" className="profile-partner-top" aria-label="THRONES Partner Program">
            <span>♛</span><small>Partner</small>
          </Link>
        </div>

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

      {/* SOCIAL PROFILE — Instagram-inspired information architecture */}
      <section className="social-profile">
        <div className="social-profile-identity">
          <div className="social-profile-avatar-ring">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={`${displayName} profile`} className="social-profile-avatar" />
            ) : (
              <div className="social-profile-avatar social-avatar-placeholder">{displayName.charAt(0).toUpperCase()}</div>
            )}
          </div>
          <div className="social-profile-stats">
            <div><strong>{posts.length.toLocaleString()}</strong><span>posts</span></div>
            <Link href="/profile/followers"><strong>{followers.toLocaleString()}</strong><span>followers</span></Link>
            <Link href="/profile/following"><strong>{following.toLocaleString()}</strong><span>following</span></Link>
          </div>
        </div>

        <div className="social-profile-bio">
          <h1>{displayName} <CreatorVerifiedBadge userId={profile.id} /></h1>
          <p className="social-profile-handle">@{profile.username || "thronesuser"} <span>·</span> <b>Creator</b></p>
          <p className="social-profile-description">{profile.bio || "Welcome to my THRONES world. Share what you create."}</p>
          {([profile.city, profile.state_province, profile.country].filter(Boolean).join(", ") || profile.location) ? <p className="social-profile-location">⌖ {[profile.city, profile.state_province, profile.country].filter(Boolean).join(", ") || profile.location}</p> : null}
          {profile.creator_categories?.length ? <div className="social-creator-categories" aria-label="Your creator categories">{profile.creator_categories.map((category) => <span key={category}>{category}</span>)}</div> : null}
          <Link href={`/user/${profile.id}`} className="social-profile-public">@{profile.username || "creator"} · Public profile</Link>
        </div>

        <div className="social-profile-actions">
          <Link href="/profile/edit" className="social-edit-profile">Edit profile</Link>
          <Link href="/creator-verification" className="social-share-profile">♛ Get Verified</Link>
          <button type="button" onClick={shareProfile} disabled={sharing} className="social-share-profile">{sharing ? "Sharing…" : "Share profile"}</button>
          <Link href="/creator-studio/analytics" className="social-share-profile" aria-label="Open Creator Analytics">▥ Analytics</Link>
          <Link href="/wallet" className="social-share-profile" aria-label="Open My Wallet">₹ My Wallet</Link>
          <Link href="/profile/settings" className="social-profile-settings" aria-label="Profile settings">⚙</Link>
        </div>

        <nav className="profile-highlights" aria-label="Creator shortcuts">
          <Link href="/create" className="profile-highlight"><span className="highlight-ring"><b>＋</b></span><small>New</small></Link>
          <Link href="/shorts" className="profile-highlight"><span className="highlight-ring"><b>▶</b></span><small>Shorts</small></Link>
          <Link href="/explore" className="profile-highlight"><span className="highlight-ring"><b>⌕</b></span><small>Explore</small></Link>
          <Link href="/profile/followers" className="profile-highlight"><span className="highlight-ring"><b>♧</b></span><small>Community</small></Link>
        </nav>
      </section>

      {/* CONTENT */}
      <section className="th-profile-content">

        <div className="th-content-heading">

          <div>
            <h2>Creator posts</h2>
            <p>Videos and moments shared with your community</p>
          </div>

          <div className="th-content-actions">
            <Link href="/profile/content" className="th-manage-content-btn">Manage content</Link>
            <Link href="/create" className="th-create-btn">+ Create</Link>
          </div>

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
            <span aria-hidden="true">▦</span> Posts
          </button>

          <button
            className={activeTab === "videos" ? "active" : ""}
            onClick={() => setActiveTab("videos")}
          >
            <span aria-hidden="true">▶</span> Videos
          </button>

          <button
            className={
              activeTab === "shorts" ? "active" : ""
            }
            onClick={() => setActiveTab("shorts")}
          >
            <span aria-hidden="true">▣</span> Shorts
          </button>

          <button
            className={
              activeTab === "liked" ? "active" : ""
            }
            onClick={() => setActiveTab("liked")}
          >
            <span aria-hidden="true">♡</span> Liked
          </button>

        </div>

        {/* EMPTY STATE */}
        {visibleVideos.length === 0 && !(activeTab === "posts" && socialPosts.length > 0) ? (

          <div className="th-empty-content">

            <div className="th-empty-icon">
              ✦
            </div>

            <h3>
              {activeTab === "posts"
                ? "No Posts Yet"
                : activeTab === "videos"
                  ? "No Videos Yet"
                  : activeTab === "shorts"
                    ? "No Shorts Yet"
                    : "No Liked Content Yet"}
            </h3>

            <p>
              {activeTab === "liked"
                ? "Videos and Shorts you like will appear here."
                : activeTab === "posts"
                  ? "Share a photo or moment with your community."
                  : activeTab === "shorts"
                    ? "Your published Shorts will appear here."
                    : "Your published videos will appear here."}
            </p>

            {activeTab !== "liked" && (
              <Link href="/create">
                {activeTab === "posts" ? "Create Your First Post" : "Upload Your First Video"}
              </Link>
            )}

          </div>

        ) : (

          /* VIDEO GRID */
          <div className="th-profile-grid">

            {activeTab === "posts" && socialPosts.map((post) => (
              <article key={post.id} className={`th-video-card th-profile-social-card ${post.media_type === "video" ? "is-video" : "is-image"}`}>
                <div className="th-video-thumb">
                  {post.media_type === "video" ? <video src={post.media_url} muted playsInline preload="metadata" /> : <img src={post.media_url} alt={post.caption || "Post"} loading="lazy" />}
                  <span className="th-video-play">▦</span>
                </div>
                <div className="th-video-info"><h3>{post.caption || "Creator post"}</h3><span>{new Date(post.created_at).toLocaleDateString()}</span></div>
              </article>
            ))}

            {visibleVideos.map((video) => (

              <Link
                href={video.is_short ? `/shorts?id=${video.id}` : `/watch/${video.id}`}
                key={video.id}
                className={`th-video-card ${video.is_short ? "th-profile-short-card" : "th-profile-regular-card"}`}
              >

                <div className="th-video-thumb">

                  {video.thumbnail_url ? (
                    <img src={video.thumbnail_url} alt={video.title} loading="lazy" />
                  ) : (
                    <video src={video.video_url} muted playsInline preload="metadata" />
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
