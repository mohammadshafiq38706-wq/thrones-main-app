"use client";

import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import Link from "next/link";
import BottomNavigation from "../components/BottomNavigation";
import "./gaming.css";

export default function GamingPage() {
  return (
    <main className="gaming-page">
      <PageBuilderScreenContent screen="gaming" />
      <header className="gaming-header">
        <Link href="/" className="gaming-brand" aria-label="THRONES home">
          <span className="gaming-brand-icon">♛</span>
          <span><strong>THRONES</strong><small>BEYOND ENTERTAINMENT</small></span>
        </Link>
        <div className="gaming-header-right">
          <span className="gaming-online"><i /> CONTEST ARENA</span>
          <Link href="/profile" className="gaming-profile-button" aria-label="Profile">👤</Link>
        </div>
      </header>

      <section className="gaming-hero">
        <div className="gaming-hero-content">
          <div className="gaming-eyebrow"><span>✦</span> REAL PLAYERS. REAL COMPETITION.</div>
          <h1>ENTER THE<br /><span>GAMING ARENA</span></h1>
          <p>Join scheduled contests, compete against real players and climb the global leaderboard. No bots. No paid entry.</p>
          <div className="gaming-hero-actions">
            <a href="#contests" className="gaming-primary-button">Explore Contests <span>→</span></a>
            <span className="gaming-secondary-button">Free to enter</span>
          </div>
          <div className="gaming-hero-stats">
            <div><strong>24/7</strong><span>CONTEST SCHEDULE</span></div>
            <div><strong>50</strong><span>PLAYERS PER GROUP</span></div>
            <div><strong>TOP 3</strong><span>HOURLY WINNERS</span></div>
          </div>
        </div>
        <div className="gaming-hero-art" aria-hidden="true">
          <div className="gaming-orbit gaming-orbit-one" />
          <div className="gaming-orbit gaming-orbit-two" />
          <div className="gaming-hero-controller">🎮</div>
          <div className="gaming-floating-icon icon-one">🏆</div>
          <div className="gaming-floating-icon icon-two">⚡</div>
          <div className="gaming-floating-icon icon-three">💎</div>
        </div>
      </section>

      <section className="gaming-games-section" id="contests">
        <div className="gaming-section-heading">
          <div><span className="gaming-section-label">CONTEST GAMES</span><h2>Choose Your Arena</h2><p>Only verified contest gameplay is available. Casual/free-play mode is not offered.</p></div>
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
                <span className="gaming-player-count">Hourly contests · Top 3 prizes</span>
                <Link href="/gaming/games/snake" className="gaming-play-button">Enter Contest <span>→</span></Link>
              </div>
              <div style={{marginTop:14,padding:"12px 14px",borderRadius:12,background:"rgba(139,124,255,.10)",border:"1px solid rgba(139,124,255,.22)",display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap",fontSize:12}}>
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
            <p>Players are placed into match groups of up to 50. Scores from all groups contribute to one contest leaderboard. Entry is free; prizes are funded by THRONES and subject to admin approval.</p>
          </div>
        </div>
      </section>

      <footer className="gaming-footer">
        <div className="gaming-footer-brand"><strong>♛ THRONES</strong><span>BEYOND ENTERTAINMENT</span></div>
        <p>Play. Compete. Achieve.</p>
        <span className="gaming-footer-copy">© {new Date().getFullYear()} THRONES. All rights reserved.</span>
      </footer>
      <BottomNavigation />
    </main>
  );
}
