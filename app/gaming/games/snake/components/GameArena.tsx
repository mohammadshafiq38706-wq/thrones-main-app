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

function normalizeAngle(angle: number) {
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

  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const gameStateRef =
    useRef(gameState);

  const remotePositionsRef =
    useRef(remotePositions);

  const smoothPlayersRef =
    useRef(new Map<string, SmoothPlayer>());

  // =====================================
  // LATEST GAME STATE
  // =====================================

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);


  // =====================================
  // LATEST REMOTE POSITIONS
  // =====================================

  useEffect(() => {
    remotePositionsRef.current = remotePositions;
  }, [remotePositions]);


  // =====================================
  // CANVAS RENDER ENGINE
  // =====================================

  useEffect(() => {

    const canvas = canvasRef.current;

    if (
      !canvas ||
      width <= 0 ||
      height <= 0
    ) {
      return;
    }

    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) return;

    // =================================
    // DEVICE PIXEL RATIO
    // =================================

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      GAME_CONFIG.performance.pixelRatioLimit
    );

    canvas.width = Math.round(
      width * pixelRatio
    );

    canvas.height = Math.round(
      height * pixelRatio
    );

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

    // =================================
    // RENDER VARIABLES
    // =================================

    let animationFrame = 0;

    let previousTime = 0;

    let active = true;

    const gridColor =
      "rgba(139,124,255,0.09)";

    const backgroundColor =
      GAME_CONFIG.colors.background;

    const boundaryColor =
      GAME_CONFIG.colors.purple;


    // =================================
    // DRAW BACKGROUND
    // =================================

    function drawBackground() {

      ctx.fillStyle = backgroundColor;

      ctx.fillRect(
        0,
        0,
        width,
        height
      );

    }


    // =================================
    // DRAW ARENA GRID
    // =================================

    function drawGrid(
      camera: GameState["camera"]
    ) {

      if (!GAME_CONFIG.rendering.showArenaGrid) {
        return;
      }

      const gridSize =
        100 * camera.zoom;

      if (gridSize < 5) return;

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

      ctx.save();

      ctx.beginPath();

      ctx.strokeStyle = gridColor;

      ctx.lineWidth = 1;

      const startX =
        (offsetX + gridSize) % gridSize;

      const startY =
        (offsetY + gridSize) % gridSize;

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


    // =================================
    // DRAW ARENA BOUNDARY
    // =================================

    function drawBoundary(
      state: GameState
    ) {

      if (
        !GAME_CONFIG.rendering.showArenaBoundary
      ) {
        return;
      }

      const camera = state.camera;

      const topLeft = worldToScreen(
        0,
        0,
        camera,
        width,
        height
      );

      const bottomRight = worldToScreen(
        state.arena.width,
        state.arena.height,
        camera,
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


    // =================================
    // UPDATE REMOTE PLAYER POSITIONS
    // =================================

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

        // Don't render the local player twice.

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

        } else {

          smooth.targetX = position.x;

          smooth.targetY = position.y;

          smooth.targetAngle = targetAngle;

          smooth.alive = position.alive;

          smooth.lastSeen = now;

        }

        // =============================
        // POSITION INTERPOLATION
        // =============================

        smooth.x +=
          (
            smooth.targetX - smooth.x
          ) * smoothing;

        smooth.y +=
          (
            smooth.targetY - smooth.y
          ) * smoothing;

        // =============================
        // ANGLE INTERPOLATION
        // =============================

        const difference = normalizeAngle(
          smooth.targetAngle - smooth.angle
        );

        smooth.angle = normalizeAngle(
          smooth.angle + difference * smoothing
        );

      }

      // =================================
      // REMOVE DISCONNECTED PLAYERS
      // =================================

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


    // =================================
    // DRAW REMOTE WORMS
    // =================================

    function drawRemotePlayers(
      state: GameState
    ) {

      const template = state.player;

      const camera = state.camera;

      const segmentSpacing =
        GAME_CONFIG.worm.segmentSpacing;

      for (
        const [id, smooth]
        of smoothPlayersRef.current
      ) {

        if (!smooth.alive) continue;

        // =================================
        // TEMPORARY VISUAL BODY
        // =================================

        // Current Supabase position payload
        // contains head position and direction,
        // not actual remote body segments.

        // This creates a visual trail only.
        // It is not authoritative body data.

        const segments = template.segments.map(
          (segment, index) => {

            const distance =
              index * segmentSpacing;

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

    }


    // =================================
    // DRAW LOCAL PLAYER
    // =================================

    function drawLocalPlayer(
      state: GameState
    ) {

      drawWorm(
        ctx,
        state.player,
        state.camera,
        width,
        height
      );

    }


    // =================================
    // MAIN RENDER LOOP
    // =================================

    function draw(time: number) {

      if (!active) return;

      const deltaTime = previousTime
        ? Math.min(
            time - previousTime,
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

      const camera = state.camera;

      // =================================
      // BACKGROUND
      // =================================

      drawBackground();

      // =================================
      // GRID
      // =================================

      drawGrid(camera);

      // =================================
      // BOUNDARY
      // =================================

      drawBoundary(state);

      // =================================
      // FOOD
      // =================================

      if (
        GAME_CONFIG.rendering.showFoodAnimations
      ) {

        drawFoods(
          ctx,
          state.foods,
          camera,
          width,
          height
        );

      }

      // =================================
      // REMOTE PLAYERS
      // =================================

      const now = Date.now();

      updateRemotePlayers(
        deltaTime,
        now,
        state.player.userId
      );

      drawRemotePlayers(state);

      // =================================
      // LOCAL PLAYER
      // =================================

      drawLocalPlayer(state);

      // =================================
      // NEXT FRAME
      // =================================

      animationFrame =
        requestAnimationFrame(draw);

    }


    // =====================================
    // START RENDERING
    // =====================================

    animationFrame =
      requestAnimationFrame(draw);


    // =====================================
    // CLEANUP
    // =====================================

    return () => {

      active = false;

      cancelAnimationFrame(animationFrame);

    };

  }, [width, height]);


  // =====================================
  // CANVAS
  // =====================================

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
      }}
    />

  );

}

// =====================================================
// END OF GAME ARENA
// =====================================================