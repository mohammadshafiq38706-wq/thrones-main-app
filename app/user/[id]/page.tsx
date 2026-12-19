"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  followers_count: number;
  following_count: number;
};

type Video = {
  id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  is_short: boolean;
  created_at: string;
};

export default function PublicCreatorProfile() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const creatorId = params.id;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [isFollowing, setIsFollowing] = useState(false);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);

  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (creatorId) {
      loadProfile();
    }
  }, [creatorId]);

  async function loadProfile() {
    setLoading(true);
    setError("");

    try {
      const {
        data: authData,
      } = await supabase.auth.getUser();

      const userId = authData.user?.id || null;
      setCurrentUserId(userId);

      // Load Creator Profile
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("*")
          .eq("id", creatorId)
          .single();

      if (profileError) throw profileError;

      setProfile(profileData);

      // Load Followers Count
      const { count: followersCount, error: followersError } =
        await supabase
          .from("creator_follows")
          .select("*", { count: "exact", head: true })
          .eq("creator_id", creatorId);

      if (followersError) throw followersError;

      setFollowers(followersCount || 0);

      // Load Following Count
      const { count: followingCount, error: followingError } =
        await supabase
          .from("creator_follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", creatorId);

      if (followingError) throw followingError;

      setFollowing(followingCount || 0);

      // Check Follow Status
      if (userId && userId !== creatorId) {
        const { data: followData, error: followError } =
          await supabase
            .from("creator_follows")
            .select("id")
            .eq("follower_id", userId)
            .eq("creator_id", creatorId)
            .maybeSingle();

        if (followError) throw followError;

        setIsFollowing(!!followData);
      }

      // Load Published Videos
      const { data: videoData, error: videoError } =
        await supabase
          .from("videos")
          .select(
            "id,title,description,video_url,thumbnail_url,views,is_short,created_at"
          )
          .eq("user_id", creatorId)
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(50);

      if (videoError) throw videoError;

      setVideos(videoData || []);

    } catch (err: any) {
      setError(err.message || "Unable to load creator profile.");
    } finally {
      setLoading(false);
    }
  }

  // Follow / Unfollow
  async function toggleFollow() {
    if (!currentUserId) {
      router.push("/login");
      return;
    }

    if (currentUserId === creatorId || followLoading) return;

    setFollowLoading(true);

    try {
      if (isFollowing) {
        const { error } = await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("creator_id", creatorId);

        if (error) throw error;

        setIsFollowing(false);
        setFollowers((count) => Math.max(0, count - 1));

      } else {
        const { error } = await supabase
          .from("creator_follows")
          .insert({
            follower_id: currentUserId,
            creator_id: creatorId,
          });

        if (error) throw error;

        setIsFollowing(true);
        setFollowers((count) => count + 1);
      }

    } catch (err: any) {
      alert(err.message || "Follow action failed.");
    } finally {
      setFollowLoading(false);
    }
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <p style={styles.centerText}>Loading Creator Profile...</p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main style={styles.page}>
        <Link href="/" style={styles.backLink}>← Home</Link>
        <h2>Creator not found</h2>
        <p>{error}</p>
      </main>
    );
  }

  const isOwnProfile = currentUserId === creatorId;

  return (
    <main style={styles.page}>

      {/* Header */}

      <header style={styles.header}>
        <Link href="/" style={styles.logo}>
          THRONES
        </Link>

        <Link href="/explore" style={styles.exploreLink}>
          Explore
        </Link>
      </header>

      {/* Profile */}

      <section style={styles.profileCard}>

        <div style={styles.profileTop}>

          <div style={styles.avatarWrapper}>
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Creator"
                style={styles.avatar}
              />
            ) : (
              <div style={styles.avatarPlaceholder}>
                {(profile.display_name || "T").charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div style={styles.profileInfo}>

            <h1 style={styles.name}>
              {profile.display_name || "THRONES User"}
            </h1>

            <p style={styles.username}>
              @{profile.username || "creator"}
            </p>

            <div style={styles.stats}>

              <div>
                <strong>{videos.length}</strong>
                <span>Posts</span>
              </div>

              <div>
                <strong>{followers}</strong>
                <span>Followers</span>
              </div>

              <div>
                <strong>{following}</strong>
                <span>Following</span>
              </div>

            </div>

          </div>

        </div>

        {/* Bio */}

        <p style={styles.bio}>
          {profile.bio || "Welcome to my THRONES Creator Profile."}
        </p>

        {/* Profile Actions */}

        <div style={styles.actions}>

          {isOwnProfile ? (
            <Link
              href="/profile"
              style={styles.editButton}
            >
              Edit Profile
            </Link>
          ) : (
            <button
              onClick={toggleFollow}
              disabled={followLoading}
              style={{
                ...styles.followButton,
                ...(isFollowing ? styles.followingButton : {}),
              }}
            >
              {followLoading
                ? "Please wait..."
                : isFollowing
                  ? "Following ✓"
                  : "＋ Follow"}
            </button>
          )}

          <button
            style={styles.shareButton}
            onClick={async () => {
              const url = window.location.href;

              try {
                if (navigator.share) {
                  await navigator.share({
                    title: profile.display_name || "THRONES Creator",
                    url,
                  });
                } else {
                  await navigator.clipboard.writeText(url);
                  alert("Profile link copied!");
                }
              } catch {
                // Share cancelled or unavailable.
              }
            }}
          >
            Share Profile
          </button>

        </div>

      </section>

      {/* Videos */}

      <section style={styles.contentSection}>

        <h2 style={styles.sectionTitle}>
          Creator Videos
        </h2>

        {videos.length === 0 ? (
          <div style={styles.emptyState}>
            <h3>No Published Videos Yet</h3>
            <p>This creator has not published any videos.</p>
          </div>
        ) : (

          <div style={styles.videoGrid}>

            {videos.map((video) => (
              <Link
                href={`/watch/${video.id}`}
                key={video.id}
                style={styles.videoCard}
              >

                <div style={styles.thumbnailWrapper}>

                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                      style={styles.thumbnail}
                    />
                  ) : (
                    <video
                      src={video.video_url}
                      preload="metadata"
                      style={styles.thumbnail}
                    />
                  )}

                  {video.is_short && (
                    <span style={styles.shortBadge}>
                      SHORT
                    </span>
                  )}

                </div>

                <div style={styles.videoInfo}>
                  <h3>{video.title}</h3>

                  <p>
                    {video.views || 0} views
                  </p>
                </div>

              </Link>
            ))}

          </div>

        )}

      </section>

      {/* Bottom Navigation */}

      <nav style={styles.bottomNav}>

        <Link href="/">Home</Link>
        <Link href="/explore">Explore</Link>
        <Link href="/create">＋ Create</Link>
        <Link href="/shorts">Shorts</Link>
        <Link href="/profile">Profile</Link>

      </nav>

    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {

  page: {
    minHeight: "100vh",
    background: "#0B0D12",
    color: "#FFFFFF",
    paddingBottom: "90px",
    fontFamily: "Arial, sans-serif",
  },

  centerText: {
    textAlign: "center",
    padding: "80px 20px",
  },

  header: {
    height: "65px",
    padding: "0 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid #191D27",
  },

  logo: {
    color: "#00E5A8",
    fontSize: "23px",
    fontWeight: 900,
    textDecoration: "none",
    letterSpacing: "2px",
  },

  exploreLink: {
    color: "#FFFFFF",
    textDecoration: "none",
  },

  backLink: {
    color: "#00E5A8",
    display: "inline-block",
    padding: "20px",
  },

  profileCard: {
    maxWidth: "850px",
    margin: "25px auto",
    padding: "25px",
    background: "#191D27",
    borderRadius: "20px",
    width: "calc(100% - 40px)",
    boxSizing: "border-box",
  },

  profileTop: {
    display: "flex",
    alignItems: "center",
    gap: "25px",
    flexWrap: "wrap",
  },

  avatarWrapper: {
    width: "115px",
    height: "115px",
    flexShrink: 0,
  },

  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    objectFit: "cover",
    border: "3px solid #00E5A8",
  },

  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    background: "#356BFF",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "42px",
    fontWeight: 800,
  },

  profileInfo: {
    flex: 1,
    minWidth: "200px",
  },

  name: {
    fontSize: "25px",
    margin: "0 0 5px",
  },

  username: {
    color: "#AAB1C0",
    margin: "0 0 18px",
  },

  stats: {
    display: "flex",
    gap: "28px",
    flexWrap: "wrap",
  },

  bio: {
    color: "#D5D9E2",
    lineHeight: 1.6,
    marginTop: "22px",
    whiteSpace: "pre-wrap",
  },

  stats: {
    display: "flex",
    gap: "28px",
    flexWrap: "wrap",
  },

  actions: {
    display: "flex",
    gap: "12px",
    marginTop: "20px",
    flexWrap: "wrap",
  },

  followButton: {
    background: "#00E5A8",
    color: "#0B0D12",
    border: "none",
    borderRadius: "10px",
    padding: "12px 25px",
    fontWeight: 800,
    cursor: "pointer",
  },

  followingButton: {
    background: "#303747",
    color: "#FFFFFF",
    border: "1px solid #00E5A8",
  },

  editButton: {
    background: "#00E5A8",
    color: "#0B0D12",
    borderRadius: "10px",
    padding: "12px 25px",
    textDecoration: "none",
    fontWeight: 800,
  },

  shareButton: {
    background: "#303747",
    color: "#FFFFFF",
    border: "1px solid #444C5D",
    borderRadius: "10px",
    padding: "12px 20px",
    cursor: "pointer",
  },

  contentSection: {
    maxWidth: "1100px",
    margin: "35px auto",
    padding: "0 20px",
  },

  sectionTitle: {
    fontSize: "23px",
    marginBottom: "20px",
  },

  emptyState: {
    textAlign: "center",
    padding: "45px 15px",
    background: "#191D27",
    borderRadius: "15px",
    color: "#AAB1C0",
  },

  videoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
    gap: "15px",
  },

  videoCard: {
    textDecoration: "none",
    color: "#FFFFFF",
    background: "#191D27",
    borderRadius: "12px",
    overflow: "hidden",
  },

  thumbnailWrapper: {
    position: "relative",
    width: "100%",
    aspectRatio: "16 / 10",
    background: "#000000",
  },

  thumbnail: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  shortBadge: {
    position: "absolute",
    right: "8px",
    top: "8px",
    background: "#00E5A8",
    color: "#0B0D12",
    padding: "4px 7px",
    fontSize: "10px",
    fontWeight: 900,
    borderRadius: "5px",
  },

  videoInfo: {
    padding: "10px",
  },

  bottomNav: {
    position: "fixed",
    bottom: 0,
    left: 0,
    width: "100%",
    minHeight: "62px",
    background: "#191D27",
    borderTop: "1px solid #303747",
    display: "flex",
    justifyContent: "space-around",
    alignItems: "center",
    zIndex: 100,
    padding: "8px 3px",
    boxSizing: "border-box",
  },
};