"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "./lib/supabase";
import VideoFeed from "./components/VideoFeed";

const navigation = [
  { name: "Home", icon: "⌂" },
  { name: "Explore", icon: "⌕" },
  { name: "Create", icon: "+" },
  { name: "Shorts", icon: "▣" },
  { name: "Profile", icon: "◉" },
];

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
  },
  {
    icon: "▣",
    title: "THRONES Shorts",
    description: "Quick entertainment. Endless discovery.",
    label: "EXPLORE",
  },
  {
    icon: "♛",
    title: "Gaming Arena",
    description: "Play games and compete with players.",
    label: "PLAY",
  },
  {
    icon: "✦",
    title: "Creator World",
    description: "Create content and grow your audience.",
    label: "CREATE",
  },
];

export default function Home() {
  const [active, setActive] = useState("Home");
  const [category, setCategory] = useState("All");
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    async function loadAvatar() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) return;

      const { data } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", authData.user.id)
        .single();

      if (data?.avatar_url) {
        setAvatarUrl(data.avatar_url);
      }
    }

    loadAvatar();
  }, []);

  return (
    <main className="app">

      {/* HEADER */}
      <header className="topbar">
        <div className="logo">
          <span className="logo-icon">T</span>
          THRONES
        </div>

        <div className="header-actions">
          <button className="search">⌕ Search</button>

          <Link href="/profile" className="avatar">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" />
            ) : (
              "U"
            )}
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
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

            <button
              className="primary"
              onClick={() => setActive("Explore")}
            >
              Explore Universe →
            </button>

            <button
              className="secondary"
              onClick={() => setActive("Gaming Arena")}
            >
              ♛ Gaming Arena
            </button>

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
            THRONES V2
          </span>

        </div>

        <div className="feature-grid">

          {features.map((item) => (
            <article
              className="feature-card"
              key={item.title}
            >

              <div className="feature-icon">
                {item.icon}
              </div>

              <span className="feature-label">
                {item.label}
              </span>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

              <span className="card-arrow">
                ↗
              </span>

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

          <span className="live-indicator">
            ● EXPLORE
          </span>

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

      {/* BOTTOM NAVIGATION */}
      <nav className="bottom-nav">

        {navigation.map((item) => (

          item.name === "Profile" ? (

            <Link
              key={item.name}
              href="/profile"
              className="active"
            >

              <span className="nav-profile-avatar">

                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile"
                  />
                ) : (
                  "U"
                )}

              </span>

              Profile

            </Link>

          ) : (

            <button
              key={item.name}
              className={
                active === item.name ? "active" : ""
              }
              onClick={() => setActive(item.name)}
            >

              <span>{item.icon}</span>

              {item.name}

            </button>

          )

        ))}

      </nav>

    </main>
  );
}
/* THRONES PROFILE AVATAR */

.header-actions .avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  text-decoration: none;
}

.header-actions .avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.bottom-nav .nav-profile-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #00E5A8;
  color: #0B0D12;
  font-weight: 800;
  font-size: 15px;
  border: 2px solid #356BFF;
}

.bottom-nav .nav-profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bottom-nav a {
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
}