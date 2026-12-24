"use client";

import type {
  GameState,
} from "../config/gameTypes";

type GameHUDProps = {
  gameState: GameState;
  onPause: () => void;
};

export default function GameHUD({
  gameState,
  onPause,
}: GameHUDProps) {
  const formatTime = (milliseconds: number) => {
    const seconds = Math.floor(
      milliseconds / 1000
    );

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  return (
    <div className="thrones-game-hud">

      <div className="hud-top">

        <div className="hud-brand">
          <span className="hud-brand-icon">♛</span>

          <div>
            <strong>THRONES</strong>
            <small>WORMS ARENA</small>
          </div>
        </div>

        <button
          className="hud-pause-button"
          onClick={onPause}
          aria-label="Pause game"
        >
          Ⅱ
        </button>

      </div>

      <div className="hud-stats">

        <div className="hud-stat">
          <small>SCORE</small>
          <strong>
            {gameState.player.score.toLocaleString()}
          </strong>
        </div>

        <div className="hud-stat">
          <small>LENGTH</small>
          <strong>
            {gameState.player.length}
          </strong>
        </div>

        <div className="hud-stat">
          <small>KILLS</small>
          <strong>
            {gameState.player.kills}
          </strong>
        </div>

        <div className="hud-stat">
          <small>TIME</small>
          <strong>
            {formatTime(gameState.elapsedTime)}
          </strong>
        </div>

      </div>

      <div className="hud-bottom">

        <span>
          {gameState.remotePlayers.length + 1} Players
        </span>

        <span className="hud-live">
          ● LIVE
        </span>

      </div>

    </div>
  );
}