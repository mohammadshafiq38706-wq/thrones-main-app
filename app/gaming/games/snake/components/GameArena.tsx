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

type SmoothPlayer = {
  x: number;
  y: number;
  angle: number;

  targetX: number;
  targetY: number;
  targetAngle: number;

  alive: boolean;
  lastSeen: number;
};

export default function GameArena({
  gameState,
  width,
  height,
  remotePositions = [],
}: GameArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const gameStateRef = useRef(gameState);

  const remotePositionsRef = useRef(remotePositions);

  const smoothPlayersRef = useRef(
    new Map<string, SmoothPlayer>()
  );

  // Keep latest game state
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Keep latest multiplayer positions
  useEffect(() => {
    remotePositionsRef.current = remotePositions;
  }, [remotePositions]);

  // CANVAS RENDER ENGINE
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

    let animationFrame = 0;
    let previousTime = 0;

    const draw = (time: number) => {
      const deltaTime = previousTime
        ? Math.min(time - previousTime, 50)
        : 16;

      previousTime = time;

      const state = gameStateRef.current;

      if (!state) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      const camera = state.camera;

      // BACKGROUND
      ctx.fillStyle = "#090D18";

      ctx.fillRect(0, 0, width, height);

      // ARENA GRID
      const gridSize = 100 * camera.zoom;

      if (gridSize > 5) {
        const offsetX =
          ((-camera.x * camera.zoom + width / 2) %
            gridSize + gridSize) % gridSize;

        const offsetY =
          ((-camera.y * camera.zoom + height / 2) %
            gridSize + gridSize) % gridSize;

        ctx.save();

        ctx.beginPath();

        ctx.strokeStyle =
          "rgba(139,124,255,0.09)";

        ctx.lineWidth = 1;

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
      }

      // ARENA BOUNDARY
      const left =
        -camera.x * camera.zoom + width / 2;

      const top =
        -camera.y * camera.zoom + height / 2;

      const right =
        (state.arena.width - camera.x) *
          camera.zoom + width / 2;

      const bottom =
        (state.arena.height - camera.y) *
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

      // FOOD
      drawFoods(
        ctx,
        state.foods,
        camera,
        width,
        height
      );

      // REMOTE PLAYERS
      const incomingPlayers =
        remotePositionsRef.current;

      const activeIds = new Set<string>();

      const now = Date.now();

      const smoothing =
        1 - Math.exp(-deltaTime / 85);

      for (const position of incomingPlayers) {
        if (!position.user_id) continue;

        const id = position.user_id;

        activeIds.add(id);

        const targetAngle = Math.atan2(
          position.direction_y,
          position.direction_x
        );

        let smooth =
          smoothPlayersRef.current.get(id);

        if (!smooth) {
          smooth = {
            x: position.x,
            y: position.y,
            angle: targetAngle,

            targetX: position.x,
            targetY: position.y,
            targetAngle,

            alive: position.alive,
            lastSeen: now,
          };

          smoothPlayersRef.current.set(id, smooth);
        } else {
          smooth.targetX = position.x;
          smooth.targetY = position.y;
          smooth.targetAngle = targetAngle;

          smooth.alive = position.alive;
          smooth.lastSeen = now;
        }

        // POSITION INTERPOLATION
        smooth.x +=
          (smooth.targetX - smooth.x) * smoothing;

        smooth.y +=
          (smooth.targetY - smooth.y) * smoothing;

        // ANGLE INTERPOLATION
        let difference =
          smooth.targetAngle - smooth.angle;

        while (difference > Math.PI) {
          difference -= Math.PI * 2;
        }

        while (difference < -Math.PI) {
          difference += Math.PI * 2;
        }

        smooth.angle += difference * smoothing;
      }

      // REMOVE STALE PLAYERS
      for (const [id, player] of smoothPlayersRef.current) {
        if (
          !activeIds.has(id) &&
          now - player.lastSeen > 3000
        ) {
          smoothPlayersRef.current.delete(id);
        }
      }

      // DRAW REMOTE WORMS
      const template = state.player;

      for (const [id, smooth] of smoothPlayersRef.current) {
        if (!smooth.alive) continue;

        const segments = template.segments.map(
          (segment, index) => {
            const distance = index * 11;

            return {
              ...segment,

              x:
                smooth.x -
                Math.cos(smooth.angle) * distance,

              y:
                smooth.y -
                Math.sin(smooth.angle) * distance,
            };
          }
        );

        const remoteWorm: Worm = {
          ...template,

          id,
          userId: id,

          name: `Player ${id.slice(0, 5)}`,

          x: smooth.x,
          y: smooth.y,

          angle: smooth.angle,
          targetAngle: smooth.targetAngle,

          segments,

          alive: smooth.alive,
          boosting: false,

          score: 0,
          kills: 0,
        };

        drawWorm(
          ctx,
          remoteWorm,
          camera,
          width,
          height
        );
      }

      // DRAW LOCAL PLAYER
      drawWorm(
        ctx,
        state.player,
        camera,
        width,
        height
      );

      animationFrame =
        requestAnimationFrame(draw);
    };

    animationFrame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="thrones-game-canvas"
      aria-label="THRONES Worms Arena Game"
    />
  );
}