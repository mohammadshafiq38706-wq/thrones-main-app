"use client";

import React, { useEffect } from "react";

import useGameEngine from "../hooks/useGameEngine";

import useMultiplayerSync from "../multiplayer/useMultiplayerSync";

import RemoteWorm from "./RemoteWorm";

type Props = {
  running: boolean;
  direction: number | null;
  boosting: boolean;

  onGameOver: () => void;

  onScoreChange: (
    score: number,
    length: number
  ) => void;

  roomId?: string | null;
  userId?: string | null;
  multiplayer?: boolean;
};

export default function GameCanvas({
  running,
  direction,
  boosting,
  onGameOver,
  onScoreChange,
  roomId = null,
  userId = null,
  multiplayer = false,
}: Props) {
  const {
    canvasRef,
    score,
    length,
    gameOver,
    position,
  } = useGameEngine(
    running,
    direction,
    boosting
  );

  const {
    remotePlayers,
  } = useMultiplayerSync({
    roomId,
    userId,
    enabled: multiplayer && running,
    position,
  });

  useEffect(() => {
    onScoreChange(score, length);
  }, [score, length, onScoreChange]);

  useEffect(() => {
    if (gameOver) {
      onGameOver();
    }
  }, [gameOver, onGameOver]);

  return (
    <div className="worm-canvas-container">

      <canvas
        ref={canvasRef}
        className="worm-game-canvas"
      />

      {multiplayer && running && (
        <svg
          className="worm-remote-layer"
          viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`}
          preserveAspectRatio="none"
        >
          {remotePlayers.map((player) => (
            <RemoteWorm
              key={player.user_id}
              player={player}
              cameraX={position.cameraX}
              cameraY={position.cameraY}
            />
          ))}
        </svg>
      )}

      {multiplayer && running && (
        <div className="worm-online-count">
          ONLINE: {remotePlayers.length + 1}
        </div>
      )}

    </div>
  );
}