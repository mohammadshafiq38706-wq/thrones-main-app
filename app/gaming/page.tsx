"use client";

import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import Link from "next/link";
import BottomNavigation from "../components/BottomNavigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useGameCatalogue } from "./data/useGameCatalogue";
import "./gaming.css";

type ContestWalletSummary = { available_balance: number; lifetime_credited: number; lifetime_withdrawn: number };

export default function GamingPage() {
  const [wallet, setWallet] = useState<ContestWalletSummary | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletMessage, setWalletMessage] = useState("");
  const refreshWallet = useCallback(async () => {
    setWalletLoading(true);
    setWalletMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) { setWallet(null); setWalletMessage("Sign in to view your Contest Wallet."); return; }
      const { data, error } = await supabase.rpc("arena_get_my_wallet");
      if (error) throw error;
      setWallet(data as ContestWalletSummary);
    } catch {
      setWallet(null);
      setWalletMessage("Wallet balance is temporarily unavailable. Please refresh.");
    } finally { setWalletLoading(false); }
  }, []);
  useEffect(() => { void refreshWallet(); }, [refreshWallet]);
  const money = (value: number) => "₹" + Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const catalogue = useGameCatalogue();
  const games = catalogue.filter((game) => game.status === "available");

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
            <Link href="/gaming/games" className="gaming-secondary-button">Browse Game Library</Link>
          </div>
          <div className="gaming-hero-stats">
            <div><strong>8 AM–12 AM</strong><span>DAILY IST SCHEDULE</span></div>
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

      <section aria-label="Contest Wallet" style={{ width: "min(1180px, calc(100% - 32px))", margin: "24px auto 0", padding: "20px", borderRadius: 22, border: "1px solid rgba(139,124,255,.35)", background: "linear-gradient(135deg, #151F31, #090D18)", color: "#F4F7FF", boxShadow: "0 16px 50px #0004" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div><span style={{ color: "#8B7CFF", fontSize: 11, fontWeight: 900, letterSpacing: 2 }}>PLAYER REWARDS</span><h2 style={{ margin: "5px 0", fontSize: 22 }}>♛ Contest Wallet</h2><p style={{ margin: 0, color: "#98A5BC", fontSize: 13 }}>Your hourly contest prizes and withdrawal balance.</p></div>
          <button type="button" onClick={() => void refreshWallet()} disabled={walletLoading} style={{ border: "1px solid #8B7CFF77", borderRadius: 10, padding: "10px 14px", background: "#8B7CFF20", color: "#F4F7FF", fontWeight: 800, cursor: "pointer" }}>{walletLoading ? "Loading…" : "↻ Refresh"}</button>
        </div>
        {wallet ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 12, marginTop: 16 }}>
          <div style={{ padding: 14, borderRadius: 14, background: "#63E6BE12" }}><strong style={{ display: "block", color: "#63E6BE", fontSize: 27 }}>{money(wallet.available_balance)}</strong><small style={{ color: "#98A5BC" }}>Available balance</small></div>
          <div style={{ padding: 14, borderRadius: 14, background: "#ffffff08" }}><strong style={{ display: "block", fontSize: 21 }}>{money(wallet.lifetime_credited)}</strong><small style={{ color: "#98A5BC" }}>Total prizes credited</small></div>
          <div style={{ padding: 14, borderRadius: 14, background: "#ffffff08" }}><strong style={{ display: "block", fontSize: 21 }}>{money(wallet.lifetime_withdrawn)}</strong><small style={{ color: "#98A5BC" }}>Total withdrawn</small></div>
        </div> : <p role="status" style={{ color: walletMessage.startsWith("Sign in") ? "#98A5BC" : "#FF8297", marginBottom: 0 }}>{walletLoading ? "Loading your secure wallet…" : walletMessage}</p>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}><Link href="/gaming/games/snake" className="gaming-primary-button">Open Wallet & Withdraw →</Link><a href="#contests" className="gaming-secondary-button">Explore Contests</a></div>
      </section>

      <section className="gaming-games-section" id="contests">
        <div className="gaming-section-heading">
          <div><span className="gaming-section-label">CONTEST GAMES</span><h2>Choose Your Arena</h2><p>Only verified contest gameplay is available. Casual/free-play mode is not offered.</p></div>
          <Link href="/gaming/games" className="gaming-view-all">VIEW ALL GAMES →</Link>
        </div>
        {games.length ? (
          <div className="gaming-game-grid">
            {games.map((game) => (
              <article className={`gaming-game-card ${game.artTheme}`} key={game.slug}>
                <div className="gaming-game-art">
                  <span className="gaming-game-category">{game.category.toUpperCase()}</span>
                  <span className="gaming-game-icon" aria-hidden="true">{game.icon}</span>
                  <span className="gaming-game-mode">REAL PLAYERS ONLY</span>
                </div>
                <div className="gaming-game-info">
                  <div className="gaming-game-title"><h3>{game.title}</h3><span className="gaming-game-status">FREE ENTRY</span></div>
                  <p>{game.description}</p>
                  <div className="gaming-game-footer">
                    <span className="gaming-player-count">Hourly contests · Top 3 prizes</span>
                    <Link href={`/gaming/games/${game.slug}`} className="gaming-play-button">Game Details <span>→</span></Link>
                  </div>
                  {game.prizes?.length ? <div className="gaming-card-prizes">{game.prizes.map((prize) => <span key={prize.rank}>{prize.rank} · {prize.amount}</span>)}</div> : null}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="gaming-library-empty"><span>🎮</span><h3>New arenas are being prepared</h3><p>Playable games will appear here when their game and contest systems are ready.</p></div>
        )}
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
