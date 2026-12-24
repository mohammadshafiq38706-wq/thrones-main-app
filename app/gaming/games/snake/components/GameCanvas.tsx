"use client";

import React from "react";
import useGameEngine from "../hooks/useGameEngine";

type Props = {
  running: boolean;
  direction: number | null;
  boosting: boolean;
  onGameOver: () => void;
  onScoreChange: (score: number, length: number) => void;
};

export default function GameCanvas({
  running,
  direction,
  boosting,
  onGameOver,
  onScoreChange,
}: Props) {
  const {
    canvasRef,
    score,
    length,
    gameOver,
  } = useGameEngine(
    running,
    direction,
    boosting
  );

  React.useEffect(() => {
    onScoreChange(score, length);
  }, [score, length, onScoreChange]);

  React.useEffect(() => {
    if (gameOver) {
      onGameOver();
    }
  }, [gameOver, onGameOver]);

  return (
    <canvas
      ref={canvasRef}
      className="worm-game-canvas"
    />
  );
}