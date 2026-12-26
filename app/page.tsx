"use client";


import BottomNavigation from "./components/BottomNavigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "./lib/supabase";
import VideoFeed from "./components/VideoFeed";
import NotificationBell from "./components/NotificationBell";

type UserProfile = {
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
};

const categories = [
  "All",
  "Trending",
  "Gaming",
  "Technology",
  "Entertainment",
  "Music",
  "Sports",
];

const features = [
  {
    icon: "▶",
    title: "Video Universe",
    description: "Discover videos from around the world.",
    label: "WATCH",
    href: "/explore",
  },
  {
    icon: "▣",
    title: "THRONES Shorts",
    description: "Quick entertainment. Endless discovery.",
    label: "EXPLORE",
    href: "/shorts",
  },
  {
    icon: "♛",
    title: "Gaming Arena",
    description: "Play games and compete with players.",
    label: "PLAY",
    href: "/gaming",
  },
  {
    icon: "✦",
    title: "Creator World",
    description: "Create content and grow your audience.",
    label: "CREATE",
    href: "/create",
  },
];

export default function Home() {
  const pathname = usePathname();

  const [category, setCategory] = useState("All");
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    async function loadProfile() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("username, display_name, bio, avatar_url")
        .eq("id", authData.user.id)
        .single();

      if (!error && data) {
        setProfile(data);
      }
    }

    loadProfile();
  }, []);

  const displayName = profile?.display_name || "THRONES User";

  return (
    <main className="app">

      {/* HEADER */}
      <header className="topbar">

        <div className="logo">
          <span className="logo-icon">T</span>
          THRONES
        </div>

        <div className="header-actions">

          {/* SEARCH */}
          <Link href="/search" className="search">
            ⌕ Search
          </Link>

          {/* NOTIFICATION BELL */}
          <NotificationBell />

          {/* PROFILE */}
          <Link href="/profile" className="avatar">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile" />
            ) : (
              displayName.charAt(0).toUpperCase()
            )}
          </Link>

        </div>

      </header>

      {/* HOME INTRO — compact creator-first layout */}
      <section className="home-intro">
        <div className="home-intro-copy">
          <span className="home-kicker">YOUR WORLD, YOUR STAGE</span>
          <h1>Welcome back, <span>{displayName.split(" ")[0]}</span></h1>
          <p>Discover creators, watch what’s new and build your universe.</p>
          <div className="home-intro-actions">
            <Link href="/explore" className="home-action-primary">Explore videos <span>↗</span></Link>
            <Link href="/create" className="home-action-secondary">＋ Create</Link>
          </div>
        </div>
        <Link href="/profile" className="home-intro-avatar" aria-label="Open your profile">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : displayName.charAt(0).toUpperCase()}
        </Link>
      </section>

      {/* CATEGORIES */}
      <section className="categories">

        {categories.map((item) => (
          <button
            key={item}
            className={
              category === item
                ? "category active-category"
                : "category"
            }
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}

      </section>

      {/* DISCOVERY SHORTCUTS */}
      <section className="home-discovery">
        <div className="home-section-heading">
          <div><span>START EXPLORING</span><h2>Find your next favourite</h2></div>
          <Link href="/explore">See all ↗</Link>
        </div>
        <div className="home-discovery-grid">
          <Link href="/explore" className="home-discovery-card home-discovery-wide"><span className="home-discovery-icon">▶</span><div><small>WATCH</small><h3>Videos for you</h3><p>Explore creators and fresh uploads</p></div><b>↗</b></Link>
          <Link href="/shorts" className="home-discovery-card"><span className="home-discovery-icon">▣</span><div><small>QUICK ENTERTAINMENT</small><h3>Shorts</h3><p>Swipe into something new</p></div><b>↗</b></Link>
          <Link href="/gaming" className="home-discovery-card"><span className="home-discovery-icon">♛</span><div><small>COMPETE</small><h3>Gaming Arena</h3><p>Join the arena contests</p></div><b>↗</b></Link>
        </div>
      </section>

      <section className="home-feed-heading">
        <div><span>MADE FOR DISCOVERY</span><h2>Latest videos</h2></div>
        <Link href="/explore">Explore feed ↗</Link>
      </section>

      {/* VIDEO FEED */}
      <VideoFeed />

      {/* PREMIUM FLOATING NAVIGATION */}
      <nav className="thrones-bottom-nav">

        {/* HOME */}
        <Link
          href="/"
          className={`thrones-nav-item ${
            pathname === "/" ? "nav-active" : ""
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
          </svg>
          <span>Home</span>
        </Link>

        {/* EXPLORE */}
        <Link
          href="/explore"
          className={`thrones-nav-item ${
            pathname.startsWith("/explore") ? "nav-active" : ""
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <span>Explore</span>
        </Link>

        {/* CREATE */}
        <Link
          href="/create"
          className={`thrones-nav-item create-nav-item ${
            pathname.startsWith("/create") ? "nav-active" : ""
          }`}
        >
          <div className="create-nav-circle">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>
          <span>Create</span>
        </Link>

        {/* SHORTS */}
        <Link
          href="/shorts"
          className={`thrones-nav-item ${
            pathname.startsWith("/shorts") ? "nav-active" : ""
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <rect x="4" y="3" width="16" height="18" rx="3" />
            <path d="m10 8 5 4-5 4z" />
          </svg>
          <span>Shorts</span>
        </Link>

        {/* PROFILE */}
        <Link
          href="/profile"
          className={`thrones-nav-item ${
            pathname.startsWith("/profile") ? "nav-active" : ""
          }`}
        >
          <div className="nav-profile-picture">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile" />
            ) : (
              displayName.charAt(0).toUpperCase()
            )}
          </div>

          <span>Profile</span>
        </Link>

      </nav>

    </main>
  );
}