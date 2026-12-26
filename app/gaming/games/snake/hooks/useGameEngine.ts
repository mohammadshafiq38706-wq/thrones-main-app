"use client";

// =====================================================
// THRONES WORMS ARENA
// ADVANCED GAME ENGINE HOOK
// MIDNIGHT ROYAL EDITION
// =====================================================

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
  GAME_CONFIG,
} from "../config/gameConfig";

import {
  createGameState,
  updateGame,
  pauseGame,
  resumeGame,
} from "../engine/gameEngine";

// =====================================================
// TYPES
// =====================================================

type UseGameEngineOptions = {
  userId: string | null;
  playerName: string;
  isMobile: boolean;
  batterySaver?: boolean;
};

type Viewport = {
  width: number;
  height: number;
};

// =====================================================
// HOOK
// =====================================================

export function useGameEngine({
  userId,
  playerName,
  isMobile,
  batterySaver = false,
}: UseGameEngineOptions) {

  // =====================================
  // VIEWPORT
  // =====================================

  const [viewport, setViewport] =
    useState<Viewport>({
      width: 0,
      height: 0,
    });

  // =====================================
  // GAME STATE
  // =====================================

  const [gameState, setGameState] =
    useState<GameState | null>(null);

  const [gameSession, setGameSession] =
    useState(0);

  // =====================================
  // REFERENCES
  // =====================================

  const stateRef =
    useRef<GameState | null>(null);

  const inputRef =
    useRef<GameInput>({
      direction: null,
      boosting: false,
    });

  const frameRef =
    useRef<number | null>(null);

  const lastTimeRef =
    useRef(0);

  const lastRenderRef =
    useRef(0);

  const mountedRef =
    useRef(false);

  const startedRef =
    useRef(false);

  const authoritativeRef = useRef(false);

  const resizeTimerRef =
    useRef<number | null>(null);

  // =====================================
  // PERFORMANCE SETTINGS
  // =====================================

  const MAX_DELTA_TIME =
    GAME_CONFIG.performance.maximumDeltaTime;

  const TARGET_FPS =
    GAME_CONFIG.performance.targetFPS;

  const BATTERY_SAVER_FPS =
    GAME_CONFIG.performance.batterySaverFPS;

  const PIXEL_RATIO_LIMIT =
    GAME_CONFIG.performance.pixelRatioLimit;

  // React rendering limit.
  const NORMAL_RENDER_FPS = 30;

  // =====================================
  // VIEWPORT MANAGEMENT
  // =====================================

  useEffect(() => {
    mountedRef.current = true;

    function updateViewport() {
      if (!mountedRef.current) return;

      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }

    function handleResize() {
      if (resizeTimerRef.current !== null) {
        window.clearTimeout(
          resizeTimerRef.current
        );
      }

      resizeTimerRef.current =
        window.setTimeout(() => {
          updateViewport();
        }, 100);
    }

    updateViewport();

    window.addEventListener(
      "resize",
      handleResize,
      { passive: true }
    );

    window.addEventListener(
      "orientationchange",
      handleResize,
      { passive: true }
    );

    return () => {
      mountedRef.current = false;

      window.removeEventListener(
        "resize",
        handleResize
      );

      window.removeEventListener(
        "orientationchange",
        handleResize
      );

      if (resizeTimerRef.current !== null) {
        window.clearTimeout(
          resizeTimerRef.current
        );

        resizeTimerRef.current = null;
      }
    };
  }, []);

  // =====================================
  // DEVICE PIXEL RATIO
  // =====================================

  const getPixelRatio = useCallback(() => {
    if (typeof window === "undefined") {
      return 1;
    }

    return Math.min(
      window.devicePixelRatio || 1,
      PIXEL_RATIO_LIMIT
    );
  }, [PIXEL_RATIO_LIMIT]);

  // =====================================
  // CLEAR INPUT
  // =====================================

  const clearInput = useCallback(() => {
    inputRef.current = {
      direction: null,
      boosting: false,
    };
  }, []);

  // =====================================
  // INITIALIZE GAME
  // =====================================

  const startGame = useCallback(() => {
    if (
      !mountedRef.current ||
      viewport.width <= 0 ||
      viewport.height <= 0
    ) {
      return;
    }

    // Reset input.
    clearInput();

    // Create new game state.
    const initialState = createGameState(
      userId,
      playerName,
      viewport.width,
      viewport.height,
      isMobile
    );

    // Save state.
    stateRef.current = initialState;

    setGameState(initialState);

    // Reset timing.
    lastTimeRef.current = 0;

    lastRenderRef.current = 0;

    startedRef.current = true;

    // Start a new animation session.
    setGameSession(
      previous => previous + 1
    );

  }, [
    userId,
    playerName,
    viewport.width,
    viewport.height,
    isMobile,
    clearInput,
  ]);

  const setAuthoritativeMode = useCallback((enabled: boolean) => {
    authoritativeRef.current = enabled;
    lastTimeRef.current = 0;
  }, []);

  const applyAuthoritativeState = useCallback((next: GameState) => {
    authoritativeRef.current = true;
    stateRef.current = next;
    if (mountedRef.current) setGameState(next);
  }, []);

  // =====================================
  // DIRECTION INPUT
  // =====================================

  const setDirection = useCallback(
    (angle: number | null) => {
      const current = stateRef.current;

      if (
        !current ||
        current.status !== "playing"
      ) {
        return;
      }

      if (
        angle !== null &&
        !Number.isFinite(angle)
      ) {
        return;
      }

      inputRef.current.direction = angle;
    },
    []
  );

  // =====================================
  // BOOST INPUT
  // =====================================

  const setBoosting = useCallback(
    (boosting: boolean) => {
      const current = stateRef.current;

      if (
        !current ||
        current.status !== "playing"
      ) {
        inputRef.current.boosting = false;
        return;
      }

      inputRef.current.boosting =
        GAME_CONFIG.boost.enabled &&
        boosting;
    },
    []
  );

  // =====================================
  // PAUSE GAME
  // =====================================

  const pause = useCallback(() => {
    const current = stateRef.current;

    if (
      !current ||
      current.status !== "playing"
    ) {
      return;
    }

    clearInput();

    const next = pauseGame(current);

    stateRef.current = next;

    setGameState(next);

    lastTimeRef.current = 0;
    lastRenderRef.current = 0;
  }, [clearInput]);

  // =====================================
  // RESUME GAME
  // =====================================

  const resume = useCallback(() => {
    const current = stateRef.current;

    if (
      !current ||
      current.status !== "paused"
    ) {
      return;
    }

    const next = resumeGame(current);

    stateRef.current = next;

    setGameState(next);

    lastTimeRef.current = 0;
    lastRenderRef.current = 0;
  }, []);

  // =====================================
  // VISIBILITY MANAGEMENT
  // =====================================

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.hidden) {
        clearInput();

        const current = stateRef.current;

        if (current?.status === "playing") {
          const next = pauseGame(current);

          stateRef.current = next;

          if (mountedRef.current) {
            setGameState(next);
          }
        }

        lastTimeRef.current = 0;
        lastRenderRef.current = 0;
      } else {
        // Do not automatically resume.
        // Player must manually resume.
        lastTimeRef.current = 0;
        lastRenderRef.current = 0;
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
  }, [clearInput]);

  // =====================================
  // GAME LOOP
  // =====================================

  useEffect(() => {
    if (
      !startedRef.current ||
      gameSession === 0 ||
      viewport.width <= 0 ||
      viewport.height <= 0
    ) {
      return;
    }

    let active = true;

    let animationFrameId: number | null = null;

    // ===================================
    // FRAME LOOP
    // ===================================

    function loop(time: number) {
      if (
        !active ||
        !mountedRef.current
      ) {
        return;
      }

      const current = stateRef.current;

      if (!current) {
        return;
      }

      // =================================
      // STOP GAME UPDATES WHEN INACTIVE
      // =================================

      if (
        current.status !== "playing" ||
        current.gameOver
      ) {
        lastTimeRef.current = 0;

        // Keep lightweight RAF polling so
        // manual resume can continue the game.
        animationFrameId =
          requestAnimationFrame(loop);

        frameRef.current = animationFrameId;

        return;
      }

      // In contest mode, the Arena Server owns all movement,
      // collisions, food, and score. The browser only renders snapshots.
      if (authoritativeRef.current) {
        animationFrameId = requestAnimationFrame(loop);
        frameRef.current = animationFrameId;
        return;
      }

      // =================================
      // FIRST FRAME
      // =================================

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = time;

        animationFrameId =
          requestAnimationFrame(loop);

        frameRef.current = animationFrameId;

        return;
      }

      // =================================
      // DELTA TIME
      // =================================

      const rawDelta =
        time - lastTimeRef.current;

      const deltaTime = Math.min(
        Math.max(rawDelta, 0),
        MAX_DELTA_TIME
      );

      lastTimeRef.current = time;

      // =================================
      // UPDATE ENGINE
      // =================================

      const next = updateGame(
        current,
        inputRef.current,
        deltaTime,
        viewport.width,
        viewport.height,
        isMobile
      );

      stateRef.current = next;

      // =================================
      // GAME OVER
      // =================================

      if (
        next.status !== "playing" ||
        next.gameOver
      ) {
        clearInput();
      }

      // =================================
      // RENDER FREQUENCY
      // =================================

      const selectedFPS =
        batterySaver && isMobile
          ? BATTERY_SAVER_FPS
          : TARGET_FPS;

      const renderFPS = Math.min(
        NORMAL_RENDER_FPS,
        Math.max(1, selectedFPS)
      );

      const renderInterval =
        1000 / renderFPS;

      if (
        time - lastRenderRef.current >=
        renderInterval
      ) {
        lastRenderRef.current = time;

        if (mountedRef.current) {
          setGameState(next);
        }
      }

      // =================================
      // NEXT FRAME
      // =================================

      animationFrameId =
        requestAnimationFrame(loop);

      frameRef.current = animationFrameId;
    }

    // =====================================
    // START LOOP
    // =====================================

    animationFrameId =
      requestAnimationFrame(loop);

    frameRef.current = animationFrameId;

    // =====================================
    // CLEANUP
    // =====================================

    return () => {
      active = false;

      if (animationFrameId !== null) {
        cancelAnimationFrame(
          animationFrameId
        );
      }

      if (frameRef.current !== null) {
        cancelAnimationFrame(
          frameRef.current
        );
      }

      frameRef.current = null;
    };

  }, [
    gameSession,
    viewport.width,
    viewport.height,
    isMobile,
    batterySaver,
    MAX_DELTA_TIME,
    TARGET_FPS,
    BATTERY_SAVER_FPS,
    clearInput,
  ]);

  // =====================================
  // FINAL CLEANUP
  // =====================================

  useEffect(() => {
    return () => {
      startedRef.current = false;

      clearInput();

      if (frameRef.current !== null) {
        cancelAnimationFrame(
          frameRef.current
        );
      }

      frameRef.current = null;

      stateRef.current = null;

      lastTimeRef.current = 0;
      lastRenderRef.current = 0;
    };
  }, [clearInput]);

  // =====================================
  // RETURN
  // =====================================

  return {
    gameState,

    viewport,

    startGame,

    setDirection,

    setBoosting,

    clearInput,

    pause,

    resume,

    getPixelRatio,
    setAuthoritativeMode,
    applyAuthoritativeState,
  };
}

// =====================================================
// END OF THRONES GAME ENGINE HOOK
// =====================================================