"use client";

type Props = {
  score: number;
  length: number;
  level: number;
};

export default function GameHUD({
  score,
  length,
  level,
}: Props) {
  return (
    <div className="worm-hud">
      <div className="worm-hud-brand">
        <span className="worm-brand-dot" />
        THRONES ARENA
      </div>

      <div className="worm-hud-stats">
        <div className="worm-stat">
          <span>SCORE</span>
          <strong>{score}</strong>
        </div>

        <div className="worm-stat">
          <span>LENGTH</span>
          <strong>{length}</strong>
        </div>

        <div className="worm-stat">
          <span>LEVEL</span>
          <strong>{level}</strong>
        </div>
      </div>
    </div>
  );
}