"use client";

type PauseMenuProps = {
  onResume: () => void;
  onExit: () => void;
};

export default function PauseMenu({
  onResume,
  onExit,
}: PauseMenuProps) {
  return (
    <div className="game-overlay">
      <div className="game-menu-card">
        <div className="menu-crown">♛</div>
        <span className="menu-eyebrow">THRONES WORMS ARENA</span>
        <h1>GAME PAUSED</h1>
        <p>Take a breath. Your arena is waiting.</p>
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
        <div className="game-menu-footer">CREATE YOUR WORLD</div>
      </div>
    </div>
  );
}
