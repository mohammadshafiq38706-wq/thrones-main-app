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
}: UseGameEngineOptions) {

  // =====================================
  // VIEWPORT
  // =====================================

  const [viewport, setViewport] = useState<Viewport>({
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

  const stateRef = useRef<GameState | null>(null);

  const inputRef = useRef<GameInput>({
    direction: null,
    boosting: false,
  });

  const frameRef = useRef<number | null>(null);

  const lastTimeRef = useRef(0);

  const lastRenderRef = useRef(0);

  const mountedRef = useRef(false);

  const startedRef = useRef(false);

  const resizeTimerRef = useRef<number | null>(null);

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

  // React state rendering frequency.
  // Gameplay calculations continue independently.

  const RENDER_INTERVAL = 1000 / 30;

  // =====================================
  // VIEWPORT SIZE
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
        }, 80);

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
  // INITIALIZE GAME
  // =====================================

  const startGame = useCallback(() => {

    if (
      viewport.width <= 0 ||
      viewport.height <= 0
    ) {
      return;
    }

    // Reset controls.

    inputRef.current = {
      direction: null,
      boosting: false,
    };

    // Create new game.

    const initialState = createGameState(
      userId,
      playerName,
      viewport.width,
      viewport.height,
      isMobile
    );

    // Store latest state.

    stateRef.current = initialState;

    setGameState(initialState);

    // Reset frame timing.

    lastTimeRef.current = 0;

    lastRenderRef.current = 0;

    startedRef.current = true;

    // Trigger a fresh game loop session.

    setGameSession((previous) => previous + 1);

  }, [
    userId,
    playerName,
    viewport.width,
    viewport.height,
    isMobile,
  ]);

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
        GAME_CONFIG.boost.enabled && boosting;

    },
    []
  );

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
  // TAB VISIBILITY
  // =====================================

  useEffect(() => {

    function handleVisibilityChange() {

      if (document.hidden) {

        clearInput();

        const current = stateRef.current;

        if (current?.status === "playing") {

          const next = pauseGame(current);

          stateRef.current = next;

          setGameState(next);

        }

        lastTimeRef.current = 0;

      } else {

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

    function loop(time: number) {

      if (!active || !mountedRef.current) {
        return;
      }

      const current = stateRef.current;

      if (!current) {
        return;
      }

      // =================================
      // PAUSED / GAME OVER
      // =================================

      if (current.status !== "playing") {

        lastTimeRef.current = 0;

        animationFrameId =
          requestAnimationFrame(loop);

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
      // UPDATE GAME ENGINE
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
      // REACT RENDER OPTIMIZATION
      // =================================

      const batterySaverEnabled =
        GAME_CONFIG.performance.enableMobileOptimization &&
        isMobile &&
        typeof navigator !== "undefined" &&
        navigator.getBattery === undefined
          ? false
          : false;

      const targetFPS = batterySaverEnabled
        ? BATTERY_SAVER_FPS
        : TARGET_FPS;

      const renderInterval = Math.max(
        RENDER_INTERVAL,
        1000 / targetFPS
      );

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

    animationFrameId =
      requestAnimationFrame(loop);

    frameRef.current = animationFrameId;

    // =====================================
    // CLEANUP
    // =====================================

    return () => {

      active = false;

      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }

      frameRef.current = null;

    };

  }, [
    gameSession,
    viewport.width,
    viewport.height,
    isMobile,
    MAX_DELTA_TIME,
    TARGET_FPS,
    BATTERY_SAVER_FPS,
    RENDER_INTERVAL,
    clearInput,
  ]);

  // =====================================
  // COMPONENT CLEANUP
  // =====================================

  useEffect(() => {

    return () => {

      mountedRef.current = false;

      startedRef.current = false;

      if (frameRef.current !== null) {

        cancelAnimationFrame(
          frameRef.current
        );

      }

      frameRef.current = null;

      stateRef.current = null;

    };

  }, []);

  // =====================================
  // RETURN GAME CONTROLS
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

  };

}

// =====================================================
// END OF GAME ENGINE HOOK
// =====================================================