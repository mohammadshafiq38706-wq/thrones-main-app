"use client";

type GameOverProps = {
  score: number;
  length: number;
  onExit: () => void;
};

export default function GameOver({
  score,
  length,
  onExit,
}: GameOverProps) {
  return (
    <div className="game-overlay">
      <div className="game-menu-card game-over-card">

        <div className="menu-crown">♛</div>

        <span className="menu-eyebrow">
          THRONES WORMS ARENA
        </span>

        <h1>GAME OVER</h1>

        <p>
          Your arena journey has ended. Restart will unlock after secure rewarded-ad verification is connected.
        </p>

        <div className="game-result-stats">

          <div className="game-stat-box">
            <span>FINAL SCORE</span>

            <strong>
              {Math.max(0, score).toLocaleString()}
            </strong>
          </div>

          <div className="game-stat-box">
            <span>WORM LENGTH</span>

            <strong>
              {Math.max(0, length).toLocaleString()}
            </strong>
          </div>

        </div>

        <div className="game-menu-actions">

          <button
            type="button"
            className="game-primary-button"
            disabled
            aria-disabled="true"
            title="Secure rewarded-ad verification is not connected yet"
          >
            ↻ RESTART LOCKED
          </button>

          <button
            type="button"
            className="game-exit-button"
            onClick={onExit}
          >
            EXIT ARENA
          </button>

        </div>

        <div className="game-menu-footer">
          CREATE YOUR WORLD
        </div>

      </div>
    </div>
  );
}