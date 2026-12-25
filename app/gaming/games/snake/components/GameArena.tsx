"use client";

// =====================================================
// THRONES WORMS ARENA
// ADVANCED CANVAS GAME ARENA
// MIDNIGHT ROYAL EDITION
// =====================================================

import {
  useEffect,
  useRef,
} from "react";

import type {
  GameState,
  Worm,
} from "../config/gameTypes";

import {
  GAME_CONFIG,
} from "../config/gameConfig";

import type {
  WormPlayerPosition,
} from "../multiplayer/multiplayerTypes";

import { drawWorm } from "./WormRenderer";
import { drawFoods } from "./FoodRenderer";

// =====================================================
// PROPS
// =====================================================

type GameArenaProps = {
  gameState: GameState;
  width: number;
  height: number;
  remotePositions?: WormPlayerPosition[];
};

// =====================================================
// REMOTE PLAYER INTERPOLATION
// =====================================================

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

// =====================================================
// HELPERS
// =====================================================

function normalizeAngle(angle: number): number {
  while (angle > Math.PI) {
    angle -= Math.PI * 2;
  }

  while (angle < -Math.PI) {
    angle += Math.PI * 2;
  }

  return angle;
}

function worldToScreen(
  x: number,
  y: number,
  camera: GameState["camera"],
  width: number,
  height: number
) {
  return {
    x: (x - camera.x) * camera.zoom + width / 2,
    y: (y - camera.y) * camera.zoom + height / 2,
  };
}

// =====================================================
// COMPONENT
// =====================================================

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

  // ===================================================
  // LATEST STATE
  // ===================================================

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    remotePositionsRef.current = remotePositions;
  }, [remotePositions]);

  // ===================================================
  // CANVAS ENGINE
  // ===================================================

   const canvasElement = canvasRef.current;

if (!canvasElement || width <= 0 || height <= 0) {
  return;
}

// Guaranteed non-null canvas reference
const canvas: HTMLCanvasElement = canvasElement;

    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) {
      return;
    }

    // IMPORTANT:
    // Non-null context alias.
    // Prevents TypeScript nullable-context errors
    // inside nested functions and animation loops.

    const context: CanvasRenderingContext2D = ctx;

    let active = true;
    let animationFrame = 0;
    let previousTime = 0;

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      GAME_CONFIG.performance.pixelRatioLimit
    );

    // =================================================
    // CANVAS RESOLUTION
    // =================================================

    function resizeCanvas() {
      if (!active) return;

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      context.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
      );
    }

    resizeCanvas();

    // =================================================
    // COLORS
    // =================================================

    const backgroundColor =
      GAME_CONFIG.colors.background;

    const boundaryColor =
      GAME_CONFIG.colors.purple;

    const gridColor =
      "rgba(139,124,255,0.09)";

    // =================================================
    // BACKGROUND
    // =================================================

    function drawBackground() {
      context.fillStyle = backgroundColor;

      context.fillRect(
        0,
        0,
        width,
        height
      );
    }

    // =================================================
    // GRID
    // =================================================

    function drawGrid(camera: GameState["camera"]) {
      if (!GAME_CONFIG.rendering.showArenaGrid) {
        return;
      }

      const gridSize = Math.max(
        5,
        100 * camera.zoom
      );

      const offsetX =
        (-camera.x * camera.zoom + width / 2) % gridSize;

      const offsetY =
        (-camera.y * camera.zoom + height / 2) % gridSize;

      const startX =
        (offsetX + gridSize) % gridSize;

      const startY =
        (offsetY + gridSize) % gridSize;

      context.save();

      context.beginPath();

      context.strokeStyle = gridColor;
      context.lineWidth = 1;

      for (
        let x = startX;
        x < width;
        x += gridSize
      ) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }

      for (
        let y = startY;
        y < height;
        y += gridSize
      ) {
        context.moveTo(0, y);
        context.lineTo(width, y);
      }

      context.stroke();

      context.restore();
    }

    // =================================================
    // ARENA BOUNDARY
    // =================================================

    function drawBoundary(state: GameState) {
      if (!GAME_CONFIG.rendering.showArenaBoundary) {
        return;
      }

      const topLeft = worldToScreen(
        0,
        0,
        state.camera,
        width,
        height
      );

      const bottomRight = worldToScreen(
        state.arena.width,
        state.arena.height,
        state.camera,
        width,
        height
      );

      context.save();

      context.strokeStyle = boundaryColor;
      context.lineWidth = 4;

      context.shadowColor = boundaryColor;
      context.shadowBlur = 12;

      context.strokeRect(
        topLeft.x,
        topLeft.y,
        bottomRight.x - topLeft.x,
        bottomRight.y - topLeft.y
      );

      context.restore();
    }

    // =================================================
    // REMOTE PLAYER UPDATE
    // =================================================

    function updateRemotePlayers(
      deltaTime: number,
      now: number,
      localPlayerId: string | null
    ) {
      const incoming = remotePositionsRef.current;

      const activeIds = new Set<string>();

      const smoothing = Math.min(
        1,
        1 - Math.exp(-deltaTime / 85)
      );

      for (const position of incoming) {
        if (!position.user_id) continue;

        if (
          localPlayerId &&
          position.user_id === localPlayerId
        ) {
          continue;
        }

        const id = position.user_id;

        activeIds.add(id);

        const targetAngle = Math.atan2(
          position.direction_y,
          position.direction_x
        );

        let player = smoothPlayersRef.current.get(id);

        if (!player) {
          player = {
            x: position.x,
            y: position.y,
            angle: targetAngle,

            targetX: position.x,
            targetY: position.y,
            targetAngle,

            alive: position.alive,
            lastSeen: now,
          };

          smoothPlayersRef.current.set(id, player);

          continue;
        }

        player.targetX = position.x;
        player.targetY = position.y;
        player.targetAngle = targetAngle;

        player.alive = position.alive;
        player.lastSeen = now;

        player.x +=
          (player.targetX - player.x) * smoothing;

        player.y +=
          (player.targetY - player.y) * smoothing;

        const difference = normalizeAngle(
          player.targetAngle - player.angle
        );

        player.angle = normalizeAngle(
          player.angle + difference * smoothing
        );
      }

      // DISCONNECTED PLAYER CLEANUP

      const timeout =
        GAME_CONFIG.multiplayer.disconnectTimeout;

      for (const [id, player] of smoothPlayersRef.current) {
        if (
          !activeIds.has(id) &&
          now - player.lastSeen > timeout
        ) {
          smoothPlayersRef.current.delete(id);
        }
      }
    }

    // =================================================
    // REMOTE PLAYER RENDERING
    // =================================================

    function drawRemotePlayers(state: GameState) {
      const template = state.player;

      const segmentSpacing =
        GAME_CONFIG.worm.segmentSpacing;

      for (const [id, player] of smoothPlayersRef.current) {
        if (!player.alive) continue;

        // Backend currently synchronizes head position only.
        // Body is visually approximated.

        const segments = template.segments.map(
          (_, index) => {
            const distance = index * segmentSpacing;

            return {
              x:
                player.x -
                Math.cos(player.angle) * distance,

              y:
                player.y -
                Math.sin(player.angle) * distance,
            };
          }
        );

        const remoteWorm: Worm = {
          ...template,

          id,
          userId: id,

          name: `Player ${id.slice(0, 5)}`,

          x: player.x,
          y: player.y,

          angle: player.angle,
          targetAngle: player.targetAngle,

          segments,

          alive: player.alive,
          boosting: false,

          score: 0,
          kills: 0,
        };

        drawWorm(
          context,
          remoteWorm,
          state.camera,
          width,
          height
        );
      }
    }

    // =================================================
    // LOCAL PLAYER
    // =================================================

    function drawLocalPlayer(state: GameState) {
      if (!state.player.alive) return;

      drawWorm(
        context,
        state.player,
        state.camera,
        width,
        height
      );
    }

    // =================================================
    // MAIN RENDER LOOP
    // =================================================

    function draw(time: number) {
      if (!active) return;

      if (document.hidden) {
        animationFrame = 0;
        return;
      }

      const deltaTime = previousTime
        ? Math.min(
            Math.max(0, time - previousTime),
            GAME_CONFIG.performance.maximumDeltaTime
          )
        : 16;

      previousTime = time;

      const state = gameStateRef.current;

      if (!state) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      // RESET CANVAS TRANSFORM

      context.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
      );

      // BACKGROUND

      drawBackground();

      // GRID

      drawGrid(state.camera);

      // ARENA BORDER

      drawBoundary(state);

      // FOOD

      drawFoods(
        context,
        state.foods,
        state.camera,
        width,
        height
      );

      // REMOTE PLAYERS

      updateRemotePlayers(
        deltaTime,
        time,
        state.player.userId
      );

      drawRemotePlayers(state);

      // LOCAL PLAYER

      drawLocalPlayer(state);

      animationFrame = requestAnimationFrame(draw);
    }

    // =================================================
    // VISIBILITY HANDLING
    // =================================================

    function handleVisibilityChange() {
      if (document.hidden) {
        if (animationFrame) {
          cancelAnimationFrame(animationFrame);
        }

        animationFrame = 0;
        previousTime = 0;

        return;
      }

      if (active && !animationFrame) {
        previousTime = 0;
        animationFrame = requestAnimationFrame(draw);
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    // =================================================
    // START ENGINE
    // =================================================

    if (!document.hidden) {
      animationFrame = requestAnimationFrame(draw);
    }

    // =================================================
    // CLEANUP
    // =================================================

    return () => {
      active = false;

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }

      animationFrame = 0;
      previousTime = 0;
    };

  }, [width, height]);

  // ===================================================
  // CANVAS ELEMENT
  // ===================================================

  return (
    <canvas
      ref={canvasRef}
      className="thrones-game-canvas"
      aria-label="THRONES Worms Arena Game"
      role="img"
      style={{
        display: "block",
        width,
        height,
        maxWidth: "100%",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
    />
  );
}