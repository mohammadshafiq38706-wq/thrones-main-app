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

  const lastRenderRef = useRef(0);

  const startedRef = useRef(false);

  const mountedRef = useRef(true);

  // =====================================
  // VIEWPORT SIZE
  // =====================================

  useEffect(() => {
    let resizeTimer: number | undefined;

    function resize() {
      window.clearTimeout(resizeTimer);

      resizeTimer = window.setTimeout(() => {
        if (!mountedRef.current) return;

        setViewport({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      }, 80);
    }

    resize();

    window.addEventListener("resize", resize);

    window.addEventListener(
      "orientationchange",
      resize
    );

    return () => {
      window.clearTimeout(resizeTimer);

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

    inputRef.current = {
      direction: null,
      boosting: false,
    };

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
    lastRenderRef.current = 0;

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
      const current = stateRef.current;

      if (!current || current.status !== "playing") {
        return;
      }

      inputRef.current.direction = angle;
    },
    []
  );

  const setBoosting = useCallback(
    (boosting: boolean) => {
      const current = stateRef.current;

      if (!current || current.status !== "playing") {
        inputRef.current.boosting = false;
        return;
      }

      inputRef.current.boosting = boosting;
    },
    []
  );

  // =====================================
  // PAUSE
  // =====================================

  const pause = useCallback(() => {
    const current = stateRef.current;

    if (!current || current.status !== "playing") {
      return;
    }

    inputRef.current.boosting = false;

    const next = pauseGame(current);

    stateRef.current = next;

    setGameState(next);

    lastTimeRef.current = 0;
  }, []);

  // =====================================
  // RESUME
  // =====================================

  const resume = useCallback(() => {
    const current = stateRef.current;

    if (!current || current.status !== "paused") {
      return;
    }

    const next = resumeGame(current);

    stateRef.current = next;

    setGameState(next);

    lastTimeRef.current = 0;
  }, []);

  // =====================================
  // TAB VISIBILITY
  // =====================================

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.hidden) {
        inputRef.current.boosting = false;

        const current = stateRef.current;

        if (current?.status === "playing") {
          const next = pauseGame(current);

          stateRef.current = next;

          setGameState(next);
        }

        lastTimeRef.current = 0;
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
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

    function loop(time: number) {
      if (!active) return;

      const current = stateRef.current;

      if (!current) return;

      // Stop gameplay updates while paused/game over.
      if (current.status !== "playing") {
        lastTimeRef.current = 0;

        frameRef.current =
          requestAnimationFrame(loop);

        return;
      }

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = time;

        frameRef.current =
          requestAnimationFrame(loop);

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

      // Game Over: clear active input.
      if (next.status !== "playing") {
        inputRef.current = {
          direction: null,
          boosting: false,
        };
      }

      // Approximately 30 FPS React updates.
      if (time - lastRenderRef.current >= 33) {
        lastRenderRef.current = time;

        if (mountedRef.current) {
          setGameState(next);
        }
      }

      frameRef.current =
        requestAnimationFrame(loop);
    }

    frameRef.current =
      requestAnimationFrame(loop);

    return () => {
      active = false;

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }

      frameRef.current = null;
    };
  }, [
    gameState !== null,
    viewport.width,
    viewport.height,
    isMobile,
  ]);

  // =====================================
  // MOUNT / UNMOUNT
  // =====================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }

      frameRef.current = null;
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