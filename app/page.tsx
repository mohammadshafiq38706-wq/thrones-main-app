"use client";

import { useState } from "react";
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

  return (
    <main className="app">

      <header className="topbar">
        <div className="logo">
          <span className="logo-icon">T</span>
          THRONES
        </div>

        <div className="header-actions">
          <button className="search">⌕ Search</button>
          <button className="avatar">U</button>
        </div>
      </header>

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

      <section className="content">

        <div className="heading">
          <div>
            <span className="section-label">DISCOVER MORE</span>
            <h2>Your Universe</h2>
          </div>
          <span className="version">THRONES V2</span>
        </div>

        <div className="feature-grid">
          {features.map((item) => (
            <article className="feature-card" key={item.title}>
              <div className="feature-icon">{item.icon}</div>
              <span className="feature-label">{item.label}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <span className="card-arrow">↗</span>
            </article>
          ))}
        </div>

        <div className="heading trending-heading">
          <div>
            <span className="section-label">WHAT'S POPULAR</span>
            <h2>Trending Now</h2>
          </div>
          <span className="live-indicator">● EXPLORE</span>
        </div>

        <div className="empty-feed">
          <div className="empty-icon">✦</div>
          <h3>Your next discovery starts here.</h3>
          <p>Videos and trending content will appear here.</p>
        </div>

      </section>

      {/* THRONES V3 VIDEO FEED */}
      <VideoFeed />

      <footer className="footer">
        <div className="footer-logo">THRONES</div>
        <p>CREATE YOUR WORLD.</p>
        <span>© 2026 THRONES. All rights reserved.</span>
      </footer>

      <nav className="bottom-nav">
        {navigation.map((item) => (
          <button
            key={item.name}
            className={active === item.name ? "active" : ""}
            onClick={() => setActive(item.name)}
          >
            <span>{item.icon}</span>
            {item.name}
          </button>
        ))}
      </nav>

    </main>
  );
}