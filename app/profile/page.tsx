"use client";

import { supabase } from "../../lib/supabase";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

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

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      window.location.href = "/login";
      return;
    }

    const userId = authData.user.id;

    const { data: profileData, error } = await supabase
      .from("profiles")
      .select("id,username,display_name,bio,avatar_url")
      .eq("id", userId)
      .single();

    if (error) {
      setLoading(false);
      return;
    }

    setProfile(profileData);

    const { count: followerCount } = await supabase
      .from("creator_follows")
      .select("*", { count: "exact", head: true })
      .eq("creator_id", userId);

    const { count: followingCount } = await supabase
      .from("creator_follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", userId);

    setFollowers(followerCount || 0);
    setFollowing(followingCount || 0);

    const { data: videoData } = await supabase
      .from("videos")
      .select("id,title,video_url,thumbnail_url,views,is_short")
      .eq("user_id", userId)
      .eq("status", "published")
      .order("created_at", { ascending: false });

    setVideos(videoData || []);
    setLoading(false);
  }

  if (loading) {
    return (
      <main className="profile-page">
        <p>Loading Profile...</p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="profile-page">
        <h2>Profile not found</h2>
        <Link href="/login">Login</Link>
      </main>
    );
  }

  const normalVideos = videos.filter((v) => !v.is_short);
  const shorts = videos.filter((v) => v.is_short);

  return (
    <main className="profile-page">

      <header className="create-header">
        <Link href="/" className="create-logo">
          THRONES
        </Link>
        <span>My Profile</span>
      </header>

      <section className="my-profile-card">

        <div className="my-profile-avatar">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="Profile" />
          ) : (
            <span>
              {(profile.display_name || "T").charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <h1>{profile.display_name || "THRONES User"}</h1>

        <p className="my-profile-username">
          @{profile.username || "username"}
        </p>

        <p className="my-profile-bio">
          {profile.bio || "Welcome to my THRONES world."}
        </p>

        <div className="my-profile-stats">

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

        <div className="my-profile-actions">

          <Link href="/profile/edit">
            Edit Profile
          </Link>

          <Link href={`/user/${profile.id}`}>
            View Public Profile
          </Link>

        </div>

      </section>

      <section className="my-profile-content">

        <h2>My Videos</h2>

        {normalVideos.length === 0 ? (
          <p>No published videos yet.</p>
        ) : (
          <div className="my-profile-grid">
            {normalVideos.map((video) => (
              <Link
                href={`/watch/${video.id}`}
                key={video.id}
                className="my-profile-video"
              >
                {video.thumbnail_url ? (
                  <img src={video.thumbnail_url} alt={video.title} />
                ) : (
                  <video src={video.video_url} preload="metadata" />
                )}

                <strong>{video.title}</strong>
                <small>{video.views || 0} views</small>
              </Link>
            ))}
          </div>
        )}

        <h2>My Shorts</h2>

        {shorts.length === 0 ? (
          <p>No published Shorts yet.</p>
        ) : (
          <div className="my-profile-grid">
            {shorts.map((video) => (
              <Link
                href="/shorts"
                key={video.id}
                className="my-profile-video"
              >
                {video.thumbnail_url ? (
                  <img src={video.thumbnail_url} alt={video.title} />
                ) : (
                  <video src={video.video_url} preload="metadata" />
                )}

                <strong>{video.title}</strong>
                <small>{video.views || 0} views</small>
              </Link>
            ))}
          </div>
        )}

      </section>

    </main>
  );
}