"use client";

type Props = {
  score: number;
  onRestart: () => void;
  onExit: () => void;
};

export default function GameOver({
  score,
  onRestart,
  onExit,
}: Props) {
  return (
    <div className="worm-overlay">
      <div className="worm-menu-card worm-small-card">
        <div className="worm-gameover-icon">💀</div>

        <div className="worm-menu-logo">
          GAME OVER
        </div>

        <p>Your arena run has ended.</p>

        <div className="worm-final-score">
          <span>YOUR SCORE</span>
          <strong>{score}</strong>
        </div>

        <button
          className="worm-primary-button"
          onClick={onRestart}
        >
          PLAY AGAIN
        </button>

        <button
          className="worm-secondary-button"
          onClick={onExit}
        >
          MAIN MENU
        </button>
      </div>
    </div>
  );
}