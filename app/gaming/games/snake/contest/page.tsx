"use client";

import {
  useEffect,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

import "./contest.css";

// ==========================================
// THRONES WORMS ARENA
// REAL SUPABASE CONTEST DASHBOARD
// UPGRADE V1
// ==========================================

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Tab =
  | "contest"
  | "rewards"
  | "winners"
  | "how-to"
  | "settings";

type Player = {
  user_id: string;
  username: string | null;
  display_name: string | null;
  level: number;
  xp: number;
  total_matches: number;
  total_wins: number;
  best_score: number;
  global_rank: number;
};

type Profile = {
  user_id: string;
  username: string | null;
  display_name: string | null;
  level: number;
  xp: number;
  coins: number;
  total_matches: number;
  total_wins: number;
  best_score: number;
  selected_skin: string | null;
};

type MatchStats = {
  matchesPlayed: number;
  bestScore: number;
  wins: number;
};

const hourlyPrizes = [
  { position: "1st", amount: "₹25", icon: "🥇" },
  { position: "2nd", amount: "₹15", icon: "🥈" },
  { position: "3rd", amount: "₹10", icon: "🥉" },
];

export default function SnakeContestPage() {
  const router = useRouter();

  // ========================================
  // TABS
  // ========================================

  const [activeTab, setActiveTab] =
    useState<Tab>("contest");

  // ========================================
  // AUTHENTICATION
  // ========================================

  const [userId, setUserId] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [errorMessage, setErrorMessage] =
    useState("");

  // ========================================
  // REAL PLAYER PROFILE
  // ========================================

  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [matchStats, setMatchStats] =
    useState<MatchStats>({
      matchesPlayed: 0,
      bestScore: 0,
      wins: 0,
    });

  // ========================================
  // GLOBAL LEADERBOARD
  // ========================================

  const [leaderboard, setLeaderboard] =
    useState<Player[]>([]);

  const [leaderboardLoading, setLeaderboardLoading] =
    useState(true);

  // ========================================
  // SETTINGS
  // ========================================

  const [soundEnabled, setSoundEnabled] =
    useState(true);

  const [musicEnabled, setMusicEnabled] =
    useState(true);

  const [hapticsEnabled, setHapticsEnabled] =
    useState(true);

  const [showNames, setShowNames] =
    useState(true);

  const [batterySaver, setBatterySaver] =
    useState(false);

  const [joystickSide, setJoystickSide] =
    useState<"left" | "right">("right");

  const [masterVolume, setMasterVolume] =
    useState(80);

  const [musicVolume, setMusicVolume] =
    useState(55);

  const [effectsVolume, setEffectsVolume] =
    useState(80);

  // ========================================
  // HELPERS
  // ========================================

  const formatPoints = (points: number) =>
    Number(points || 0).toLocaleString("en-IN");

  const playerName =
    profile?.display_name ||
    profile?.username ||
    "Player";

  const playerHandle = profile?.username
    ? `@${profile.username}`
    : "";

  const weeklyPoints = 0;

  const weeklyRank: number | null = null;

  const openGame = () => {
    router.push("/gaming/games/snake");
  };

  // ========================================
  // LOAD AUTHENTICATED PLAYER
  // ========================================

  useEffect(() => {
    let active = true;

    const loadPlayer = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          throw authError;
        }

        if (!user) {
          if (active) {
            setUserId(null);
            setProfile(null);
            setErrorMessage(
              "Please login to view your Worms Arena profile."
            );
          }

          return;
        }

        if (!active) return;

        setUserId(user.id);

        // LOAD PROFILE

        const { data: profileData, error: profileError } =
          await supabase
            .from("worm_profiles")
            .select(`
              user_id,
              username,
              display_name,
              level,
              xp,
              coins,
              total_matches,
              total_wins,
              best_score,
              selected_skin
            `)
            .eq("user_id", user.id)
            .maybeSingle();

        if (profileError) {
          throw profileError;
        }

        if (active && profileData) {
          setProfile(profileData as Profile);

          setMatchStats({
            matchesPlayed: Number(
              profileData.total_matches || 0
            ),
            bestScore: Number(
              profileData.best_score || 0
            ),
            wins: Number(
              profileData.total_wins || 0
            ),
          });
        }

        if (active && !profileData) {
          setErrorMessage(
            "Your Worms Arena profile has not been created yet."
          );
        }

      } catch (error) {
        console.error(
          "Player profile loading error:",
          error
        );

        if (active) {
          setErrorMessage(
            "Unable to load player profile. Please try again."
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPlayer();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // LOAD GLOBAL LEADERBOARD
  // ========================================

  useEffect(() => {
    let active = true;

    const loadLeaderboard = async () => {
      try {
        setLeaderboardLoading(true);

        const { data, error } = await supabase
          .from("worm_global_leaderboard")
          .select(`
            user_id,
            username,
            display_name,
            level,
            xp,
            total_matches,
            total_wins,
            best_score,
            global_rank
          `)
          .order("global_rank", {
            ascending: true,
          })
          .limit(100);

        if (error) {
          throw error;
        }

        if (active) {
          setLeaderboard(
            (data || []) as Player[]
          );
        }

      } catch (error) {
        console.error(
          "Leaderboard loading error:",
          error
        );

      } finally {
        if (active) {
          setLeaderboardLoading(false);
        }
      }
    };

    loadLeaderboard();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // SETTINGS TOGGLE
  // ========================================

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
        className={`tc-toggle ${
          value ? "active" : ""
        }`}
        onClick={() => onChange(!value)}
        aria-label={`Toggle ${label}`}
        aria-pressed={value}
      >
        <span />
      </button>
    </div>
  );
    // ========================================
  // MAIN PAGE
  // ========================================

  return (
    <main className="tc-page">

      {/* HEADER */}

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

      {/* HERO */}

      <section className="tc-hero">
        <div className="tc-hero-content">
          <span className="tc-eyebrow">
            THRONES GAMING ARENA
          </span>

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
          <div className="tc-hero-badge">
            FREE TO PLAY
          </div>
        </div>
      </section>

      {/* PLAYER STATUS */}

      <section className="tc-player-card">
        <div className="tc-player-avatar">
          T
        </div>

        <div className="tc-player-details">
          <h3>
            {loading ? "Loading..." : playerName}
          </h3>

          <span>{playerHandle}</span>

          <small>
            {profile
              ? `Level ${profile.level}`
              : userId
              ? "Profile unavailable"
              : "Login required"}
          </small>
        </div>

        <div className="tc-player-points">
          <strong>
            {formatPoints(profile?.xp || 0)}
          </strong>

          <span>Total XP</span>
        </div>
      </section>

      {/* PROFILE DETAILS */}

      <section className="tc-stats-section">
        <div className="tc-section-heading">
          <div>
            <span className="tc-eyebrow">
              YOUR ACCOUNT
            </span>

            <h2>Player Profile</h2>
          </div>
        </div>

        {errorMessage && (
          <div className="tc-info-card">
            <span>ℹ️</span>

            <div>
              <strong>Account Status</strong>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        <div className="tc-stats-grid">

          <div className="tc-stat-card">
            <span>⭐</span>

            <strong>
              {formatPoints(profile?.level || 0)}
            </strong>

            <small>Level</small>
          </div>

          <div className="tc-stat-card">
            <span>🪙</span>

            <strong>
              {formatPoints(profile?.coins || 0)}
            </strong>

            <small>Coins</small>
          </div>

          <div className="tc-stat-card">
            <span>🎮</span>

            <strong>
              {formatPoints(
                matchStats.matchesPlayed
              )}
            </strong>

            <small>Matches Played</small>
          </div>

          <div className="tc-stat-card">
            <span>🏆</span>

            <strong>
              {formatPoints(matchStats.bestScore)}
            </strong>

            <small>Best Score</small>
          </div>

          <div className="tc-stat-card">
            <span>🥇</span>

            <strong>
              {formatPoints(matchStats.wins)}
            </strong>

            <small>Total Wins</small>
          </div>

          <div className="tc-stat-card">
            <span>⚔️</span>

            <strong>
              {profile
                ? profile.selected_skin || "Default"
                : "—"}
            </strong>

            <small>Selected Skin</small>
          </div>

        </div>
      </section>

      {/* TABS */}

      <nav className="tc-tabs">

        <button
          className={
            activeTab === "contest"
              ? "selected"
              : ""
          }
          onClick={() => setActiveTab("contest")}
        >
          Contest
        </button>

        <button
          className={
            activeTab === "rewards"
              ? "selected"
              : ""
          }
          onClick={() => setActiveTab("rewards")}
        >
          My Rewards
        </button>

        <button
          className={
            activeTab === "winners"
              ? "selected"
              : ""
          }
          onClick={() => setActiveTab("winners")}
        >
          Past Winners
        </button>

        <button
          className={
            activeTab === "how-to"
              ? "selected"
              : ""
          }
          onClick={() => setActiveTab("how-to")}
        >
          How to Play
        </button>

        <button
          className={
            activeTab === "settings"
              ? "selected"
              : ""
          }
          onClick={() => setActiveTab("settings")}
        >
          Settings
        </button>

      </nav>

      {/* CONTEST TAB */}

      {activeTab === "contest" && (
        <>

          <section className="tc-hourly-section">

            <div className="tc-section-heading">
              <div>
                <span className="tc-eyebrow">
                  COMPETE EVERY HOUR
                </span>

                <h2>Hourly Contest</h2>
              </div>

              <span className="tc-live-badge">
                <span /> DAILY
              </span>
            </div>

            <div className="tc-contest-card">

              <div className="tc-contest-top">
                <div>
                  <span className="tc-card-label">
                    HOURLY PRIZE POOL
                  </span>

                  <h3>₹50</h3>
                </div>

                <div className="tc-contest-icon">
                  🏆
                </div>
              </div>

              <div className="tc-prize-list">

                {hourlyPrizes.map((prize) => (
                  <div
                    className="tc-prize-item"
                    key={prize.position}
                  >
                    <span>{prize.icon}</span>

                    <div>
                      <small>
                        {prize.position}
                      </small>

                      <strong>
                        {prize.amount}
                      </strong>
                    </div>
                  </div>
                ))}

              </div>

              <div className="tc-contest-footer">
                <span>
                  Every hour · 8 AM – 12 midnight
                </span>

                <span>Free Entry</span>
              </div>

            </div>
          </section>

          {/* GLOBAL LEADERBOARD */}

          <section className="tc-weekly-section">

            <div className="tc-section-heading">
              <div>
                <span className="tc-eyebrow">
                  GLOBAL RANKINGS
                </span>

                <h2>Global Leaderboard</h2>
              </div>

              <span className="tc-top100">
                TOP 100
              </span>
            </div>

            <div className="tc-leaderboard">

              <div className="tc-leaderboard-heading">
                <strong>Top Players</strong>

                <span>Experience Points</span>
              </div>

              {leaderboardLoading ? (
                <p className="tc-empty-message">
                  Loading leaderboard...
                </p>
              ) : leaderboard.length === 0 ? (
                <p className="tc-empty-message">
                  No verified leaderboard players available yet.
                </p>
              ) : (
                leaderboard.map((player, index) => (
                  <div
                    className={`tc-leaderboard-row ${
                      player.user_id === userId
                        ? "my-row"
                        : ""
                    }`}
                    key={player.user_id || index}
                  >
                    <span className="tc-rank-number">
                      {player.global_rank || index + 1}
                    </span>

                    <div className="tc-small-avatar">
                      {index < 3 ? "🏆" : "T"}
                    </div>

                    <div className="tc-leader-player">
                      <strong>
                        {player.display_name ||
                          player.username ||
                          "Arena Player"}
                      </strong>

                      <small>
                        Level {player.level || 1}
                        {player.user_id === userId
                          ? " · You"
                          : ""}
                      </small>
                    </div>

                    <strong className="tc-player-score">
                      {formatPoints(player.xp)}
                    </strong>
                  </div>
                ))
              )}

            </div>

          </section>

          {/* WEEKLY CONTEST STATUS */}

          <section className="tc-stats-section">

            <div className="tc-section-heading">
              <div>
                <span className="tc-eyebrow">
                  WEEKLY COMPETITION
                </span>

                <h2>Weekly Contest</h2>
              </div>
            </div>

            <div className="tc-info-card">
              <span>📊</span>

              <div>
                <strong>Weekly Ranking</strong>

                <p>
                  Weekly contest ranking will appear
                  when the verified weekly scoring
                  system is connected.
                </p>
              </div>
            </div>

            <div className="tc-your-rank">

              <div>
                <span>Your Weekly Rank</span>

                <strong>—</strong>
              </div>

              <div>
                <span>Your Weekly Points</span>

                <strong>0</strong>
              </div>

            </div>

          </section>

        </>
      )}
            {/* MY REWARDS */}

      {activeTab === "rewards" && (
        <section className="tc-content-section">

          <span className="tc-eyebrow">
            YOUR EARNINGS
          </span>

          <h2>My Rewards</h2>

          <div className="tc-reward-balance">
            <span>Gaming Coins</span>

            <strong>
              {formatPoints(profile?.coins || 0)}
            </strong>

            <small>
              In-game coins · Not withdrawable
            </small>
          </div>

          <div className="tc-info-card">
            <span>🎁</span>

            <div>
              <strong>Owner-Funded Rewards</strong>

              <p>
                Contest prizes are funded by THRONES.
                Match verification and admin approval
                are required before payout.
              </p>
            </div>
          </div>

          <div className="tc-info-card">
            <span>🛡️</span>

            <div>
              <strong>Fair Play Policy</strong>

              <p>
                No entry fee, deposit or membership
                is required.
              </p>
            </div>
          </div>

          <p className="tc-demo-note">
            Cash reward history will appear after
            secure payout integration.
          </p>

        </section>
      )}

      {/* PAST WINNERS */}

      {activeTab === "winners" && (
        <section className="tc-content-section">

          <span className="tc-eyebrow">
            HALL OF FAME
          </span>

          <h2>Past Winners</h2>

          <div className="tc-info-card">
            <span>🏆</span>

            <div>
              <strong>Verified Winners</strong>

              <p>
                Past contest winners will appear here
                after tournament verification and
                admin approval.
              </p>
            </div>
          </div>

        </section>
      )}

      {/* HOW TO PLAY */}

      {activeTab === "how-to" && (
        <section className="tc-content-section">

          <span className="tc-eyebrow">
            GAME GUIDE
          </span>

          <h2>How to Play</h2>

          {[
            {
              title: "Play for Free",
              text: "Start playing Worms Arena without any entry fee."
            },
            {
              title: "Collect Food",
              text: "Eat food, grow your worm and increase your score."
            },
            {
              title: "Improve Your Rank",
              text: "Build your XP and compete with other players."
            },
            {
              title: "Win Contests",
              text: "Compete in eligible contests and aim for the top positions."
            },
            {
              title: "Get Verified",
              text: "Scores and winners are checked before rewards are approved."
            },
          ].map((item, index) => (
            <div className="tc-info-card" key={index}>
              <span>{index + 1}</span>

              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </div>
          ))}

          <div className="tc-info-card">
            <span>⚠️</span>

            <div>
              <strong>Important Rules</strong>

              <p>
                No cheating, modified clients or fake
                match submissions. THRONES reserves
                the right to reject unverified results.
              </p>
            </div>
          </div>

        </section>
      )}

      {/* SETTINGS */}

      {activeTab === "settings" && (
        <section className="tc-content-section">

          <span className="tc-eyebrow">
            PERSONAL PREFERENCES
          </span>

          <h2>Snake Settings</h2>

          <p className="tc-settings-description">
            Settings currently apply to this page only.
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
              "Lobby and match music",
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
              "Food, boost and danger",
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
              "Reduce glow effects",
              batterySaver,
              setBatterySaver
            )}

            <div className="tc-joystick-setting">

              <strong>Joystick Side</strong>

              <p>
                Choose your movement control side.
              </p>

              <div className="tc-joystick-options">

                <button
                  type="button"
                  className={
                    joystickSide === "left"
                      ? "active"
                      : ""
                  }
                  onClick={() => setJoystickSide("left")}
                >
                  Left Hand
                </button>

                <button
                  type="button"
                  className={
                    joystickSide === "right"
                      ? "active"
                      : ""
                  }
                  onClick={() => setJoystickSide("right")}
                >
                  Right Hand
                </button>

              </div>

            </div>

          </div>

          <p className="tc-demo-note">
            Persistent settings and game-engine
            synchronization will be integrated separately.
          </p>

        </section>
      )}

      {/* FOOTER */}

      <footer className="tc-footer">

        <div className="tc-footer-brand">
          THRONES
          <span>BEYOND ENTERTAINMENT</span>
        </div>

        <p>
          Free to play. No entry fee, deposit or membership.
        </p>

        <small>
          Contest prizes are owner-funded and subject
          to verification and approval.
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
