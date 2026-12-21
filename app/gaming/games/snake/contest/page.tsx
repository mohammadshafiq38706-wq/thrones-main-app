"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import "./contest.css";

type Tab =
  | "contest"
  | "rewards"
  | "winners"
  | "how-to"
  | "settings";

type Player = {
  rank: number;
  name: string;
  points: number;
  prize: string;
};

const weeklyPlayers: Player[] = [
  { rank: 1, name: "THRONES Pro", points: 12500, prize: "₹500" },
  { rank: 2, name: "Snake Master", points: 10800, prize: "₹300" },
  { rank: 3, name: "Worm King", points: 9200, prize: "₹200" },
  { rank: 4, name: "poor baddie", points: 0, prize: "—" },
  { rank: 5, name: "Player 05", points: 7600, prize: "—" },
  { rank: 6, name: "Player 06", points: 7100, prize: "—" },
  { rank: 7, name: "Player 07", points: 6800, prize: "—" },
  { rank: 8, name: "Player 08", points: 6200, prize: "—" },
];

const hourlyPrizes = [
  { position: "1st", amount: "₹25", icon: "🥇" },
  { position: "2nd", amount: "₹15", icon: "🥈" },
  { position: "3rd", amount: "₹10", icon: "🥉" },
];

const pastWinners = [
  { name: "Snake Master", position: "1st", prize: "₹25", date: "Previous contest" },
  { name: "Worm King", position: "2nd", prize: "₹15", date: "Previous contest" },
  { name: "THRONES Pro", position: "3rd", prize: "₹10", date: "Previous contest" },
];

export default function SnakeContestPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>("contest");

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [showNames, setShowNames] = useState(true);
  const [batterySaver, setBatterySaver] = useState(false);
  const [joystickSide, setJoystickSide] = useState<"left" | "right">("right");

  const [masterVolume, setMasterVolume] = useState(80);
  const [musicVolume, setMusicVolume] = useState(55);
  const [effectsVolume, setEffectsVolume] = useState(80);

  const playerName = "poor baddie";
  const playerHandle = "@poorbadie";
  const weeklyPoints = 0;
  const weeklyRank: number | null = null;

  const playerStats = {
    matchesPlayed: 14,
    bestScore: 7878,
    kills: 24,
  };

  const currentReward = "₹50";

  const leaderboard = useMemo(
    () => [...weeklyPlayers].sort((a, b) => b.points - a.points),
    []
  );

  const openGame = () => {
    router.push("/gaming/games/snake");
  };

  const formatPoints = (points: number) =>
    points.toLocaleString("en-IN");

  const renderToggle = (
    label: string,
    description: string,
    value: boolean,
    onChange: (value: boolean) => void
  ) => (
    <div className="tc-setting-row">
      <div className="tc-setting-info">
        <strong>{label}</strong>
        <span>{description}</span>
      </div>

      <button
        type="button"
        className={`tc-toggle ${value ? "active" : ""}`}
        onClick={() => onChange(!value)}
        aria-label={`Toggle ${label}`}
        aria-pressed={value}
      >
        <span />
      </button>
    </div>
  );

  return (
    <main className="tc-page">
      <header className="tc-header">
        <button
          className="tc-back-button"
          type="button"
          onClick={() => router.back()}
        >
          ←
        </button>

        <div className="tc-brand">
          <div className="tc-brand-icon">T</div>
          <div>
            <h1>THRONES</h1>
            <span>WORMS ARENA</span>
          </div>
        </div>

        <div className="tc-status">
          <span className="tc-status-dot" />
          CONTEST
        </div>
      </header>

      <section className="tc-hero">
        <div className="tc-hero-content">
          <span className="tc-eyebrow">THRONES GAMING ARENA</span>

          <h2>
            Play.
            <br />
            Grow.
            <br />
            <span>Compete.</span>
          </h2>

          <p>
            Compete with players, climb the leaderboard
            and win owner-funded rewards.
          </p>

          <button
            type="button"
            className="tc-play-button"
            onClick={openGame}
          >
            PLAY NOW <span>→</span>
          </button>
        </div>

        <div className="tc-hero-art">
          <div className="tc-orbit tc-orbit-one" />
          <div className="tc-orbit tc-orbit-two" />
          <div className="tc-worm-emoji">🐍</div>
          <div className="tc-hero-badge">FREE TO PLAY</div>
        </div>
      </section>

      <section className="tc-open-hours">
        <span>◷</span>
        Open every day
        <strong>8 AM – 12 midnight</strong>
        <small>India time</small>
      </section>

      <nav className="tc-tabs">
        <button
          className={activeTab === "contest" ? "selected" : ""}
          onClick={() => setActiveTab("contest")}
        >
          Contest
        </button>

        <button
          className={activeTab === "rewards" ? "selected" : ""}
          onClick={() => setActiveTab("rewards")}
        >
          My Rewards
        </button>

        <button
          className={activeTab === "winners" ? "selected" : ""}
          onClick={() => setActiveTab("winners")}
        >
          Past Winners
        </button>

        <button
          className={activeTab === "how-to" ? "selected" : ""}
          onClick={() => setActiveTab("how-to")}
        >
          How to Play
        </button>

        <button
          className={activeTab === "settings" ? "selected" : ""}
          onClick={() => setActiveTab("settings")}
        >
          Settings
        </button>
      </nav>

      {activeTab === "contest" && (
        <>
          <section className="tc-hourly-section">
            <div className="tc-section-heading">
              <div>
                <span className="tc-eyebrow">COMPETE EVERY HOUR</span>
                <h2>Hourly Contest</h2>
              </div>

              <span className="tc-live-badge">
                <span /> DAILY
              </span>
            </div>

            <div className="tc-contest-card">
              <div className="tc-contest-top">
                <div>
                  <span className="tc-card-label">HOURLY PRIZE POOL</span>
                  <h3>₹50</h3>
                </div>

                <div className="tc-contest-icon">🏆</div>
              </div>

              <div className="tc-prize-list">
                {hourlyPrizes.map((prize) => (
                  <div className="tc-prize-item" key={prize.position}>
                    <span>{prize.icon}</span>
                    <div>
                      <small>{prize.position}</small>
                      <strong>{prize.amount}</strong>
                    </div>
                  </div>
                ))}
              </div>

              <div className="tc-contest-footer">
                <span>Every hour · 8 AM – 12 midnight</span>
                <span>Free Entry</span>
              </div>
            </div>
          </section>

          <section className="tc-player-card">
            <div className="tc-player-avatar">T</div>

            <div className="tc-player-details">
              <h3>{playerName}</h3>
              <span>{playerHandle}</span>
              <small>Unranked</small>
            </div>

            <div className="tc-player-points">
              <strong>{formatPoints(weeklyPoints)}</strong>
              <span>Weekly Points</span>
            </div>
          </section>

          <section className="tc-weekly-section">
            <div className="tc-section-heading">
              <div>
                <span className="tc-eyebrow">CLIMB THE RANKS</span>
                <h2>Weekly Contest</h2>
              </div>

              <span className="tc-top100">TOP 100</span>
            </div>

            <div className="tc-podium">
              <div className="tc-podium-item second">
                <div className="tc-podium-avatar">🐍</div>
                <strong>Snake Master</strong>
                <span>2nd</span>
                <div className="tc-podium-block">2</div>
              </div>

              <div className="tc-podium-item first">
                <div className="tc-crown">👑</div>
                <div className="tc-podium-avatar">🏆</div>
                <strong>THRONES Pro</strong>
                <span>1st</span>
                <div className="tc-podium-block">1</div>
              </div>

              <div className="tc-podium-item third">
                <div className="tc-podium-avatar">🐲</div>
                <strong>Worm King</strong>
                <span>3rd</span>
                <div className="tc-podium-block">3</div>
              </div>
            </div>

            <div className="tc-leaderboard">
              <div className="tc-leaderboard-heading">
                <strong>Leaderboard</strong>
                <span>Weekly Points</span>
              </div>

              {leaderboard.map((player) => (
                <div
                  className={`tc-leaderboard-row ${
                    player.name === playerName ? "my-row" : ""
                  }`}
                  key={player.rank}
                >
                  <span className="tc-rank-number">
                    {player.rank}
                  </span>

                  <div className="tc-small-avatar">
                    {player.rank <= 3 ? "🐍" : "T"}
                  </div>

                  <div className="tc-leader-player">
                    <strong>{player.name}</strong>
                    <small>
                      {player.name === playerName
                        ? "You"
                        : "Arena Player"}
                    </small>
                  </div>

                  <strong className="tc-player-score">
                    {formatPoints(player.points)}
                  </strong>
                </div>
              ))}

              <div className="tc-your-rank">
                <div>
                  <span>Your rank</span>
                  <strong>
                    {weeklyRank ? `#${weeklyRank}` : "—"}
                  </strong>
                </div>

                <div>
                  <span>Your points</span>
                  <strong>{formatPoints(weeklyPoints)}</strong>
                </div>
              </div>

              <p className="tc-empty-message">
                Play a match to get on this week's leaderboard.
              </p>
            </div>
          </section>

          <section className="tc-stats-section">
            <div className="tc-section-heading">
              <div>
                <span className="tc-eyebrow">YOUR PERFORMANCE</span>
                <h2>Player Stats</h2>
              </div>
            </div>

            <div className="tc-stats-grid">
              <div className="tc-stat-card">
                <span>🎮</span>
                <strong>{playerStats.matchesPlayed}</strong>
                <small>Matches Played</small>
              </div>

              <div className="tc-stat-card">
                <span>🏆</span>
                <strong>
                  {formatPoints(playerStats.bestScore)}
                </strong>
                <small>Best Score</small>
              </div>

              <div className="tc-stat-card">
                <span>⚔️</span>
                <strong>{playerStats.kills}</strong>
                <small>Total Kills</small>
              </div>
            </div>
          </section>
        </>
      )}

      {activeTab === "rewards" && (
        <section className="tc-content-section">
          <span className="tc-eyebrow">YOUR EARNINGS</span>
          <h2>My Rewards</h2>

          <div className="tc-reward-balance">
            <span>Total Rewards</span>
            <strong>{currentReward}</strong>
            <small>Demo display · Not a withdrawable balance</small>
          </div>

          <div className="tc-info-card">
            <span>🎁</span>
            <div>
              <strong>Reward Verification</strong>
              <p>
                Contest prizes require match verification and
                admin approval before payout.
              </p>
            </div>
          </div>

          <div className="tc-info-card">
            <span>🛡️</span>
            <div>
              <strong>Fair Play Policy</strong>
              <p>
                Rewards are funded by THRONES. No entry fee,
                deposit or membership is required.
              </p>
            </div>
          </div>
        </section>
      )}

      {activeTab === "winners" && (
        <section className="tc-content-section">
          <span className="tc-eyebrow">HALL OF FAME</span>
          <h2>Past Winners</h2>

          {pastWinners.map((winner, index) => (
            <div className="tc-winner-row" key={index}>
              <div>
                <strong>{winner.name}</strong>
                <small>{winner.date}</small>
              </div>
              <span>{winner.position}</span>
              <strong>{winner.prize}</strong>
            </div>
          ))}
        </section>
      )}

      {activeTab === "settings" && (
        <section className="tc-content-section">
          <span className="tc-eyebrow">PERSONAL PREFERENCES</span>
          <h2>Snake Settings</h2>

          <p className="tc-settings-description">
            Saved on this phone. Changes apply right away.
          </p>

          <div className="tc-settings-group">
            <h3>🔊 Sound</h3>

            {renderToggle(
              "Sound",
              "Master game sound",
              soundEnabled,
              setSoundEnabled
            )}

            <label className="tc-slider-row">
              <span>Master Volume</span>
              <strong>{masterVolume}%</strong>
              <input
                type="range"
                min="0"
                max="100"
                value={masterVolume}
                onChange={(e) =>
                  setMasterVolume(Number(e.target.value))
                }
              />
            </label>

            {renderToggle(
              "Music",
              "Lobby, match and results music",
              musicEnabled,
              setMusicEnabled
            )}

            <label className="tc-slider-row">
              <span>Music Volume</span>
              <strong>{musicVolume}%</strong>
              <input
                type="range"
                min="0"
                max="100"
                value={musicVolume}
                onChange={(e) =>
                  setMusicVolume(Number(e.target.value))
                }
              />
            </label>

            <label className="tc-slider-row">
              <span>Sound Effects Volume</span>
              <strong>{effectsVolume}%</strong>
              <input
                type="range"
                min="0"
                max="100"
                value={effectsVolume}
                onChange={(e) =>
                  setEffectsVolume(Number(e.target.value))
                }
              />
            </label>
          </div>

          <div className="tc-settings-group">
            <h3>📳 Haptics</h3>

            {renderToggle(
              "Vibration",
              "Food, boost, danger and kills",
              hapticsEnabled,
              setHapticsEnabled
            )}
          </div>

          <div className="tc-settings-group">
            <h3>🎮 Game</h3>

            {renderToggle(
              "Show Player Names",
              "Display names above other worms",
              showNames,
              setShowNames
            )}

            {renderToggle(
              "Battery Saver Graphics",
              "Reduce glow effects for better performance",
              batterySaver,
              setBatterySaver
            )}

            <div className="tc-joystick-setting">
              <strong>Joystick Side</strong>
              <p>Choose which side controls your movement.</p>

              <div className="tc-joystick-options">
                <button
                  type="button"
                  className={
                    joystickSide === "left" ? "active" : ""
                  }
                  onClick={() => setJoystickSide("left")}
                >
                  Left Hand
                </button>

                <button
                  type="button"
                  className={
                    joystickSide === "right" ? "active" : ""
                  }
                  onClick={() => setJoystickSide("right")}
                >
                  Right Hand
                </button>
              </div>
            </div>
          </div>

          <p className="tc-demo-note">
            Settings are currently stored in this page's local
            state. Persistent phone storage and game-engine
            integration will be added separately.
          </p>
        </section>
      )}

      <footer className="tc-footer">
        <div className="tc-footer-brand">
          THRONES
          <span>BEYOND ENTERTAINMENT</span>
        </div>

        <p>
          Free to play. No entry fee, deposit or membership.
        </p>

        <small>
          Contest prizes are owner-funded and subject to
          verification and approval.
        </small>

        <button
          type="button"
          onClick={openGame}
          className="tc-footer-play"
        >
          PLAY WORMS ARENA →
        </button>
      </footer>
    </main>
  );
}
