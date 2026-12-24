"use client";

import {
  useEffect,
  useRef,
} from "react";

import type {
  GameState,
  Worm,
} from "../config/gameTypes";

import type {
  WormPlayerPosition,
} from "../multiplayer/multiplayerTypes";

import { drawWorm } from "./WormRenderer";

import { drawFoods } from "./FoodRenderer";

type GameArenaProps = {
  gameState: GameState;
  width: number;
  height: number;
  remotePositions?: WormPlayerPosition[];
};

export default function GameArena({
  gameState,
  width,
  height,
  remotePositions = [],
}: GameArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || width <= 0 || height <= 0) {
      return;
    }

    const ctx = canvas.getContext("2d", {
      alpha: false,
    });

    if (!ctx) return;

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(
      pixelRatio,
      0,
      0,
      pixelRatio,
      0,
      0
    );

    // Background
    ctx.fillStyle = "#090D18";
    ctx.fillRect(0, 0, width, height);

    const camera = gameState.camera;

    const gridSize = 100 * camera.zoom;

    // Arena grid
    ctx.save();

    ctx.beginPath();

    ctx.strokeStyle = "rgba(139,124,255,0.09)";
    ctx.lineWidth = 1;

    const offsetX =
      ((-camera.x * camera.zoom + width / 2) %
        gridSize + gridSize) % gridSize;

    const offsetY =
      ((-camera.y * camera.zoom + height / 2) %
        gridSize + gridSize) % gridSize;

    for (
      let x = offsetX;
      x < width;
      x += gridSize
    ) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }

    for (
      let y = offsetY;
      y < height;
      y += gridSize
    ) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }

    ctx.stroke();
    ctx.restore();

    // Arena boundary
    const left =
      (0 - camera.x) * camera.zoom + width / 2;

    const top =
      (0 - camera.y) * camera.zoom + height / 2;

    const right =
      (gameState.arena.width - camera.x) *
        camera.zoom + width / 2;

    const bottom =
      (gameState.arena.height - camera.y) *
        camera.zoom + height / 2;

    ctx.save();

    ctx.strokeStyle = "#8B7CFF";
    ctx.lineWidth = 5;
    ctx.shadowColor = "#8B7CFF";
    ctx.shadowBlur = 12;

    ctx.strokeRect(
      left,
      top,
      right - left,
      bottom - top
    );

    ctx.restore();

    // Food
    drawFoods(
      ctx,
      gameState.foods,
      camera,
      width,
      height
    );

    // Remote human players
    const remoteWorms: Worm[] = remotePositions
      .filter((position) => position.alive)
      .map((position, index) => {
        const angle = Math.atan2(
          position.direction_y,
          position.direction_x
        );

        const template = gameState.player;

        const segments = template.segments.map(
          (segment, segmentIndex) => {
            const distance =
              segmentIndex * 11;

            return {
              ...segment,
              x:
                position.x -
                Math.cos(angle) * distance,
              y:
                position.y -
                Math.sin(angle) * distance,
            };
          }
        );

        return {
          ...template,

          id: position.user_id,
          userId: position.user_id,

          name: `Player ${index + 1}`,

          x: position.x,
          y: position.y,

          angle,
          targetAngle: angle,

          segments,

          alive: position.alive,
          boosting: false,

          score: 0,
          kills: 0,
        };
      });

    // Draw remote players
    for (const remoteWorm of remoteWorms) {
      drawWorm(
        ctx,
        remoteWorm,
        camera,
        width,
        height
      );
    }

    // Local player
    drawWorm(
      ctx,
      gameState.player,
      camera,
      width,
      height
    );

  }, [
    gameState,
    remotePositions,
    width,
    height,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className="thrones-game-canvas"
      aria-label="THRONES Worms Arena Game"
    />
  );
}