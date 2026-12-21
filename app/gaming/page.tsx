"use client";

import Link from "next/link";
import { useState } from "react";
import Link from "next/link";
import BottomNavigation from "../components/BottomNavigation";
import "./gaming.css";


const games = [
  {
    id: "snake",
    name: "Snake Arena",
    category: "ARCADE",
    description: "Grow bigger. Survive longer.",
    players: "2.4K",
    icon: "🐍",
    color: "green",
    mode: "Classic",
  },
  {
    id: "runner",
    name: "Speed Runner",
    category: "ACTION",
    description: "Run fast. Beat your record.",
    players: "1.8K",
    icon: "🏃",
    color: "purple",
    mode: "Endless",
  },
  {
    id: "bubble",
    name: "Bubble Shooter",
    category: "PUZZLE",
    description: "Aim, shoot and clear bubbles.",
    players: "1.2K",
    icon: "🫧",
    color: "blue",
    mode: "Classic",
  },
  {
    id: "memory",
    name: "Memory Match",
    category: "BRAIN",
    description: "Test your memory skills.",
    players: "980",
    icon: "🧠",
    color: "orange",
    mode: "Challenge",
  },
];

const categories = [
  { name: "All Games", icon: "🎮" },
  { name: "Arcade", icon: "🕹️" },
  { name: "Action", icon: "⚡" },
  { name: "Puzzle", icon: "🧩" },
  { name: "Strategy", icon: "♟️" },
  { name: "Casual", icon: "🎯" },
];

export default function GamingPage() {
  const [activeCategory, setActiveCategory] =
    useState("All Games");

  const filteredGames =
    activeCategory === "All Games"
      ? games
      : games.filter(
          (game) =>
            game.category.toLowerCase() ===
            activeCategory.toLowerCase()
        );

  return (
    <main className="gaming-page">

      {/* HEADER */}

      <header className="gaming-header">

        <Link href="/" className="gaming-brand">
          <span className="gaming-brand-icon">♛</span>

          <span>
            <strong>THRONES</strong>
            <small>BEYOND ENTERTAINMENT</small>
          </span>
        </Link>

        <div className="gaming-header-right">

          <span className="gaming-online">
            <i />
            ARENA ONLINE
          </span>

          <Link
            href="/profile"
            className="gaming-profile-button"
            aria-label="Profile"
          >
            👤
          </Link>

        </div>

      </header>

      {/* HERO SECTION */}

      <section className="gaming-hero">

        <div className="gaming-hero-content">

          <div className="gaming-eyebrow">
            <span>✦</span>
            THE ULTIMATE GAMING DESTINATION
          </div>

          <h1>
            ENTER THE
            <br />
            <span>GAMING ARENA</span>
          </h1>

          <p>
            Play your favorite games, challenge yourself,
            climb the leaderboard and become a champion.
          </p>

          <div className="gaming-hero-actions">

            <a
              href="#all-games"
              className="gaming-primary-button"
            >
              Explore Games <span>→</span>
            </a>

            <Link
              href="/gaming/leaderboard"
              className="gaming-secondary-button"
            >
              🏆 Leaderboard
            </Link>

          </div>

          <div className="gaming-hero-stats">

            <div>
              <strong>04+</strong>
              <span>GAMES</span>
            </div>

            <div>
              <strong>24/7</strong>
              <span>PLAY ANYTIME</span>
            </div>

            <div>
              <strong>∞</strong>
              <span>CHALLENGES</span>
            </div>

          </div>

        </div>

        <div className="gaming-hero-art">

          <div className="gaming-orbit gaming-orbit-one" />
          <div className="gaming-orbit gaming-orbit-two" />

          <div className="gaming-hero-controller">
            🎮
          </div>

          <div className="gaming-floating-icon icon-one">
            🏆
          </div>

          <div className="gaming-floating-icon icon-two">
            ⚡
          </div>

          <div className="gaming-floating-icon icon-three">
            💎
          </div>

        </div>

      </section>

      {/* CATEGORY SECTION */}

      <section className="gaming-categories">

        <div className="gaming-section-heading">

          <div>
            <span className="gaming-section-label">
              DISCOVER
            </span>

            <h2>Game Categories</h2>
          </div>

        </div>

        <div className="gaming-category-list">

          {categories.map((category) => (
            <button
              key={category.name}
              className={
                activeCategory === category.name
                  ? "gaming-category active"
                  : "gaming-category"
              }
              onClick={() =>
                setActiveCategory(category.name)
              }
            >
              <span>{category.icon}</span>
              {category.name}
            </button>
          ))}

        </div>

      </section>

          {/* ALL GAMES */}

      <section
        className="gaming-games-section"
        id="all-games"
      >

        <div className="gaming-section-heading">

          <div>
            <span className="gaming-section-label">
              PLAY YOUR WAY
            </span>

            <h2>
              {activeCategory === "All Games"
                ? "Explore Games"
                : `${activeCategory} Games`}
            </h2>

            <p>
              Discover games and challenge your skills.
            </p>
          </div>

          <span className="gaming-game-count">
            {filteredGames.length} GAMES
          </span>

        </div>

        <div className="gaming-game-grid">

          {filteredGames.map((game) => (
            <article
              className={`gaming-game-card ${game.color}`}
              key={game.id}
            >

              <div className="gaming-game-art">

                <span className="gaming-game-category">
                  {game.category}
                </span>

                <span className="gaming-game-icon">
                  {game.icon}
                </span>

                <span className="gaming-game-mode">
                  {game.mode}
                </span>

              </div>

              <div className="gaming-game-info">

                <div className="gaming-game-title">
                  <h3>{game.name}</h3>

                  <span className="gaming-game-status">
                    FREE
                  </span>
                </div>

                <p>{game.description}</p>

                <div className="gaming-game-footer">

                  <span className="gaming-player-count">
                    <i />
                    {game.players} players
                  </span>

                  <Link
                    href={`/gaming/games/${game.id}`}
                    className="gaming-play-button"
                  >
                    Play <span>→</span>
                  </Link>

                </div>

              </div>

            </article>
          ))}

        </div>

        {filteredGames.length === 0 && (
          <div className="gaming-no-games">
            <span>🎮</span>
            <h3>No Games Available</h3>
            <p>More games are coming soon.</p>
          </div>
        )}

      </section>

      {/* FEATURED CHALLENGE */}

      <section className="gaming-challenge">

        <div className="gaming-challenge-content">

          <span className="gaming-section-label">
            DAILY CHALLENGE
          </span>

          <h2>
            TODAY'S
            <br />
            <span>CHALLENGE</span>
          </h2>

          <p>
            Challenge yourself, improve your score
            and build your gaming skills.
          </p>

          <Link
            href="/gaming/challenges"
            className="gaming-primary-button"
          >
            View Challenges <span>→</span>
          </Link>

        </div>

        <div className="gaming-challenge-art">
          <div className="gaming-challenge-glow" />
          <div className="gaming-challenge-trophy">
            🏆
          </div>
          <span className="gaming-challenge-star star-one">
            ✦
          </span>
          <span className="gaming-challenge-star star-two">
            ✧
          </span>
        </div>

      </section>

      {/* TOURNAMENTS */}

      <section className="gaming-tournament-section">

        <div className="gaming-section-heading">

          <div>
            <span className="gaming-section-label">
              COMPETE & WIN
            </span>

            <h2>Gaming Tournaments</h2>

            <p>
              Compete with other players and prove your skills.
            </p>
          </div>

          <Link
            href="/gaming/tournaments"
            className="gaming-view-all"
          >
            View All →
          </Link>

        </div>

        <div className="gaming-tournament-card">

          <div className="gaming-tournament-icon">
            🏆
          </div>

          <div className="gaming-tournament-details">

            <span className="gaming-tournament-badge">
              COMING SOON
            </span>

            <h3>THRONES Championship</h3>

            <p>
              Compete in upcoming gaming tournaments.
              Tournament rules and prizes will be announced
              officially.
            </p>

          </div>

          <Link
            href="/gaming/tournaments"
            className="gaming-secondary-button"
          >
            Explore <span>→</span>
          </Link>

        </div>

      </section>

          {/* LEADERBOARD PREVIEW */}

      <section className="gaming-leaderboard-section">

        <div className="gaming-section-heading">

          <div>
            <span className="gaming-section-label">
              TOP PLAYERS
            </span>

            <h2>Leaderboard</h2>

            <p>
              The champions of THRONES Gaming Arena.
            </p>
          </div>

          <Link
            href="/gaming/leaderboard"
            className="gaming-view-all"
          >
            View All →
          </Link>

        </div>

        <div className="gaming-leaderboard-card">

          <div className="gaming-leaderboard-empty">
            <span>👑</span>
            <h3>Become the First Champion</h3>
            <p>
              Play games and earn your place on the leaderboard.
            </p>
          </div>

        </div>

      </section>

      {/* GAMING REWARDS PREVIEW */}

      <section className="gaming-rewards-section">

        <div className="gaming-rewards-content">

          <span className="gaming-section-label">
            GAMING REWARDS
          </span>

          <h2>
            YOUR SKILLS.
            <br />
            YOUR ACHIEVEMENTS.
          </h2>

          <p>
            Track your gaming achievements, tournament
            results and eligible rewards in one place.
          </p>

          <Link
            href="/gaming/rewards"
            className="gaming-primary-button"
          >
            Explore Rewards <span>→</span>
          </Link>

        </div>

        <div className="gaming-rewards-art">
          <span>💎</span>
          <div>🏅</div>
          <small>✦</small>
        </div>

      </section>

      {/* FOOTER */}

      <footer className="gaming-footer">

        <div className="gaming-footer-brand">
          <strong>♛ THRONES</strong>
          <span>BEYOND ENTERTAINMENT</span>
        </div>

        <p>
          Play. Challenge. Achieve.
        </p>

        <span className="gaming-footer-copy">
          © {new Date().getFullYear()} THRONES.
          All rights reserved.
        </span>

      </footer>

      {/* BOTTOM NAVIGATION */}

      <BottomNavigation />

    </main>
  );
} 