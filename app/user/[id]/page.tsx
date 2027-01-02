"use client";


import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";
import "./public-profile.css";


import BottomNavigation from "../../components/BottomNavigation";
import CreatorVerifiedBadge from "../../components/CreatorVerifiedBadge";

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
  creator_categories: string[] | null;
  location: string | null;
  country: string | null;
  state_province: string | null;
  district: string | null;
  city: string | null;
  area_locality: string | null;
  postal_code: string | null;
};

type Video = {
  id: string;
  title: string | null;
  description: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  views: number | null;
  is_short: boolean | null;
  created_at: string;
};

type SocialPost = { id: string; caption: string; media_url: string; media_type: string; created_at: string; };

type FollowRequest = {
  id: string;
  follower_id: string;
  profile?: Profile;
};

type FollowStatus = "none" | "pending" | "accepted";

type TabType = "posts" | "shorts";

export default function PublicCreatorProfile() {
  const params = useParams();
  const router = useRouter();

  const creatorId = params.id as string;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [followRequests, setFollowRequests] = useState<FollowRequest[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [followStatus, setFollowStatus] =
    useState<FollowStatus>("none");

  const [isPrivate, setIsPrivate] = useState(false);
  const [allowFollowers, setAllowFollowers] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);

  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  const [activeTab, setActiveTab] = useState<TabType>("posts");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");

  const isOwnProfile = currentUserId === creatorId;

  const canViewContent =
    !isPrivate ||
    isOwnProfile ||
    followStatus === "accepted";

  // ----------------------------------
  // LOAD PUBLIC CREATOR PROFILE
  // ----------------------------------

  useEffect(() => {
    if (creatorId) {
      loadProfile();
    }
  }, [creatorId]);

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");

      // Current logged-in user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const viewerId = user?.id || null;

      setCurrentUserId(viewerId);
      if (viewerId === creatorId) { router.replace("/profile"); return; }

      // Creator profile
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select(
            "id, username, display_name, bio, avatar_url, creator_categories, location, country, state_province, district, city, area_locality, postal_code"
          )
          .eq("id", creatorId)
          .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (!profileData) {
        setProfile(null);
        setError("Creator profile not found.");
        return;
      }

      setProfile(profileData);

      // ----------------------------------
      // PRIVACY SETTINGS
      // ----------------------------------

      const [{ data: privacyData, error: privacyError }, { data: canFollow, error: canFollowError }] = await Promise.all([
        supabase.rpc("get_profile_privacy", { target_user_id: creatorId }),
        supabase.rpc("can_receive_follows", { target_user_id: creatorId }),
      ]);
      if (privacyError) throw privacyError;
      if (canFollowError) throw canFollowError;
      const privateAccount = privacyData === true;
      setIsPrivate(privateAccount);
      setAllowFollowers(canFollow !== false);

      // ----------------------------------
      // BLOCK STATUS
      // Check both directions
      // ----------------------------------

      let blocked = false;
      if (viewerId && viewerId !== creatorId) {
        const { data: blockStatus, error: blockError } = await supabase.rpc("get_profile_block_status", { target_user_id: creatorId });
        if (blockError) throw blockError;
        blocked = blockStatus === true;
      }
      setIsBlocked(blocked);

      // ----------------------------------
      // FOLLOW STATUS
      // ----------------------------------

      let currentFollowStatus: FollowStatus = "none";

      if (viewerId && viewerId !== creatorId) {
        const { data: followData } = await supabase
          .from("creator_follows")
          .select("id, status")
          .eq("follower_id", viewerId)
          .eq("creator_id", creatorId)
          .maybeSingle();

        if (followData?.status === "accepted") {
          currentFollowStatus = "accepted";
        } else if (followData?.status === "pending") {
          currentFollowStatus = "pending";
        }
      }

      setFollowStatus(currentFollowStatus);

      // ----------------------------------
      // FOLLOWERS COUNT
      // ----------------------------------

      const { count: followers } = await supabase
        .from("creator_follows")
        .select("*", { count: "exact", head: true })
        .eq("creator_id", creatorId)
        .eq("status", "accepted");

      setFollowersCount(followers || 0);

      // ----------------------------------
      // FOLLOWING COUNT
      // ----------------------------------

      const { count: following } = await supabase
        .from("creator_follows")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", creatorId)
        .eq("status", "accepted");

      setFollowingCount(following || 0);

      // ----------------------------------
      // CREATOR VIDEOS
      // ----------------------------------

      if (
        !blocked &&
        (
          !privateAccount ||
          viewerId === creatorId ||
          currentFollowStatus === "accepted"
        )
      ) {
        const { data: videoData, error: videoError } =
          await supabase
            .from("videos")
            .select(
              "id, title, description, video_url, thumbnail_url, views, is_short, created_at"
            )
            .eq("user_id", creatorId)
            .eq("status", "published")
            .order("created_at", { ascending: false });

        if (videoError) {
          console.error("Video loading error:", videoError);
        }

        setVideos(videoData || []);
        const { data: postData, error: postError } = await supabase
          .from("social_posts")
          .select("id,caption,media_url,media_type,created_at")
          .eq("user_id", creatorId)
          .order("created_at", { ascending: false });
        if (postError) console.error("Social posts loading error:", postError);
        setSocialPosts(postData || []);
      } else {
        setVideos([]);
        setSocialPosts([]);
      }

      // ----------------------------------
      // FOLLOW REQUESTS FOR OWN PROFILE
      // ----------------------------------

      if (viewerId === creatorId) {
        await loadFollowRequests(creatorId);
      } else {
        setFollowRequests([]);
      }
    } catch (err) {
      console.error("Profile loading error:", err);
      setError("Unable to load creator profile.");
    } finally {
      setLoading(false);
    }
  }

    // ----------------------------------
  // LOAD FOLLOW REQUESTS
  // ----------------------------------

  async function loadFollowRequests(userId: string) {
    try {
      const { data, error } = await supabase
        .from("creator_follows")
        .select("id, follower_id")
        .eq("creator_id", userId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const requests = data || [];

      if (requests.length === 0) {
        setFollowRequests([]);
        return;
      }

      const followerIds = requests.map(
        (request) => request.follower_id
      );

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, creator_categories, location, country, state_province, district, city, area_locality, postal_code")
        .in("id", followerIds);

      const mergedRequests = requests.map((request) => ({
        ...request,
        profile: profiles?.find(
          (profile) => profile.id === request.follower_id
        ),
      }));

      setFollowRequests(mergedRequests);
    } catch (err) {
      console.error("Follow requests error:", err);
    }
  }

  // ----------------------------------
  // FOLLOW / UNFOLLOW
  // ----------------------------------

  async function toggleFollow() {
    if (actionLoading || !profile) return;

    if (!currentUserId) {
      router.push("/login");
      return;
    }

    if (currentUserId === creatorId || isBlocked || !allowFollowers) return;

    try {
      setActionLoading(true);

      // Already following: unfollow
      if (followStatus === "accepted") {
        const { error } = await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("creator_id", creatorId);

        if (error) throw error;

        setFollowStatus("none");
      }

      // Request already sent: cancel request
      else if (followStatus === "pending") {
        const { error } = await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("creator_id", creatorId);

        if (error) throw error;

        setFollowStatus("none");
      }

      // New follow
      else {
        const { error } = await supabase
          .from("creator_follows")
          .insert({
            follower_id: currentUserId,
            creator_id: creatorId,
            status: isPrivate ? "pending" : "accepted",
          });

        if (error) throw error;

        // Read actual status from database
        const { data: followData, error: followError } =
          await supabase
            .from("creator_follows")
            .select("status")
            .eq("follower_id", currentUserId)
            .eq("creator_id", creatorId)
            .maybeSingle();

        if (followError) throw followError;

        if (followData?.status === "accepted") {
          setFollowStatus("accepted");
        } else if (followData?.status === "pending") {
          setFollowStatus("pending");
        } else {
          setFollowStatus("none");
        }
      }

      // Refresh counts and content
      await loadProfile();
    } catch (err) {
      console.error("Follow action error:", err);
      alert("Follow action failed. Please try again.");
    } finally {
      setActionLoading(false);
    }
  }

  // ----------------------------------
  // ACCEPT FOLLOW REQUEST
  // ----------------------------------

  async function acceptRequest(requestId: string) {
    try {
      const { error } = await supabase
        .from("creator_follows")
        .update({ status: "accepted" })
        .eq("id", requestId)
        .eq("creator_id", currentUserId);

      if (error) throw error;

      await loadFollowRequests(creatorId);
      await loadProfile();
    } catch (err) {
      console.error("Accept request error:", err);
      alert("Unable to accept follow request.");
    }
  }

  // ----------------------------------
  // REJECT FOLLOW REQUEST
  // ----------------------------------

  async function rejectRequest(requestId: string) {
    try {
      const { error } = await supabase
        .from("creator_follows")
        .delete()
        .eq("id", requestId)
        .eq("creator_id", currentUserId);

      if (error) throw error;

      await loadFollowRequests(creatorId);
    } catch (err) {
      console.error("Reject request error:", err);
      alert("Unable to reject follow request.");
    }
  }

  // ----------------------------------
  // BLOCK / UNBLOCK CREATOR
  // ----------------------------------

  async function toggleBlock() {
    if (!currentUserId || currentUserId === creatorId) return;

    if (
      !window.confirm(
        isBlocked
          ? "Do you want to unblock this creator?"
          : "Do you want to block this creator?"
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);

      const { data: existingBlock, error: checkError } =
        await supabase
          .from("user_blocks")
          .select("id")
          .eq("blocker_id", currentUserId)
          .eq("blocked_user_id", creatorId)
          .maybeSingle();

      if (checkError) throw checkError;

      if (existingBlock) {
        const { error } = await supabase
          .from("user_blocks")
          .delete()
          .eq("blocker_id", currentUserId)
          .eq("blocked_user_id", creatorId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_blocks")
          .insert({
            blocker_id: currentUserId,
            blocked_user_id: creatorId,
          });

        if (error) throw error;

        // Remove existing follow relationship if present
        await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("creator_id", creatorId);
      }

      await loadProfile();
    } catch (err) {
      console.error("Block action error:", err);
      alert("Block action failed. Please try again.");
    } finally {
      setActionLoading(false);
    }
  }

  // ----------------------------------
  // SHARE PROFILE
  // ----------------------------------

  async function shareProfile() {
    const profileUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: profile?.display_name || profile?.username || "THRONES Creator",
          text: "Check out this creator on THRONES!",
          url: profileUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(profileUrl);
        alert("Profile link copied!");
      } else {
        window.prompt("Copy this profile link:", profileUrl);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Share error:", err);
      }
    }
  }

  // ----------------------------------
  // DISPLAY HELPERS
  // ----------------------------------

  const displayName =
    profile?.display_name ||
    profile?.username ||
    "THRONES Creator";

  const filteredVideos = videos.filter((video) =>
    activeTab === "shorts"
      ? video.is_short === true
      : video.is_short !== true
  );

  function formatViews(views: number | null) {
    const count = views || 0;

    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }

    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }

    return count.toString();
  }
  // ----------------------------------
  // LOADING SCREEN
  // ----------------------------------

  if (loading) {
    return (
      <div style={styles.loadingPage}>
        <div style={styles.loader} />
        <p>Loading Creator Profile...</p>
      </div>
    );
  }

  // ----------------------------------
  // ERROR / PROFILE NOT FOUND
  // ----------------------------------

  if (!profile) {
    return (
      <div style={styles.loadingPage}>
        <h2>Creator Not Found</h2>
        <p>{error || "This profile is unavailable."}</p>
        <Link href="/" style={styles.backButton}>
          Go Home
        </Link>
      </div>
    );
  }

  // Fail closed: if privacy, follow-permission, or block checks fail,
  // never render profile actions or creator content using default state.
  if (error) {
    return (
      <div style={styles.loadingPage}>
        <h2>Profile Temporarily Unavailable</h2>
        <p>We could not verify this creator's privacy and access settings. Please try again.</p>
        <button onClick={() => loadProfile()} style={styles.backButton}>
          Try Again
        </button>
        <Link href="/" style={styles.backButton}>
          Go Home
        </Link>
      </div>
    );
  }

  // ----------------------------------
  // MAIN PROFILE UI
  // ----------------------------------

  return (
    <main className="th-public-profile" style={styles.page}>
      <PageBuilderScreenContent screen="user" />
      <div style={styles.backgroundGlow} />

      {/* TOP NAVIGATION */}

      <header className="th-public-topbar" style={styles.topBar}>
        <button
          onClick={() => router.back()}
          style={styles.backIcon}
          aria-label="Go back"
        >
          ←
        </button>

        <div style={styles.brand}>THRONES</div>

        <button
          onClick={shareProfile}
          style={styles.topShare}
          aria-label="Share profile"
        >
          ↗
        </button>
      </header>

      {/* PROFILE CONTAINER */}

      <section className="th-public-profile-container" style={styles.profileContainer}>
        {/* PROFILE HEADER */}

        <div className="th-public-profile-header" style={styles.profileHeader}>
          <div className="th-public-avatar" style={styles.avatarWrapper}>
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                style={styles.avatar}
              />
            ) : (
              <div style={styles.avatarPlaceholder}>
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <div style={styles.onlineRing} />
          </div>

          <div className="th-public-identity" style={styles.profileIdentity}>
            <h1 style={styles.displayName}>{displayName} <CreatorVerifiedBadge userId={profile.id} /></h1>

            <p style={styles.username}>
              @{profile.username || "creator"}
            </p>

            {isPrivate && (
              <span style={styles.privateBadge}>
                🔒 Private Account
              </span>
            )}

            {isBlocked && (
              <span style={styles.blockedBadge}>
                Blocked / Restricted
              </span>
            )}
          </div>
        </div>

        {/* PROFILE STATS */}

        <div className="th-public-stats" style={styles.statsContainer}>
          <div style={styles.statItem}>
            <strong>{(socialPosts.length + videos.filter((video) => !video.is_short).length).toLocaleString()}</strong>
            <span>Posts</span>
          </div>

          <Link href={`/profile/followers?user=${creatorId}`} className="th-public-stat" style={styles.statLink}>
            <strong>{followersCount.toLocaleString()}</strong>
            <span>Followers</span>
          </Link>

          <Link href={`/profile/following?user=${creatorId}`} style={styles.statLink}>
            <strong>{followingCount.toLocaleString()}</strong>
            <span>Following</span>
          </Link>
        </div>

        {/* BIO */}

        {profile.bio && (
          <div style={styles.bio}>
            {profile.bio}
          </div>
        )}

        {([profile.city, profile.state_province, profile.country].filter(Boolean).join(", ") || profile.location) ? <div className="public-creator-location">⌖ {[profile.city, profile.state_province, profile.country].filter(Boolean).join(", ") || profile.location}</div> : null}

        {profile.creator_categories?.length ? (
          <div className="public-creator-categories" aria-label="Creator categories">
            {profile.creator_categories.map((category) => <span key={category}>{category}</span>)}
          </div>
        ) : null}

        {/* ACTION BUTTONS */}

        {!isOwnProfile && currentUserId && !isBlocked && (
          <div className="th-public-actions" style={styles.actionButtons}>
            <button
              onClick={toggleFollow}
              disabled={actionLoading || !allowFollowers}
              style={{
                ...styles.followButton,
                ...(followStatus === "accepted"
                  ? styles.followingButton
                  : {}),
                ...(followStatus === "pending"
                  ? styles.requestedButton
                  : {}),
              }}
            >
              {actionLoading
                ? "Please wait..."
                : !allowFollowers
                ? "Follows disabled"
                : followStatus === "accepted"
                ? "✓ Following"
                : followStatus === "pending"
                ? "Requested"
                : "＋ Follow"}
            </button>

            <button
              onClick={shareProfile}
              style={styles.secondaryButton}
            >
              ↗ Share
            </button>

            <button
              onClick={toggleBlock}
              disabled={actionLoading}
              style={styles.blockButton}
            >
              Block
            </button>
          </div>
        )}

        {!isOwnProfile && !currentUserId && (
          <div style={styles.actionButtons}>
            <button
              onClick={() => router.push("/login")}
              style={styles.followButton}
            >
              ＋ Follow
            </button>

            <button
              onClick={shareProfile}
              style={styles.secondaryButton}
            >
              ↗ Share
            </button>
          </div>
        )}

        {isBlocked && !isOwnProfile && (
          <div style={styles.blockNotice}>
            This profile is unavailable because a block exists
            between these accounts.
          </div>
        )}

        {/* OWN PROFILE FOLLOW REQUESTS */}

        {isOwnProfile && followRequests.length > 0 && (
          <div style={styles.requestsSection}>
            <h3 style={styles.sectionHeading}>
              Follow Requests
              <span style={styles.requestCount}>
                {followRequests.length}
              </span>
            </h3>

            {followRequests.map((request) => (
              <div
                key={request.id}
                style={styles.requestCard}
              >
                <div style={styles.requestUser}>
                  {request.profile?.avatar_url ? (
                    <img
                      src={request.profile.avatar_url}
                      alt=""
                      style={styles.requestAvatar}
                    />
                  ) : (
                    <div style={styles.requestAvatarPlaceholder}>
                      {(request.profile?.display_name || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}

                  <div>
                    <strong style={styles.requestName}>
                      {request.profile?.display_name ||
                        request.profile?.username ||
                        "User"}
                    </strong>

                    <p style={styles.requestUsername}>
                      @{request.profile?.username || "user"}
                    </p>
                  </div>
                </div>

                <div style={styles.requestActions}>
                  <button
                    onClick={() => acceptRequest(request.id)}
                    style={styles.acceptButton}
                  >
                    Accept
                  </button>

                  <button
                    onClick={() => rejectRequest(request.id)}
                    style={styles.rejectButton}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PRIVATE PROFILE NOTICE */}

        {!canViewContent && !isBlocked && (
          <div style={styles.privateNotice}>
            <div style={styles.lockIcon}>🔒</div>

            <h2>This Account is Private</h2>

            <p>
              Follow this creator to see their posts and Shorts.
            </p>
          </div>
        )}

        {/* POSTS AND SHORTS */}

        {canViewContent && !isBlocked && (
          <>
            <div className="th-public-tabs" style={styles.tabs}>
              <button
                onClick={() => setActiveTab("posts")}
                style={{
                  ...styles.tabButton,
                  ...(activeTab === "posts"
                    ? styles.activeTab
                    : {}),
                }}
              >
                ▦ Posts
              </button>

              <button
                onClick={() => setActiveTab("shorts")}
                style={{
                  ...styles.tabButton,
                  ...(activeTab === "shorts"
                    ? styles.activeTab
                    : {}),
                }}
              >
                ▶ Shorts
              </button>
            </div>

            {(activeTab === "posts" ? socialPosts.length + filteredVideos.length : filteredVideos.length) === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>
                  {activeTab === "shorts" ? "▶" : "▦"}
                </div>

                <h3>No {activeTab} yet</h3>

                <p>
                  This creator has not published any{" "}
                  {activeTab} yet.
                </p>
              </div>
            ) : (
              <div className="th-public-grid" style={styles.videoGrid}>
                {activeTab === "posts" && socialPosts.map((post) => (
                  <article key={post.id} className="th-public-post-card" style={styles.videoCard}>
                    <div style={styles.thumbnailWrapper}>
                      {post.media_type === "video" ? <video src={post.media_url} muted playsInline preload="metadata" style={styles.thumbnail} /> : <img src={post.media_url} alt={post.caption || "Post"} style={styles.thumbnail} />}
                    </div>
                    <div style={styles.videoInfo}><h3 style={styles.videoTitle}>{post.caption || "Creator post"}</h3><p style={styles.videoDate}>{new Date(post.created_at).toLocaleDateString()}</p></div>
                  </article>
                ))}
                {filteredVideos.map((video) => (
                  <Link
                    key={video.id}
                    href={video.is_short ? `/shorts?id=${video.id}` : `/watch/${video.id}`}
                    style={styles.videoCard}
                  >
                    <div style={styles.thumbnailWrapper}>
                      {video.thumbnail_url ? (
                        <img
                          src={video.thumbnail_url}
                          alt={video.title || "Video"}
                          style={styles.thumbnail}
                        />
                      ) : (
                        <div style={styles.thumbnailPlaceholder}>
                          ▶
                        </div>
                      )}

                      {video.is_short && (
                        <span style={styles.shortBadge}>
                          SHORT
                        </span>
                      )}

                      <span style={styles.viewsBadge}>
                        {formatViews(video.views)} views
                      </span>
                    </div>

                    <div style={styles.videoInfo}>
                      <h3 style={styles.videoTitle}>
                        {video.title || "Untitled Video"}
                      </h3>

                      <p style={styles.videoDate}>
                        {new Date(
                          video.created_at
                        ).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </section>

<BottomNavigation />
    </main>
  );
}

// ======================================
// MIDNIGHT ROYAL PREMIUM DESIGN
// ======================================

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#090D18",
    color: "#F4F7FF",
    paddingBottom: "100px",
    fontFamily: "Arial, sans-serif",
    position: "relative",
    overflow: "hidden",
  },

  backgroundGlow: {
    position: "absolute",
    top: "-180px",
    left: "50%",
    transform: "translateX(-50%)",
    width: "500px",
    height: "400px",
    background:
      "radial-gradient(circle, rgba(139,124,255,0.16), transparent 70%)",
    pointerEvents: "none",
  },

  loadingPage: {
    minHeight: "100vh",
    background: "#090D18",
    color: "#F4F7FF",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "15px",
    padding: "20px",
    textAlign: "center",
  },

  loader: {
    width: "38px",
    height: "38px",
    border: "3px solid #252D43",
    borderTop: "3px solid #8B7CFF",
    borderRadius: "50%",
    animation: "thronesSpin 0.8s linear infinite",
  },

  topBar: {
    height: "65px",
    padding: "0 20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid rgba(255,255,255,0.07)",
    position: "relative",
    zIndex: 2,
    background: "rgba(9,13,24,0.85)",
  },

  brand: {
    fontSize: "20px",
    fontWeight: 900,
    letterSpacing: "3px",
    color: "#F4F7FF",
  },

  backIcon: {
    width: "40px",
    height: "40px",
    borderRadius: "12px",
    border: "1px solid #252D43",
    background: "#151F31",
    color: "#F4F7FF",
    fontSize: "23px",
    cursor: "pointer",
  },

  topShare: {
    width: "40px",
    height: "40px",
    borderRadius: "12px",
    border: "1px solid #252D43",
    background: "#151F31",
    color: "#E7C77A",
    fontSize: "21px",
    cursor: "pointer",
  },

  profileContainer: {
    width: "100%",
    maxWidth: "1050px",
    margin: "0 auto",
    padding: "35px 24px",
    position: "relative",
    zIndex: 1,
    boxSizing: "border-box",
  },

  profileHeader: {
    display: "flex",
    alignItems: "center",
    gap: "25px",
    flexWrap: "wrap",
  },

  avatarWrapper: {
    width: "115px",
    height: "115px",
    flexShrink: 0,
    position: "relative",
    padding: "4px",
    borderRadius: "50%",
    background:
      "linear-gradient(135deg, #8B7CFF, #E7C77A)",
  },

  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    objectFit: "cover",
    border: "4px solid #090D18",
  },
avatarPlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    background: "#151F31",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "42px",
    fontWeight: 800,
    color: "#8B7CFF",
    border: "4px solid #090D18",
  },

  onlineRing: {
    position: "absolute",
    width: "17px",
    height: "17px",
    borderRadius: "50%",
    background: "#E7C77A",
    border: "3px solid #090D18",
    right: "8px",
    bottom: "8px",
  },

  profileIdentity: {
    flex: 1,
    minWidth: "200px",
  },

  displayName: {
    fontSize: "27px",
    fontWeight: 800,
    margin: "0 0 7px",
    overflowWrap: "anywhere",
  },

  username: {
    color: "#98A5BC",
    margin: "0 0 10px",
    fontSize: "14px",
  },

  privateBadge: {
    display: "inline-block",
    background: "rgba(139,124,255,0.14)",
    border: "1px solid rgba(139,124,255,0.4)",
    color: "#B7ACFF",
    padding: "6px 11px",
    borderRadius: "20px",
    fontSize: "12px",
  },

  blockedBadge: {
    display: "inline-block",
    background: "rgba(255,80,100,0.12)",
    color: "#FF8796",
    padding: "7px 12px",
    borderRadius: "20px",
    fontSize: "12px",
  },

  statsContainer: {
    display: "flex",
    gap: "45px",
    margin: "30px 0 20px",
    flexWrap: "wrap",
  },

  statLink: { display: "flex", flexDirection: "column", gap: "5px", minWidth: "65px", color: "#F4F7FF", textDecoration: "none", cursor: "pointer" },
  statItem: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    minWidth: "65px",
  },

  statItemStrong: {
    fontSize: "21px",
    fontWeight: 800,
  },

  bio: {
    color: "#C4CCDA",
    fontSize: "14px",
    lineHeight: 1.7,
    maxWidth: "650px",
    whiteSpace: "pre-wrap",
    marginBottom: "22px",
  },

  actionButtons: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    margin: "20px 0 30px",
  },

  followButton: {
    minWidth: "145px",
    padding: "12px 22px",
    borderRadius: "12px",
    border: "none",
    background: "linear-gradient(135deg, #8B7CFF, #6655E8)",
    color: "#FFFFFF",
    fontWeight: 800,
    fontSize: "14px",
    cursor: "pointer",
    boxShadow: "0 5px 20px rgba(139,124,255,0.22)",
  },

  followingButton: {
    background: "#151F31",
    border: "1px solid #E7C77A",
    color: "#E7C77A",
  },

  requestedButton: {
    background: "#252D43",
    border: "1px solid #8B7CFF",
    color: "#C2B9FF",
  },

  secondaryButton: {
    padding: "12px 20px",
    borderRadius: "12px",
    border: "1px solid #303B54",
    background: "#151F31",
    color: "#F4F7FF",
    fontWeight: 700,
    fontSize: "14px",
    cursor: "pointer",
  },

  blockButton: {
    padding: "12px 18px",
    borderRadius: "12px",
    border: "1px solid rgba(255,100,120,0.35)",
    background: "rgba(255,100,120,0.08)",
    color: "#FF8796",
    fontWeight: 700,
    fontSize: "14px",
    cursor: "pointer",
  },

  blockNotice: {
    padding: "20px",
    margin: "25px 0",
    background: "#151F31",
    border: "1px solid rgba(255,100,120,0.3)",
    color: "#FF8796",
    borderRadius: "14px",
    textAlign: "center",
  },

  requestsSection: {
    margin: "35px 0",
    padding: "20px",
    borderRadius: "18px",
    background: "#111827",
    border: "1px solid #252D43",
  },

  sectionHeading: {
    fontSize: "18px",
    margin: "0 0 18px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  requestCount: {
    background: "#8B7CFF",
    color: "#FFFFFF",
    borderRadius: "20px",
    padding: "3px 9px",
    fontSize: "12px",
  },

  requestCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    padding: "14px 0",
    borderTop: "1px solid #252D43",
    flexWrap: "wrap",
  },

  requestUser: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  requestAvatar: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    objectFit: "cover",
  },

  requestAvatarPlaceholder: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    background: "#252D43",
    color: "#8B7CFF",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
  },

  requestName: {
    fontSize: "14px",
  },

  requestUsername: {
    margin: "4px 0 0",
    color: "#98A5BC",
    fontSize: "12px",
  },

  requestActions: {
    display: "flex",
    gap: "8px",
  },

  acceptButton: {
    background: "#E7C77A",
    color: "#090D18",
    border: "none",
    padding: "9px 13px",
    borderRadius: "9px",
    fontWeight: 800,
    cursor: "pointer",
  },

  rejectButton: {
    background: "#252D43",
    color: "#FF8796",
    border: "1px solid #414B61",
    padding: "9px 13px",
    borderRadius: "9px",
    fontWeight: 700,
    cursor: "pointer",
  },

  privateNotice: {
    margin: "40px auto",
    maxWidth: "500px",
    padding: "45px 20px",
    textAlign: "center",
    borderRadius: "20px",
    background: "#111827",
    border: "1px solid #252D43",
  },

  lockIcon: {
    fontSize: "38px",
    marginBottom: "15px",
  },

  tabs: {
    display: "flex",
    gap: "12px",
    borderBottom: "1px solid #252D43",
    marginTop: "35px",
  },

  tabButton: {
    padding: "15px 22px",
    background: "transparent",
    border: "none",
    borderBottom: "3px solid transparent",
    color: "#98A5BC",
    fontSize: "14px",
    fontWeight: 700,
    cursor: "pointer",
  },
activeTab: {
    color: "#E7C77A",
    borderBottom: "3px solid #E7C77A",
  },

  videoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
    gap: "20px",
    marginTop: "25px",
  },

  videoCard: {
    textDecoration: "none",
    color: "#F4F7FF",
    minWidth: 0,
  },

  thumbnailWrapper: {
    position: "relative",
    width: "100%",
    aspectRatio: "16 / 9",
    overflow: "hidden",
    borderRadius: "13px",
    background: "#151F31",
  },

  thumbnail: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  thumbnailPlaceholder: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#8B7CFF",
    fontSize: "35px",
  },

  shortBadge: {
    position: "absolute",
    top: "9px",
    left: "9px",
    background: "#8B7CFF",
    color: "#FFFFFF",
    fontSize: "10px",
    fontWeight: 800,
    padding: "5px 8px",
    borderRadius: "5px",
  },

  viewsBadge: {
    position: "absolute",
    bottom: "8px",
    right: "8px",
    background: "rgba(0,0,0,0.75)",
    color: "#FFFFFF",
    fontSize: "10px",
    padding: "5px 7px",
    borderRadius: "5px",
  },

  videoInfo: {
    padding: "10px 2px",
  },

  videoTitle: {
    fontSize: "14px",
    lineHeight: 1.4,
    margin: "0 0 7px",
    fontWeight: 700,
  },

  videoDate: {
    color: "#98A5BC",
    fontSize: "11px",
    margin: 0,
  },

  emptyState: {
    textAlign: "center",
    padding: "65px 15px",
    color: "#98A5BC",
  },

  emptyIcon: {
    fontSize: "38px",
    color: "#8B7CFF",
    marginBottom: "12px",
  },

  bottomNav: {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    height: "68px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-around",
    background: "rgba(9,13,24,0.97)",
    borderTop: "1px solid #252D43",
    zIndex: 10,
    backdropFilter: "blur(15px)",
  },

  navItem: {
    color: "#98A5BC",
    textDecoration: "none",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    fontSize: "11px",
  },

  backButton: {
    color: "#E7C77A",
    textDecoration: "none",
    padding: "12px 20px",
    background: "#151F31",
    borderRadius: "10px",
  },
};