"use client";

import { useEffect, useRef } from "react";

import {
  createGameState,
  updateGame,
  renderGame,
  type Point,
} from "../engine/gameEngine";

type Props = {
  paused: boolean;
  boost: boolean;
  direction: Point;
  onScore: (score: number, length: number) => void;
  onGameOver: (score: number) => void;
};

export default function GameCanvas({
  paused,
  boost,
  direction,
  onScore,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const directionRef = useRef(direction);
  const boostRef = useRef(boost);
  const pausedRef = useRef(paused);

  const scoreCallbackRef = useRef(onScore);
  const gameOverCallbackRef = useRef(onGameOver);

  const mouseDirectionRef = useRef<Point>({
    x: 1,
    y: 0,
  });

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    boostRef.current = boost;
  }, [boost]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    scoreCallbackRef.current = onScore;
    gameOverCallbackRef.current = onGameOver;
  }, [onScore, onGameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const state = createGameState();

    let animationFrame = 0;
    let previousTime = 0;
    let lastScoreUpdate = 0;
    let gameOverSent = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      const rect = canvas.getBoundingClientRect();

      const dx =
        event.clientX - (rect.left + rect.width / 2);

      const dy =
        event.clientY - (rect.top + rect.height / 2);

      const magnitude = Math.hypot(dx, dy);

      if (magnitude > 5) {
        mouseDirectionRef.current = {
          x: dx / magnitude,
          y: dy / magnitude,
        };
      }
    };

    canvas.addEventListener("pointermove", handlePointerMove);

    const loop = (time: number) => {
      const dt = previousTime
        ? Math.min((time - previousTime) / 1000, 0.04)
        : 0.016;

      previousTime = time;

      if (!pausedRef.current && !state.dead) {
        const joystick = directionRef.current;

        const joystickActive =
          Math.abs(joystick.x) > 0.05 ||
          Math.abs(joystick.y) > 0.05;

        const activeDirection = joystickActive
          ? joystick
          : mouseDirectionRef.current;

        updateGame(
          state,
          activeDirection,
          boostRef.current,
          dt
        );
      }

      renderGame(canvas, context, state);

      if (time - lastScoreUpdate > 100) {
        scoreCallbackRef.current(state.score, state.length);
        lastScoreUpdate = time;
      }

      if (state.dead && !gameOverSent) {
        gameOverSent = true;
        gameOverCallbackRef.current(state.score);
      }

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="worms-game-canvas"
    />
  );
}