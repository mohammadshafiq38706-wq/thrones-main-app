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
    label: "WATCH",\n    href: "/explore",
  },
  {
    icon: "▣",
    title: "THRONES Shorts",
    description: "Quick entertainment. Endless discovery.",
    label: "EXPLORE",\n    href: "/shorts",
  },
  {
    icon: "♛",
    title: "Gaming Arena",
    description: "Play games and compete with players.",
    label: "PLAY",\n    href: "/gaming",
  },
  {
    icon: "✦",
    title: "Creator World",
    description: "Create content and grow your audience.",
    label: "CREATE",\n    href: "/create",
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

      {/* USER PROFILE SUMMARY */}
      <section className="home-user-summary">

        <Link href="/profile" className="home-user-avatar">

          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="Profile" />
          ) : (
            displayName.charAt(0).toUpperCase()
          )}

        </Link>

        <div>
          <h3>Welcome, {displayName}</h3>

          <p>
            {profile?.username
              ? `@${profile.username}`
              : "Complete your THRONES profile"}
          </p>
        </div>

        <Link href="/profile" className="edit-profile-link">
          Edit Profile
        </Link>

      </section>

      {/* HERO */}
      <section className="welcome">

        <div className="hero-content">

          <span className="eyebrow">
            THE NEXT GENERATION DIGITAL UNIVERSE
          </span>

          <h1>
            CREATE YOUR
            <br />
            <span>WORLD.</span>
          </h1>

          <p>
            One universe. Endless possibilities.
            <br />
            Watch, Create, Play and Connect.
          </p>

          <div className="buttons">

            <Link href="/explore" className="primary">
              Explore Universe →
            </Link>

<Link href="/gaming">
  ♛ Gaming Arena
</Link>

         

          </div>

        </div>

        <div className="hero-decoration">

          <div className="orbit orbit-one">
            <span>♛</span>
          </div>

          <div className="orbit orbit-two"></div>

          <div className="hero-core">T</div>

        </div>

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

      {/* CONTENT */}
      <section className="content">

        <div className="heading">

          <div>
            <span className="section-label">
              DISCOVER MORE
            </span>

            <h2>Your Universe</h2>
          </div>

          <span className="version">
            THRONES V9
          </span>

        </div>

        <div className="feature-grid">

          {features.map((item) => (
            <Link href={item.href} className="feature-card" key={item.title}>

              <div className="feature-icon">
                {item.icon}
              </div>

              <span className="feature-label">
                {item.label}
              </span>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

              <span className="card-arrow">↗</span>

            </article>
          ))}

        </div>

        <div className="heading trending-heading">

          <div>
            <span className="section-label">
              WHAT'S POPULAR
            </span>

            <h2>Trending Now</h2>
          </div>

          <Link href="/explore" className="live-indicator">
            ● EXPLORE
          </Link>

        </div>

        <div className="empty-feed">

          <div className="empty-icon">✦</div>

          <h3>
            Your next discovery starts here.
          </h3>

          <p>
            Videos and trending content will appear here.
          </p>

        </div>

      </section>

      {/* VIDEO FEED */}
      <VideoFeed />

      {/* FOOTER */}
      <footer className="footer">

        <div className="footer-logo">
          THRONES
        </div>

        <p>CREATE YOUR WORLD.</p>

        <span>
          © 2026 THRONES. All rights reserved.
        </span>

      </footer>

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