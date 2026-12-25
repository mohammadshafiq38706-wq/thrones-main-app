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
// REMOTE PLAYER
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
    x:
      (x - camera.x) * camera.zoom +
      width / 2,

    y:
      (y - camera.y) * camera.zoom +
      height / 2,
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
  // LATEST GAME STATE
  // ===================================================

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // ===================================================
  // LATEST REMOTE POSITIONS
  // ===================================================

  useEffect(() => {
    remotePositionsRef.current = remotePositions;
  }, [remotePositions]);

  // ===================================================
  // CANVAS ENGINE
  // ===================================================

  useEffect(() => {
    const activeCanvas = canvasRef.current;

    if (
      !activeCanvas ||
      width <= 0 ||
      height <= 0
    ) {
      return;
    }

    const ctx = activeCanvas.getContext("2d", {
  alpha: false,
  desynchronized: true,
}) as CanvasRenderingContext2D | null;

if (!ctx) return;

const drawingContext: CanvasRenderingContext2D = ctx;


    let active = true;

    let animationFrame = 0;

    let previousTime = 0;

    // =================================================
    // CANVAS RESOLUTION
    // =================================================

    function resizeCanvas() {
      if (!active) return;

      const currentCanvas = canvasRef.current;

      if (!currentCanvas) return;

      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        GAME_CONFIG.performance.pixelRatioLimit
      );

      currentCanvas.width = Math.round(
        width * pixelRatio
      );

      currentCanvas.height = Math.round(
        height * pixelRatio
      );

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
      ctx.fillStyle = backgroundColor;

      ctx.fillRect(
        0,
        0,
        width,
        height
      );
    }

    // =================================================
    // GRID
    // =================================================

    function drawGrid(
      camera: GameState["camera"]
    ) {
      if (
        !GAME_CONFIG.rendering.showArenaGrid
      ) {
        return;
      }

      const gridSize = Math.max(
        5,
        100 * camera.zoom
      );

      const offsetX =
        (
          -camera.x * camera.zoom +
          width / 2
        ) % gridSize;

      const offsetY =
        (
          -camera.y * camera.zoom +
          height / 2
        ) % gridSize;

      const startX =
        (offsetX + gridSize) % gridSize;

      const startY =
        (offsetY + gridSize) % gridSize;

      ctx.save();

      ctx.beginPath();

      ctx.strokeStyle = gridColor;

      ctx.lineWidth = 1;

      for (
        let x = startX;
        x < width;
        x += gridSize
      ) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }

      for (
        let y = startY;
        y < height;
        y += gridSize
      ) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }

      ctx.stroke();

      ctx.restore();
    }

    // =================================================
    // ARENA BOUNDARY
    // =================================================

    function drawBoundary(
      state: GameState
    ) {
      if (
        !GAME_CONFIG.rendering.showArenaBoundary
      ) {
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

      ctx.save();

      ctx.strokeStyle = boundaryColor;

      ctx.lineWidth = 4;

      ctx.shadowColor = boundaryColor;

      ctx.shadowBlur = 12;

      ctx.strokeRect(
        topLeft.x,
        topLeft.y,
        bottomRight.x - topLeft.x,
        bottomRight.y - topLeft.y
      );

      ctx.restore();
    }

    // =================================================
    // UPDATE REMOTE PLAYERS
    // =================================================

    function updateRemotePlayers(
      deltaTime: number,
      now: number,
      localPlayerId: string | null
    ) {
      const incoming =
        remotePositionsRef.current;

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

        let smooth =
          smoothPlayersRef.current.get(id);

        // -------------------------------------------
        // NEW PLAYER
        // -------------------------------------------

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

          smoothPlayersRef.current.set(
            id,
            smooth
          );

          continue;
        }

        // -------------------------------------------
        // UPDATE TARGET
        // -------------------------------------------

        smooth.targetX = position.x;

        smooth.targetY = position.y;

        smooth.targetAngle = targetAngle;

        smooth.alive = position.alive;

        smooth.lastSeen = now;

        // -------------------------------------------
        // POSITION INTERPOLATION
        // -------------------------------------------

        smooth.x +=
          (smooth.targetX - smooth.x) *
          smoothing;

        smooth.y +=
          (smooth.targetY - smooth.y) *
          smoothing;

        // -------------------------------------------
        // ANGLE INTERPOLATION
        // -------------------------------------------

        const difference = normalizeAngle(
          smooth.targetAngle - smooth.angle
        );

        smooth.angle = normalizeAngle(
          smooth.angle +
          difference * smoothing
        );
      }

      // ---------------------------------------------
      // DISCONNECTED PLAYER CLEANUP
      // ---------------------------------------------

      const timeout =
        GAME_CONFIG.multiplayer.disconnectTimeout;

      for (
        const [id, player]
        of smoothPlayersRef.current
      ) {
        if (
          !activeIds.has(id) &&
          now - player.lastSeen > timeout
        ) {
          smoothPlayersRef.current.delete(id);
        }
      }
    }

    // =================================================
    // DRAW REMOTE PLAYERS
    // =================================================

    function drawRemotePlayers(
      state: GameState
    ) {
      const template = state.player;

      const segmentSpacing =
        GAME_CONFIG.worm.segmentSpacing;

      for (
        const [id, smooth]
        of smoothPlayersRef.current
      ) {
        if (!smooth.alive) continue;

        // -------------------------------------------
        // APPROXIMATE REMOTE BODY
        // -------------------------------------------

        // Current Supabase position payload contains
        // head position and direction only.
        //
        // Actual remote body segments require
        // synchronized multiplayer body state.

        const segments = template.segments.map(
          (_, index) => {
            const distance =
              index * segmentSpacing;

            return {
              x:
                smooth.x -
                Math.cos(smooth.angle) *
                distance,

              y:
                smooth.y -
                Math.sin(smooth.angle) *
                distance,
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
          state.camera,
          width,
          height
        );
      }
    }

    // =================================================
    // DRAW LOCAL PLAYER
    // =================================================

    function drawLocalPlayer(
      state: GameState
    ) {
      if (!state.player.alive) return;

      drawWorm(
        ctx,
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

      // ---------------------------------------------
      // DELTA TIME
      // ---------------------------------------------

      const deltaTime = previousTime
        ? Math.min(
            Math.max(0, time - previousTime),
            GAME_CONFIG.performance.maximumDeltaTime
          )
        : 16;

      previousTime = time;

      const state = gameStateRef.current;

      if (!state) {
        animationFrame =
          requestAnimationFrame(draw);

        return;
      }

      // ---------------------------------------------
      // RESET TRANSFORM
      // ---------------------------------------------

      const currentCanvas = canvasRef.current;

      if (!currentCanvas) return;

      const pixelRatio =
        currentCanvas.width / width;

      ctx.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
      );

      // ---------------------------------------------
      // BACKGROUND
      // ---------------------------------------------

      drawBackground();

      // ---------------------------------------------
      // GRID
      // ---------------------------------------------

      drawGrid(state.camera);

      // ---------------------------------------------
      // BOUNDARY
      // ---------------------------------------------

      drawBoundary(state);

      // ---------------------------------------------
      // FOOD
      // ---------------------------------------------

      drawFoods(
        ctx,
        state.foods,
        state.camera,
        width,
        height
      );

      // ---------------------------------------------
      // REMOTE PLAYERS
      // ---------------------------------------------

      updateRemotePlayers(
        deltaTime,
        time,
        state.player.userId
      );

      drawRemotePlayers(state);

      // ---------------------------------------------
      // LOCAL PLAYER
      // ---------------------------------------------

      drawLocalPlayer(state);

      // ---------------------------------------------
      // NEXT FRAME
      // ---------------------------------------------

      animationFrame =
        requestAnimationFrame(draw);
    }

    // =================================================
    // VISIBILITY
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

        animationFrame =
          requestAnimationFrame(draw);
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    // =================================================
    // START
    // =================================================

    animationFrame =
      requestAnimationFrame(draw);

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
  // CANVAS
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

// =====================================================
// END OF GAME ARENA
// =====================================================