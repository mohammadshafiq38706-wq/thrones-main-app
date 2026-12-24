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

        <span className="menu-crown">♛</span>

        <h2>GAME PAUSED</h2>

        <p>Your arena is waiting for you.</p>

        <button
          className="primary-game-button"
          onClick={onResume}
        >
          RESUME GAME
        </button>

        <button
          className="secondary-game-button"
          onClick={onRestart}
        >
          RESTART
        </button>

        <button
          className="text-game-button"
          onClick={onExit}
        >
          EXIT GAME
        </button>

      </div>

    </div>
  );
}