"use client";

type PauseMenuProps = {
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
};

export default function PauseMenu({
  onResume,
  onRestart,
  onExit,
}: PauseMenuProps) {
  return (
    <div className="game-overlay">
      <div className="game-menu-card">

        <div className="menu-crown">♛</div>

        <span className="menu-eyebrow">
          THRONES WORMS ARENA
        </span>

        <h1>GAME PAUSED</h1>

        <p>
          Take a breath. Your arena is waiting.
        </p>

        <div className="game-menu-actions">

          <button
            type="button"
            className="game-primary-button"
            onClick={onResume}
          >
            ▶ RESUME GAME
          </button>

          <button
            type="button"
            className="game-secondary-button"
            onClick={onRestart}
          >
            ↻ RESTART GAME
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