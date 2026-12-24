"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  createGameState,
  updateGame,
} from "../engine/gameEngine";

import type { GameState } from "../config/gameTypes";

export interface LocalPlayerPosition {
  x: number;
  y: number;
  directionX: number;
  directionY: number;
  alive: boolean;
  cameraX: number;
  cameraY: number;
}

export default function useGameEngine(
  running: boolean,
  direction: number | null,
  boosting: boolean
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameState | null>(null);

  const directionRef = useRef(direction);
  const boostingRef = useRef(boosting);

  const [score, setScore] = useState(0);
  const [length, setLength] = useState(18);
  const [gameOver, setGameOver] = useState(false);

  const [position, setPosition] =
    useState<LocalPlayerPosition>({
      x: 2500,
      y: 2500,
      directionX: 1,
      directionY: 0,
      alive: true,
      cameraX: 2500,
      cameraY: 2500,
    });

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    boostingRef.current = boosting;
  }, [boosting]);

  const reset = useCallback(() => {
    gameRef.current = createGameState();

    setScore(0);
    setLength(18);
    setGameOver(false);

    setPosition({
      x: 2500,
      y: 2500,
      directionX: 1,
      directionY: 0,
      alive: true,
      cameraX: 2500,
      cameraY: 2500,
    });
  }, []);

  useEffect(() => {
    if (!running) return;

    // हर नए गेम पर नई GameState.
    gameRef.current = createGameState();

    setScore(0);
    setLength(18);
    setGameOver(false);

    let animationId = 0;
    let lastTime = 0;
    let lastStatsUpdate = 0;

    const canvas = canvasRef.current;

    if (!canvas) return;

    const context = canvas.getContext("2d");

    if (!context) return;

    function resize() {
      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      canvas!.width = window.innerWidth * pixelRatio;
      canvas!.height = window.innerHeight * pixelRatio;

      context!.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
      );
    }

    resize();

    window.addEventListener("resize", resize);

    function render(timestamp: number) {
      const state = gameRef.current;

      if (!state) return;

      const delta = lastTime
        ? Math.min(timestamp - lastTime, 40)
        : 16.67;

      lastTime = timestamp;

      updateGame(
        state,
        directionRef.current,
        boostingRef.current,
        delta
      );

      const width = window.innerWidth;
      const height = window.innerHeight;

      context!.clearRect(0, 0, width, height);

      context!.fillStyle = "#090D18";
      context!.fillRect(0, 0, width, height);

      const cameraX = state.camera.x - width / 2;
      const cameraY = state.camera.y - height / 2;

      context!.save();

      context!.translate(-cameraX, -cameraY);

      // Arena boundary

      context!.strokeStyle = "rgba(139,124,255,0.35)";
      context!.lineWidth = 12;

      context!.strokeRect(
        0,
        0,
        5000,
        5000
      );

      // Background

      const startX = Math.floor(cameraX / 80) * 80;
      const startY = Math.floor(cameraY / 80) * 80;

      context!.fillStyle = "rgba(139,124,255,0.2)";

      for (
        let x = startX;
        x < cameraX + width + 80;
        x += 80
      ) {
        for (
          let y = startY;
          y < cameraY + height + 80;
          y += 80
        ) {
          context!.beginPath();
          context!.arc(x, y, 1.5, 0, Math.PI * 2);
          context!.fill();
        }
      }

      // Food

      for (const food of state.foods) {
        context!.beginPath();

        context!.shadowBlur = 12;
        context!.shadowColor = food.color;

        context!.fillStyle = food.color;

        context!.arc(
          food.x,
          food.y,
          food.radius,
          0,
          Math.PI * 2
        );

        context!.fill();

        context!.shadowBlur = 0;
      }

      // Local Worm body

      const segments = state.worm.segments;

      for (let i = segments.length - 1; i >= 0; i--) {
        const segment = segments[i];

        const radius =
          state.worm.radius *
          (
            1 -
            Math.min(i / segments.length, 0.2) * 0.3
          );

        context!.beginPath();

        context!.fillStyle =
          i % 2 === 0 ? "#63E6BE" : "#48CDAA";

        context!.shadowBlur = 8;
        context!.shadowColor = "#63E6BE";

        context!.arc(
          segment.x,
          segment.y,
          radius,
          0,
          Math.PI * 2
        );

        context!.fill();
      }

      context!.shadowBlur = 0;

      // Local Worm head

      const worm = state.worm;

      context!.save();

      context!.translate(worm.x, worm.y);
      context!.rotate(worm.angle);

      context!.fillStyle = "#8B7CFF";

      context!.beginPath();
      context!.arc(
        0,
        0,
        worm.radius + 2,
        0,
        Math.PI * 2
      );
      context!.fill();

      context!.fillStyle = "#FFFFFF";

      context!.beginPath();
      context!.arc(6, -7, 4, 0, Math.PI * 2);
      context!.arc(6, 7, 4, 0, Math.PI * 2);
      context!.fill();

      context!.fillStyle = "#090D18";

      context!.beginPath();
      context!.arc(8, -7, 2, 0, Math.PI * 2);
      context!.arc(8, 7, 2, 0, Math.PI * 2);
      context!.fill();

      context!.restore();
      context!.restore();

      if (timestamp - lastStatsUpdate > 150) {
        setScore(state.score);
        setLength(state.worm.length);

        setPosition({
          x: worm.x,
          y: worm.y,
          directionX: Math.cos(worm.angle),
          directionY: Math.sin(worm.angle),
          alive: !state.gameOver,
          cameraX,
          cameraY,
        });

        lastStatsUpdate = timestamp;
      }

      if (state.gameOver) {
        setGameOver(true);

        setPosition((previous) => ({
          ...previous,
          alive: false,
        }));

        return;
      }

      animationId = requestAnimationFrame(render);
    }

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, [running]);

  return {
    canvasRef,
    score,
    length,
    gameOver,
    position,
    reset,
  };
}