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

  // Score update

  useEffect(() => {
    onScoreChange(score, length);
  }, [score, length, onScoreChange]);

  // Game over

  useEffect(() => {
    if (gameOver) {
      onGameOver();
    }
  }, [gameOver, onGameOver]);

  // Multiplayer collision detection

  useEffect(() => {
    if (!multiplayer || !running || gameOver) return;

    const collisionRadius = 27;

    const interval = window.setInterval(() => {
      for (const player of remotePlayers) {
        if (!player.alive) continue;

        const dx = position.x - player.x;
        const dy = position.y - player.y;

        const distance = Math.sqrt(
          dx * dx + dy * dy
        );

        if (distance < collisionRadius) {
          onGameOver();
          return;
        }
      }
    }, 50);

    return () => {
      window.clearInterval(interval);
    };
  }, [
    multiplayer,
    running,
    gameOver,
    remotePlayers,
    position,
    onGameOver,
  ]);

  return (
    <div className="worm-canvas-container">

      <canvas
        ref={canvasRef}
        className="worm-game-canvas"
      />

      {multiplayer && running && (
        <svg
          className="worm-remote-layer"
          viewBox={`0 0 ${position.cameraX + window.innerWidth / 2} ${position.cameraY + window.innerHeight / 2}`}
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