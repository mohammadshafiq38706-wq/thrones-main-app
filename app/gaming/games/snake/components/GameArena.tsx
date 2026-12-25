"use client";

import { useEffect, useRef } from "react";

import type {
  GameState,
  Worm,
} from "../config/gameTypes";

import type {
  WormPlayerPosition,
} from "../multiplayer/multiplayerTypes";

import { GAME_CONFIG } from "../config/gameConfig";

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
  const animationRef = useRef<number | null>(null);

  const remoteWormsRef = useRef<Worm[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas || width <= 0 || height <= 0) {
      return;
    }

    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) return;

    let active = true;

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      GAME_CONFIG.performance.pixelRatioLimit
    );

    // =========================================
    // CANVAS RESIZE
    // =========================================

    const resizeCanvas = () => {
      const currentCanvas = canvasRef.current;

      if (!active || !currentCanvas) return;

      currentCanvas.width = Math.round(width * pixelRatio);
      currentCanvas.height = Math.round(height * pixelRatio);

      currentCanvas.style.width = `${width}px`;
      currentCanvas.style.height = `${height}px`;

      ctx.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
      );
    };

    resizeCanvas();

    // =========================================
    // REMOTE PLAYER CONVERSION
    // =========================================

    const createRemoteWorms = (): Worm[] => {
      const localPlayer = gameState.player;

      return remotePositions.map((position) => {
        const angle = Math.atan2(
          position.direction_y,
          position.direction_x
        );

        const segmentSpacing =
          GAME_CONFIG.worm.segmentSpacing;

        const segments = Array.from(
          { length: localPlayer.length },
          (_, index) => ({
            x:
              position.x -
              Math.cos(angle) * segmentSpacing * index,

            y:
              position.y -
              Math.sin(angle) * segmentSpacing * index,
          })
        );

        return {
          id: position.user_id,
          userId: position.user_id,
          name: `Player ${position.user_id.slice(0, 5)}`,

          x: position.x,
          y: position.y,

          angle,
          targetAngle: angle,

          speed: GAME_CONFIG.worm.normalSpeed,
          radius: localPlayer.radius,
          length: localPlayer.length,

          score: 0,
          segments,

          alive: position.alive,
          boosting: false,

          skin: localPlayer.skin,
          kills: 0,
        };
      });
    };

    // =========================================
    // RENDER LOOP
    // =========================================

    const render = () => {
      if (!active) return;

      const currentCanvas = canvasRef.current;

      if (!currentCanvas) return;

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

      // Arena grid
      const camera = gameState.camera;

      const gridSize = 100;

      const startX =
        -(camera.x % gridSize);

      const startY =
        -(camera.y % gridSize);

      ctx.save();

      ctx.strokeStyle = "rgba(139,124,255,0.07)";
      ctx.lineWidth = 1;

      for (
        let x = startX;
        x < width;
        x += gridSize
      ) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      for (
        let y = startY;
        y < height;
        y += gridSize
      ) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.restore();

      // Food rendering
      drawFoods(
        ctx,
        gameState.foods,
        camera,
        width,
        height
      );

      // Remote players
      const remoteWorms = createRemoteWorms();

      remoteWormsRef.current = remoteWorms;

      remoteWorms.forEach((worm) => {
        if (!worm.alive) return;

        drawWorm(
          ctx,
          worm,
          camera,
          width,
          height
        );
      });

      // Existing game-state remote worms
      gameState.remotePlayers.forEach((worm) => {
        if (!worm.alive) return;

        const alreadyRendered = remotePositions.some(
          (position) => position.user_id === worm.userId
        );

        if (alreadyRendered) return;

        drawWorm(
          ctx,
          worm,
          camera,
          width,
          height
        );
      });

      // Local player
      if (gameState.player.alive) {
        drawWorm(
          ctx,
          gameState.player,
          camera,
          width,
          height
        );
      }

      // Arena border indicator
      ctx.save();

      ctx.strokeStyle = "rgba(99,230,190,0.35)";
      ctx.lineWidth = 2;

      ctx.strokeRect(
        1,
        1,
        width - 2,
        height - 2
      );

      ctx.restore();

      animationRef.current =
        requestAnimationFrame(render);
    };

    render();

    // =========================================
    // CLEANUP
    // =========================================

    return () => {
      active = false;

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      remoteWormsRef.current = [];
    };
  }, [
    gameState,
    width,
    height,
    remotePositions,
  ]);

  return (
    <div
      className="game-arena-container"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background: "#090D18",
        touchAction: "none",
      }}
    >
      <canvas
        ref={canvasRef}
        className="game-arena-canvas"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          touchAction: "none",
        }}
      />
    </div>
  );
}