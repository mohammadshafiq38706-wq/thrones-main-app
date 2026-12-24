"use client";

type Props = {
  onResume: () => void;
  onRestart: () => void;
};

export default function PauseMenu({
  onResume,
  onRestart,
}: Props) {
  return (
    <div className="worm-overlay">
      <div className="worm-menu-card worm-small-card">
        <div className="worm-menu-logo">PAUSED</div>

        <p>Your arena is waiting for you.</p>

        <button
          className="worm-primary-button"
          onClick={onResume}
        >
          RESUME GAME
        </button>

        <button
          className="worm-secondary-button"
          onClick={onRestart}
        >
          RESTART
        </button>
      </div>
    </div>
  );
}