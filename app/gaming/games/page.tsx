"use client";

import Link from "next/link";
import BottomNavigation from "../../components/BottomNavigation";
import { useGameCatalogue } from "../data/useGameCatalogue";
import "../gaming.css";

export const metadata = {
  title: "Game Library | THRONES Gaming Arena",
  description: "Explore THRONES contest games and enter free competitions.",
};

export default function GameLibraryPage() {
  const catalogue = useGameCatalogue();
  const available = catalogue.filter((game) => game.status === "available");
  const comingSoon = catalogue.filter((game) => game.status === "coming-soon");

  return (
    <main className="gaming-page">
      <header className="gaming-header">
        <Link href="/gaming" className="gaming-brand" aria-label="Back to Gaming Arena">
          <span className="gaming-brand-icon">♛</span>
          <span><strong>THRONES</strong><small>BEYOND ENTERTAINMENT</small></span>
        </Link>
        <div className="gaming-header-right">
          <span className="gaming-online"><i /> GAME LIBRARY</span>
          <Link href="/profile" className="gaming-profile-button" aria-label="Profile">👤</Link>
        </div>
      </header>

      <section className="gaming-library-hero">
        <span className="gaming-section-label">THRONES GAMING</span>
        <h1>Choose Your <span>Next Arena</span></h1>
        <p>Discover contest experiences built for fair competition. Every playable title is connected to its own verified game experience.</p>
        <div className="gaming-library-meta">
          <span>{available.length} playable {available.length === 1 ? "game" : "games"}</span>
          <span>Free contest entry</span>
          <span>Midnight Royal experience</span>
        </div>
      </section>

      <section className="gaming-games-section gaming-library-section">
        <div className="gaming-section-heading">
          <div><span className="gaming-section-label">READY TO PLAY</span><h2>Available Games</h2><p>Only games with a connected playable experience appear here.</p></div>
          <span className="gaming-game-count">{available.length} AVAILABLE</span>
        </div>
        {available.length ? (
          <div className="gaming-game-grid">
            {available.map((game) => (
              <article className={`gaming-game-card ${game.artTheme}`} key={game.slug}>
                <div className="gaming-game-art">
                  <span className="gaming-game-category">{game.category.toUpperCase()}</span>
                  <span className="gaming-game-icon" aria-hidden="true">{game.icon}</span>
                  <span className="gaming-game-mode">FREE CONTEST</span>
                </div>
                <div className="gaming-game-info">
                  <div className="gaming-game-title"><h3>{game.title}</h3><span className="gaming-game-status">AVAILABLE</span></div>
                  <p>{game.description}</p>
                  <div className="gaming-game-footer">
                    <span className="gaming-player-count">{game.playersLabel}</span>
                    <Link href={`/gaming/games/${game.slug}`} className="gaming-play-button">View Game <span>→</span></Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="gaming-library-empty"><span>🎮</span><h3>New arenas are being prepared</h3><p>Playable games will appear here when their game and contest systems are ready.</p></div>
        )}
      </section>

      {comingSoon.length > 0 && (
        <section className="gaming-games-section gaming-library-section">
          <div className="gaming-section-heading"><div><span className="gaming-section-label">IN DEVELOPMENT</span><h2>Coming Soon</h2><p>These titles are previews only and cannot be launched yet.</p></div></div>
          <div className="gaming-game-grid">
            {comingSoon.map((game) => (
              <article className={`gaming-game-card ${game.artTheme}`} key={game.slug}>
                <div className="gaming-game-art"><span className="gaming-game-category">{game.category.toUpperCase()}</span><span className="gaming-game-icon" aria-hidden="true">{game.icon}</span><span className="gaming-game-mode">COMING SOON</span></div>
                <div className="gaming-game-info"><div className="gaming-game-title"><h3>{game.title}</h3><span className="gaming-game-status">IN DEVELOPMENT</span></div><p>{game.description}</p></div>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="gaming-library-back"><Link href="/gaming">← Back to Gaming Arena</Link></div>
      <BottomNavigation />
    </main>
  );
}
