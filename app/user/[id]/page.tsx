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
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  is_short: boolean;
  created_at: string;
};

type FollowRequest = {
  id: string;
  follower_id: string;
  profile?: Profile;
};

type FollowStatus = "none" | "pending" | "accepted";

type Tab = "posts" | "shorts";

export default function PublicCreatorProfile() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const creatorId = params.id;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [requests, setRequests] = useState<FollowRequest[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [followStatus, setFollowStatus] =
    useState<FollowStatus>("none");

  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);

  const [isPrivate, setIsPrivate] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);

  const [isBlocked, setIsBlocked] = useState(false);
  const [tab, setTab] = useState<Tab>("posts");

  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [message, setMessage] = useState("");

  const isOwnProfile = currentUserId === creatorId;

  useEffect(() => {
    if (creatorId) loadProfile();
  }, [creatorId]);

  async function loadProfile() {
    setLoading(true);
    setMessage("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const userId = user?.id || null;

      setCurrentUserId(userId);

      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("*")
          .eq("id", creatorId)
          .maybeSingle();

      if (profileError) throw profileError;

      if (!profileData) {
        setProfile(null);
        return;
      }

      setProfile(profileData);

      const ownProfile = userId === creatorId;

      // Check follow status
      let currentFollowStatus: FollowStatus = "none";

      if (userId && !ownProfile) {
        const { data: followData, error: followError } =
          await supabase
            .from("creator_follows")
            .select("id,status")
            .eq("follower_id", userId)
            .eq("creator_id", creatorId)
            .maybeSingle();

        if (followError) throw followError;

        if (followData?.status === "accepted") {
          currentFollowStatus = "accepted";
        } else if (followData?.status === "pending") {
          currentFollowStatus = "pending";
        }

        setFollowStatus(currentFollowStatus);
      }

      // Private account status
      const { data: privacyData } = await supabase
        .from("user_privacy_settings")
        .select("is_private")
        .eq("user_id", creatorId)
        .maybeSingle();

      const privateAccount = privacyData?.is_private === true;

      setIsPrivate(privateAccount);

      const access =
        ownProfile ||
        !privateAccount ||
        currentFollowStatus === "accepted";

      setHasAccess(access);

      // Block status
      if (userId && !ownProfile) {
        const { data: blockData, error: blockError } =
          await supabase
            .from("user_blocks")
            .select("id")
            .eq("blocker_id", userId)
            .eq("blocked_user_id", creatorId)
            .maybeSingle();

        if (blockError) throw blockError;

        setIsBlocked(!!blockData);
      }

      // Followers count: accepted only
      const { count: followerCount, error: followerError } =
        await supabase
          .from("creator_follows")
          .select("*", { count: "exact", head: true })
          .eq("creator_id", creatorId)
          .eq("status", "accepted");

      if (followerError) throw followerError;

      setFollowers(followerCount || 0);

      // Following count: accepted only
      const { count: followingCount, error: followingError } =
        await supabase
          .from("creator_follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", creatorId)
          .eq("status", "accepted");

      if (followingError) throw followingError;

      setFollowing(followingCount || 0);

      // Load videos only when access is allowed
      if (access && !isBlocked) {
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
      } else {
        setVideos([]);
      }

      // Load follow requests for own profile
      if (ownProfile) {
        await loadFollowRequests(userId);
      }
    } catch (error: any) {
      console.error("Creator profile error:", error);
      setMessage(error.message || "Unable to load profile.");
    } finally {
      setLoading(false);
    }
  }

  // Follow requests
  async function loadFollowRequests(userId: string | null) {
    if (!userId) return;

    const { data, error } = await supabase
      .from("creator_follows")
      .select("id,follower_id")
      .eq("creator_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Follow requests error:", error);
      return;
    }

    const requestRows = data || [];

    if (requestRows.length === 0) {
      setRequests([]);
      return;
    }

    const followerIds = requestRows.map(
      (request) => request.follower_id
    );

    const { data: profilesData } = await supabase
      .from("profiles")
      .select("*")
      .in("id", followerIds);

    const merged = requestRows.map((request) => ({
      ...request,
      profile: profilesData?.find(
        (profile) => profile.id === request.follower_id
      ),
    }));

    setRequests(merged);
  }

  // Follow / Unfollow / Request
  async function toggleFollow() {
    if (!currentUserId) {
      router.push("/login");
      return;
    }

    if (currentUserId === creatorId || followLoading) return;

    setFollowLoading(true);

    try {
      if (followStatus === "accepted") {
        const { error } = await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("creator_id", creatorId);

        if (error) throw error;

        setFollowStatus("none");
        setFollowers((count) => Math.max(0, count - 1));
        setHasAccess(!isPrivate);
      } else if (followStatus === "pending") {
        const { error } = await supabase
          .from("creator_follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("creator_id", creatorId);

        if (error) throw error;

        setFollowStatus("none");
      } else {
        const { error } = await supabase
          .from("creator_follows")
          .insert({
            follower_id: currentUserId,
            creator_id: creatorId,
          });

        if (error) throw error;

        if (isPrivate) {
          setFollowStatus("pending");
          setHasAccess(false);
        } else {
          setFollowStatus("accepted");
          setFollowers((count) => count + 1);
          setHasAccess(true);
        }
      }

      await loadFollowRequests(currentUserId);
    } catch (error: any) {
      alert(error.message || "Follow action failed.");
    } finally {
      setFollowLoading(false);
    }
  }

  // Accept request
  async function acceptRequest(requestId: string) {
    const { error } = await supabase
      .from("creator_follows")
      .update({ status: "accepted" })
      .eq("id", requestId)
      .eq("creator_id", currentUserId)
      .eq("status", "pending");

    if (error) {
      alert(error.message);
      return;
    }

    setRequests((old) =>
      old.filter((request) => request.id !== requestId)
    );

    setFollowers((count) => count + 1);
  }

  // Reject request
  async function rejectRequest(requestId: string) {
    const { error } = await supabase
      .from("creator_follows")
      .delete()
      .eq("id", requestId)
      .eq("creator_id", currentUserId)
      .eq("status", "pending");

    if (error) {
      alert(error.message);
      return;
    }

    setRequests((old) =>
      old.filter((request) => request.id !== requestId)
    );
  }

  // Block / Unblock
  async function toggleBlock() {
    if (!currentUserId) {
      router.push("/login");
      return;
    }

    if (!confirm(
      isBlocked
        ? "Unblock this creator?"
        : "Block this creator?"
    )) return;

    if (isBlocked) {
      const { error } = await supabase
        .from("user_blocks")
        .delete()
        .eq("blocker_id", currentUserId)
        .eq("blocked_user_id", creatorId);

      if (error) {
        alert(error.message);
        return;
      }

      setIsBlocked(false);
      setHasAccess(!isPrivate || followStatus === "accepted");
    } else {
      const { error } = await supabase
        .from("user_blocks")
        .insert({
          blocker_id: currentUserId,
          blocked_user_id: creatorId,
        });

      if (error) {
        alert(error.message);
        return;
      }

      setIsBlocked(true);
      setVideos([]);
      setHasAccess(false);
    }
  }

  async function shareProfile() {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: profile?.display_name || "THRONES Creator",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Profile link copied!");
      }
    } catch {
      // Sharing cancelled
    }
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <p style={styles.centerText}>Loading Creator Profile...</p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main style={styles.page}>
        <Link href="/" style={styles.backLink}>
          ← Home
        </Link>
        <h2 style={styles.centerText}>Creator not found</h2>
      </main>
    );
  }

  if (isBlocked) {
    return (
      <main style={styles.page}>
        <header style={styles.header}>
          <Link href="/" style={styles.logo}>THRONES.</Link>
        </header>

        <div style={styles.lockedCard}>
          <h2>Creator Blocked</h2>
          <p>You have blocked this creator.</p>
          <button style={styles.secondaryButton} onClick={toggleBlock}>
            Unblock Creator
          </button>
        </div>
      </main>
    );
  }

  const visibleVideos = videos.filter((video) =>
    tab === "posts" ? !video.is_short : video.is_short
  );

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <Link href="/" style={styles.logo}>THRONES.</Link>
        <Link href="/explore" style={styles.navLink}>Explore</Link>
      </header>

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

        <p style={styles.bio}>
          {profile.bio || "Welcome to my THRONES Creator Profile."}
        </p>

        <div style={styles.actions}>
          {isOwnProfile ? (
            <Link href="/profile/edit" style={styles.primaryButton}>
              Edit Profile
            </Link>
          ) : (
            <>
              <button
                onClick={toggleFollow}
                disabled={followLoading}
                style={{
                  ...styles.primaryButton,
                  ...(followStatus !== "none"
                    ? styles.followingButton
                    : {}),
                }}
              >
                {followLoading
                  ? "Please wait..."
                  : followStatus === "accepted"
                    ? "Following ✓"
                    : followStatus === "pending"
                      ? "Requested ✓"
                      : "＋ Follow"}
              </button>

              <button
                onClick={toggleBlock}
                style={styles.secondaryButton}
              >
                Block
              </button>
            </>
          )}

          <button onClick={shareProfile} style={styles.secondaryButton}>
            ↗ Share Profile
          </button>
        </div>

        {isPrivate && !hasAccess && !isOwnProfile && (
          <div style={styles.privateNotice}>
            <div style={styles.lockIcon}>🔒</div>
            <h3>This Account is Private</h3>
            <p>Follow this creator to request access to their content.</p>
          </div>
        )}
      </section>

      {/* Follow Requests */}
      {isOwnProfile && (
        <section style={styles.requestSection}>
          <h2>Follow Requests</h2>
          <p style={styles.mutedText}>
            Approve or reject requests from other users.
          </p>

          {requests.length === 0 ? (
            <p style={styles.emptyText}>No pending requests.</p>
          ) : (
            requests.map((request) => (
              <div key={request.id} style={styles.requestCard}>
                <div style={styles.requestUser}>
                  <div style={styles.smallAvatar}>
                    {request.profile?.avatar_url ? (
                      <img
                        src={request.profile.avatar_url}
                        alt=""
                        style={styles.smallAvatarImage}
                      />
                    ) : (
                      (request.profile?.display_name || "T")
                        .charAt(0)
                        .toUpperCase()
                    )}
                  </div>

                  <div>
                    <strong>
                      {request.profile?.display_name || "THRONES User"}
                    </strong>
                    <p>
                      @{request.profile?.username || "creator"}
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
            ))
          )}
        </section>
      )}

      {/* Creator Videos */}
      {hasAccess && (
        <section style={styles.contentSection}>
          <h2 style={styles.sectionTitle}>Creator Content</h2>

          <div style={styles.tabs}>
            <button
              onClick={() => setTab("posts")}
              style={tab === "posts" ? styles.activeTab : styles.tab}
            >
              Posts
            </button>

            <button
              onClick={() => setTab("shorts")}
              style={tab === "shorts" ? styles.activeTab : styles.tab}
            >
              Shorts
            </button>
          </div>

          {visibleVideos.length === 0 ? (
            <div style={styles.emptyState}>
              <h3>No Content Yet</h3>
              <p>This creator has not published anything here yet.</p>
            </div>
          ) : (
            <div style={styles.videoGrid}>
              {visibleVideos.map((video) => (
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
                      <span style={styles.shortBadge}>SHORT</span>
                    )}
                  </div>

                  <div style={styles.videoInfo}>
                    <h3>{video.title}</h3>
                    <p>
                      {Number(video.views || 0).toLocaleString()} views
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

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
    background: "#090D18",
    color: "#F4F7FF",
    paddingBottom: "100px",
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
    borderBottom: "1px solid #151F31",
  },

  logo: {
    color: "#8B7CFF",
    fontSize: "23px",
    fontWeight: 900,
    textDecoration: "none",
    letterSpacing: "2px",
  },

  navLink: {
    color: "#F4F7FF",
    textDecoration: "none",
  },

  backLink: {
    color: "#63E6BE",
    display: "inline-block",
    padding: "20px",
  },

  profileCard: {
    maxWidth: "850px",
    margin: "25px auto",
    padding: "25px",
    background: "#151F31",
    border: "1px solid #26334B",
    borderRadius: "20px",
    width: "calc(100% - 30px)",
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
    border: "3px solid #8B7CFF",
  },

  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    background: "#8B7CFF",
    color: "#090D18",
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
    color: "#98A5BC",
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

  actions: {
    display: "flex",
    gap: "12px",
    marginTop: "20px",
    flexWrap: "wrap",
  },

  primaryButton: {
    background: "#8B7CFF",
    color: "#090D18",
    border: "1px solid #8B7CFF",
    borderRadius: "10px",
    padding: "12px 25px",
    fontWeight: 800,
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },

  followingButton: {
    background: "#151F31",
    color: "#63E6BE",
    border: "1px solid #63E6BE",
  },

  secondaryButton: {
    background: "#151F31",
    color: "#F4F7FF",
    border: "1px solid #34415A",
    borderRadius: "10px",
    padding: "12px 20px",
    cursor: "pointer",
    fontWeight: 700,
  },

  privateNotice: {
    marginTop: "25px",
    padding: "25px",
    textAlign: "center",
    borderRadius: "15px",
    background: "#090D18",
    border: "1px solid #34415A",
  },

  lockIcon: {
    fontSize: "30px",
  },

  requestSection: {
    maxWidth: "850px",
    margin: "30px auto",
    padding: "22px",
    width: "calc(100% - 30px)",
    boxSizing: "border-box",
    background: "#151F31",
    border: "1px solid #26334B",
    borderRadius: "16px",
  },

  mutedText: {
    color: "#98A5BC",
  },

  emptyText: {
    color: "#98A5BC",
    padding: "15px 0",
  },

  requestCard: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    flexWrap: "wrap",
    padding: "15px 0",
    borderBottom: "1px solid #26334B",
  },

  requestUser: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  smallAvatar: {
    width: "45px",
    height: "45px",
    borderRadius: "50%",
    background: "#8B7CFF",
    color: "#090D18",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    fontWeight: 800,
  },

  smallAvatarImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  requestActions: {
    display: "flex",
    gap: "8px",
  },

  acceptButton: {
    background: "#63E6BE",
    color: "#090D18",
    border: "none",
    borderRadius: "8px",
    padding: "9px 15px",
    fontWeight: 800,
    cursor: "pointer",
  },

  rejectButton: {
    background: "#252D40",
    color: "#F4F7FF",
    border: "1px solid #526078",
    borderRadius: "8px",
    padding: "9px 15px",
    fontWeight: 700,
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

  tabs: {
    display: "flex",
    gap: "10px",
    marginBottom: "20px",
  },

  tab: {
    background: "#151F31",
    color: "#98A5BC",
    border: "1px solid #26334B",
    borderRadius: "9px",
    padding: "10px 20px",
    cursor: "pointer",
  },

  activeTab: {
    background: "#8B7CFF",
    color: "#090D18",
    border: "1px solid #8B7CFF",
    borderRadius: "9px",
    padding: "10px 20px",
    cursor: "pointer",
    fontWeight: 800,
  },

  emptyState: {
    textAlign: "center",
    padding: "45px 15px",
    background: "#151F31",
    borderRadius: "15px",
    color: "#98A5BC",
  },

  videoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
    gap: "15px",
  },

  videoCard: {
    textDecoration: "none",
    color: "#F4F7FF",
    background: "#151F31",
    border: "1px solid #26334B",
    borderRadius: "12px",
    overflow: "hidden",
  },

  thumbnailWrapper: {
    position: "relative",
    width: "100%",
    aspectRatio: "16 / 10",
    background: "#090D18",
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
    background: "#63E6BE",
    color: "#090D18",
    padding: "4px 7px",
    fontSize: "10px",
    fontWeight: 900,
    borderRadius: "5px",
  },

  videoInfo: {
    padding: "10px",
  },

  lockedCard: {
    maxWidth: "500px",
    margin: "80px auto",
    padding: "30px",
    textAlign: "center",
    background: "#151F31",
    borderRadius: "18px",
  },

  bottomNav: {
    position: "fixed",
    bottom: 0,
    left: 0,
    width: "100%",
    minHeight: "62px",
    background: "#151F31",
    borderTop: "1px solid #26334B",
    display: "flex",
    justifyContent: "space-around",
    alignItems: "center",
    zIndex: 100,
    padding: "8px 3px",
    boxSizing: "border-box",
  },
};