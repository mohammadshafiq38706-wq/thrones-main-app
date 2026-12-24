"use client";

import {
  useEffect,
  useRef,
} from "react";

import type {
  GameState,
} from "../config/gameTypes";

import { drawWorm } from "./WormRenderer";

import { drawFoods } from "./FoodRenderer";

type GameArenaProps = {
  gameState: GameState;
  width: number;
  height: number;
};

export default function GameArena({
  gameState,
  width,
  height,
}: GameArenaProps) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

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

    // Visible arena boundary
    const left =
      (0 - camera.x) * camera.zoom +
      width / 2;

    const top =
      (0 - camera.y) * camera.zoom +
      height / 2;

    const right =
      (gameState.arena.width - camera.x) *
        camera.zoom +
      width / 2;

    const bottom =
      (gameState.arena.height - camera.y) *
        camera.zoom +
      height / 2;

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
    for (const remotePlayer of gameState.remotePlayers) {
      drawWorm(
        ctx,
        remotePlayer,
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