"use client";

type GameOverProps = {
  score: number;
  length: number;
  onRestart: () => void;
  onExit: () => void;
};

export default function GameOver({
  score,
  length,
  onRestart,
  onExit,
}: GameOverProps) {
  return (
    <div className="game-overlay">

      <div className="game-menu-card">

        <span className="menu-crown">♛</span>

        <h2>GAME OVER</h2>

        <p>Your journey in the arena has ended.</p>

        <div className="gameover-stats">

          <div>
            <small>FINAL SCORE</small>

            <strong>
              {score.toLocaleString()}
            </strong>
          </div>

          <div>
            <small>WORM LENGTH</small>

            <strong>{length}</strong>
          </div>

        </div>

        <button
          className="primary-game-button"
          onClick={onRestart}
        >
          PLAY AGAIN
        </button>

        <button
          className="text-game-button"
          onClick={onExit}
        >
          BACK TO GAMES
        </button>

      </div>

    </div>
  );
}