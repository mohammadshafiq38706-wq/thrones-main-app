"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  GameInput,
  GameState,
} from "../config/gameTypes";

import {
  createGameState,
  updateGame,
  pauseGame,
  resumeGame,
} from "../engine/gameEngine";

type UseGameEngineOptions = {
  userId: string | null;
  playerName: string;
  isMobile: boolean;
};

export function useGameEngine({
  userId,
  playerName,
  isMobile,
}: UseGameEngineOptions) {
  const [viewport, setViewport] = useState({
    width: 0,
    height: 0,
  });

  const [gameState, setGameState] =
    useState<GameState | null>(null);

  const stateRef = useRef<GameState | null>(null);

  const inputRef = useRef<GameInput>({
    direction: null,
    boosting: false,
  });

  const frameRef = useRef<number | null>(null);

  const lastTimeRef = useRef(0);

  const startedRef = useRef(false);

  // =====================================
  // VIEWPORT SIZE
  // =====================================

  useEffect(() => {
    function resize() {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }

    resize();

    window.addEventListener("resize", resize);

    window.addEventListener(
      "orientationchange",
      resize
    );

    return () => {
      window.removeEventListener(
        "resize",
        resize
      );

      window.removeEventListener(
        "orientationchange",
        resize
      );
    };
  }, []);

  // =====================================
  // INITIALIZE GAME
  // =====================================

  const startGame = useCallback(() => {
    if (
      viewport.width <= 0 ||
      viewport.height <= 0
    ) {
      return;
    }

    const initialState = createGameState(
      userId,
      playerName,
      viewport.width,
      viewport.height,
      isMobile
    );

    stateRef.current = initialState;

    setGameState(initialState);

    lastTimeRef.current = 0;

    startedRef.current = true;
  }, [
    userId,
    playerName,
    viewport.width,
    viewport.height,
    isMobile,
  ]);

  // =====================================
  // INPUT
  // =====================================

  const setDirection = useCallback(
    (angle: number | null) => {
      inputRef.current = {
        ...inputRef.current,
        direction: angle,
      };
    },
    []
  );

  const setBoosting = useCallback(
    (boosting: boolean) => {
      inputRef.current = {
        ...inputRef.current,
        boosting,
      };
    },
    []
  );

  // =====================================
  // PAUSE / RESUME
  // =====================================

  const pause = useCallback(() => {
    const current = stateRef.current;

    if (!current) return;

    const next = pauseGame(current);

    stateRef.current = next;

    setGameState(next);
  }, []);

  const resume = useCallback(() => {
    const current = stateRef.current;

    if (!current) return;

    const next = resumeGame(current);

    stateRef.current = next;

    setGameState(next);

    lastTimeRef.current = 0;
  }, []);

  // =====================================
  // GAME LOOP
  // =====================================

  useEffect(() => {
    if (
      !startedRef.current ||
      !gameState ||
      viewport.width <= 0 ||
      viewport.height <= 0
    ) {
      return;
    }

    let active = true;

    let lastRender = 0;

    function loop(time: number) {
      if (!active) return;

      frameRef.current =
        requestAnimationFrame(loop);

      const current = stateRef.current;

      if (!current) return;

      if (current.status !== "playing") {
        lastTimeRef.current = time;
        return;
      }

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = time;
        return;
      }

      const deltaTime = Math.min(
        time - lastTimeRef.current,
        40
      );

      lastTimeRef.current = time;

      const next = updateGame(
        current,
        inputRef.current,
        deltaTime,
        viewport.width,
        viewport.height,
        isMobile
      );

      stateRef.current = next;

      // Limit React rendering to approximately 30 FPS.
      if (time - lastRender >= 33) {
        lastRender = time;

        setGameState(next);
      }
    }

    frameRef.current =
      requestAnimationFrame(loop);

    return () => {
      active = false;

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [
    gameState !== null,
    viewport.width,
    viewport.height,
    isMobile,
  ]);

  // =====================================
  // CLEANUP
  // =====================================

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  return {
    gameState,

    viewport,

    startGame,

    setDirection,

    setBoosting,

    pause,

    resume,
  };
}