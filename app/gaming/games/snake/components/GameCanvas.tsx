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
};

export default function GameCanvas({
  paused,
  boost,
  direction,
  onScore,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const directionRef = useRef<Point>(direction);
  const boostRef = useRef(boost);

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
    const canvas = canvasRef.current;

    if (!canvas) return;

    const context = canvas.getContext("2d");

    if (!context) return;

    const state = createGameState();

    let animationFrame = 0;
    let previousTime = 0;
    let lastScoreUpdate = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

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

      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > 5) {
        mouseDirectionRef.current = {
          x: dx / distance,
          y: dy / distance,
        };
      }
    };

    canvas.addEventListener(
      "pointermove",
      handlePointerMove
    );

    const loop = (time: number) => {
      if (paused) {
        renderGame(canvas, context, state);

        animationFrame = requestAnimationFrame(loop);

        return;
      }

      const deltaTime = previousTime
        ? Math.min((time - previousTime) / 1000, 0.04)
        : 0.016;

      previousTime = time;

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
        deltaTime
      );

      renderGame(canvas, context, state);

      if (time - lastScoreUpdate > 100) {
        onScore(state.score, state.length);
        lastScoreUpdate = time;
      }

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrame);

      window.removeEventListener("resize", resize);

      canvas.removeEventListener(
        "pointermove",
        handlePointerMove
      );
    };
  }, [paused, onScore]);

  return (
    <canvas
      ref={canvasRef}
      className="worms-game-canvas"
    />
  );
}