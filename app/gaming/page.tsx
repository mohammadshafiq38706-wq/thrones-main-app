"use client";

import Link from "next/link";
import BottomNavigation from "../components/BottomNavigation";
import "./gaming.css";

export default function GamingPage() {
  return (
    <main className="gaming-page">
      <header className="gaming-header">
        <Link href="/" className="gaming-brand" aria-label="THRONES home">
          <span className="gaming-brand-icon">♛</span>
          <span><strong>THRONES</strong><small>BEYOND ENTERTAINMENT</small></span>
        </Link>
        <div className="gaming-header-right">
          <span className="gaming-online">CONTEST HUB</span>
          <Link href="/profile" className="gaming-profile-button" aria-label="Profile">👤</Link>
        </div>
      </header>

      <section className="gaming-hero">
        <div className="gaming-hero-content">
          <div className="gaming-eyebrow"><span>✦</span> THRONES EXCLUSIVE · REAL PLAYERS ONLY</div>
          <h1>YOUR GAME.<br /><span>YOUR GLORY.</span></h1>
          <p>Step into the THRONES Arena. Join free hourly contests, compete with real players and rise on one global leaderboard. No bots. No entry fee.</p>
          <div className="gaming-hero-actions">
            <a href="#contests" className="gaming-primary-button">Explore Contests <span>→</span></a>
            <span className="gaming-secondary-button">100% Free Entry</span>
          </div>
          <div className="gaming-hero-stats">
            <div><strong>8 AM–12 AM</strong><span>DAILY · IST</span></div>
            <div><strong>UP TO 50</strong><span>PLAYERS / GROUP</span></div>
            <div><strong>TOP 3</strong><span>HOURLY PRIZES*</span></div>
          </div>
        </div>
        <div className="gaming-hero-art" aria-hidden="true">
          <div className="gaming-banner-orbit gaming-banner-orbit-one" />
          <div className="gaming-banner-orbit gaming-banner-orbit-two" />
          <div className="gaming-banner-core">
          <svg viewBox="0 0 360 300" role="presentation">
            <defs><linearGradient id="arenaWorm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9CFFDA"/><stop offset="1" stopColor="#39B995"/></linearGradient><linearGradient id="arenaTrophy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF0A8"/><stop offset="1" stopColor="#D99B35"/></linearGradient></defs>
            <path d="M62 206c-31-21-34-61-8-82 23-19 58-14 69 10 9 19-3 41-22 43-14 2-25-9-22-21 2-8 10-12 17-9" fill="none" stroke="url(#arenaWorm)" strokeWidth="25" strokeLinecap="round"/>
            <path d="M104 160c25-50 81-65 119-34 31 25 28 68-2 86-22 13-49 5-52-18-2-13 8-24 20-23" fill="none" stroke="url(#arenaWorm)" strokeWidth="25" strokeLinecap="round"/>
            <path d="M225 211c27-28 66-30 86-6 16 19 8 47-14 53-15 4-29-6-27-19" fill="none" stroke="url(#arenaWorm)" strokeWidth="25" strokeLinecap="round"/>
            <path d="M185 30h55l-7 54c-3 25-21 40-42 40s-39-15-42-40l-7-54h43" fill="url(#arenaTrophy)" stroke="#FFF0A8" strokeWidth="4" strokeLinejoin="round"/>
            <path d="M145 48h-28c0 30 13 45 37 45M240 48h28c0 30-13 45-37 45" fill="none" stroke="#E7B84E" strokeWidth="10" strokeLinecap="round"/>
            <path d="M185 124v35m-30 13h60m-48-13h36" stroke="#D7B45E" strokeWidth="10" strokeLinecap="round"/>
            <path d="M180 8l7 12 14 2-10 10 2 14-13-7-13 7 2-14-10-10 14-2z" fill="#B9B0FF"/>
          </svg>
        </div>
          <div className="gaming-banner-chip chip-trophy">♛ TOP THE LEADERBOARD</div>
          <div className="gaming-banner-chip chip-boost">⚡ BOOST YOUR RUN</div>
          <div className="gaming-banner-chip chip-live">● REAL PLAYER MATCHES</div>
        </div>
      </section>

      <section className="gaming-games-section" id="contests">
        <div className="gaming-section-heading">
          <div><span className="gaming-section-label">CONTEST GAMES</span><h2>Choose Your Arena</h2><p>Enter scheduled contests, build your score and compete for the shared leaderboard. Casual mode is not available.</p></div>
          <span className="gaming-game-count">1 CONTEST GAME</span>
        </div>
        <div className="gaming-game-grid">
          <article className="gaming-game-card green">
            <div className="gaming-game-art">
              <span className="gaming-game-category">MULTIPLAYER CONTEST</span>
              <span className="gaming-game-icon">🐍</span>
              <span className="gaming-game-mode">REAL PLAYERS ONLY</span>
            </div>
            <div className="gaming-game-info">
              <div className="gaming-game-title"><h3>THRONES Worms Arena</h3><span className="gaming-game-status">FREE ENTRY</span></div>
              <p>Survive, collect food and compete for your place on the shared global leaderboard.</p>
              <div className="gaming-game-footer">
                <span className="gaming-player-count">Daily · 8 AM–12 AM IST</span>
                <Link href="/gaming/games/snake" className="gaming-play-button">Enter Contest <span>→</span></Link>
              </div>
              <div className="gaming-prize-strip" aria-label="Hourly prizes, subject to score verification and owner approval">
                <span>🥇 ₹25</span><span>🥈 ₹15</span><span>🥉 ₹10</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="gaming-tournament-section">
        <div className="gaming-section-heading"><div><span className="gaming-section-label">HOW IT WORKS</span><h2>Fair Play. Real Competition.</h2></div></div>
        <div className="gaming-tournament-card">
          <div className="gaming-tournament-icon">👥</div>
          <div className="gaming-tournament-details">
            <h3>One global contest leaderboard</h3>
            <p>Players are assigned to match groups of up to 50 real participants. Scores from all groups contribute to one shared contest leaderboard. Entry is free. Prizes are owner-funded and released only after verification and approval.</p>
          </div>
        </div>
      </section>

      <footer className="gaming-footer">
        <div className="gaming-footer-brand"><strong>♛ THRONES</strong><span>BEYOND ENTERTAINMENT</span></div>
        <p>Play. Compete. Achieve.</p>
        <span className="gaming-footer-copy">*Prizes are subject to contest rules, score verification and Owner approval. © {new Date().getFullYear()} THRONES.</span>
      </footer>
      <BottomNavigation />
    </main>
  );
}
