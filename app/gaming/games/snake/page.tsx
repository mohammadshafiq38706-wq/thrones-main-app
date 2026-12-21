"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import BottomNavigation from "../../../components/BottomNavigation";
import {
  BOARD_SIZE,
  DOWN,
  LEFT,
  RIGHT,
  UP,
  createGame,
  enqueueDirection,
  levelForScore,
  speedForScore,
  speedLabel,
  stepGame,
  type Direction,
  type GameState,
} from "./snake-engine";
import "./snake.css";

type GameStatus = "ready" | "playing" | "paused" | "over" | "won";
type Sfx = "start" | "eat" | "over";

const CELL_SIZE = 20;
const LOGICAL_SIZE = BOARD_SIZE * CELL_SIZE;
const SWIPE_DISTANCE = 18; // px a finger must travel before it counts as a turn

const BEST_KEY = "thrones_snake_best";
const SOUND_KEY = "thrones_snake_sound";

const KEY_TO_DIRECTION: Record<string, Direction> = {
  arrowup: UP,
  w: UP,
  arrowdown: DOWN,
  s: DOWN,
  arrowleft: LEFT,
  a: LEFT,
  arrowright: RIGHT,
  d: RIGHT,
};

// Shown on the first screen. The engine never mutates state, so sharing it is safe.
const PREVIEW_GAME: GameState = createGame(() => 0.75);

const SR_ONLY: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
};

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

// localStorage can throw (private mode, blocked storage), so never call it bare.
function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore: the game still works without saving */
  }
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** Short synthesized sounds, no audio files. Created on first use (needs a user gesture). */
function useSound(enabled: boolean) {
  const audioRef = useRef<AudioContext | null>(null);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    return () => {
      void audioRef.current?.close();
      audioRef.current = null;
    };
  }, []);

  return useCallback((kind: Sfx) => {
    if (!enabledRef.current) return;

    try {
      const Ctor =
        window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!Ctor) return;

      const audio = audioRef.current ?? (audioRef.current = new Ctor());
      if (audio.state === "suspended") void audio.resume();

      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();

      const tones: Record<Sfx, [type: OscillatorType, from: number, to: number, length: number, volume: number]> = {
        start: ["triangle", 440, 660, 0.14, 0.07],
        eat: ["triangle", 620, 920, 0.09, 0.08],
        over: ["sawtooth", 320, 90, 0.45, 0.07],
      };
      const [type, from, to, length, volume] = tones[kind];

      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + length);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + length + 0.02);
    } catch {
      /* audio is optional */
    }
  }, []);
}

/** Rounded rectangle path that also works on browsers without ctx.roundRect. */
function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();

  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
    return;
  }

  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Board colors. They come from the CSS variables in snake.css, so the canvas always matches the page. */
type Theme = {
  board: string;
  tile: string;
  food: string;
  head: string;
  body: string;
  glow: string;
};

const DEFAULT_THEME: Theme = {
  board: "#09090d",
  tile: "rgba(212,175,55,0.045)",
  food: "#ff5c7a",
  head: "#63e6be",
  body: "#36bfa0",
  glow: "#63e6be",
};

function readTheme(element: HTMLElement): Theme {
  const css = window.getComputedStyle(element);
  const get = (name: string, fallback: string) =>
    css.getPropertyValue(name).trim() || fallback;

  return {
    board: get("--snake-board", DEFAULT_THEME.board),
    tile: get("--snake-tile", DEFAULT_THEME.tile),
    food: get("--snake-food", DEFAULT_THEME.food),
    head: get("--snake-head", DEFAULT_THEME.head),
    body: get("--snake-body", DEFAULT_THEME.body),
    glow: get("--snake-glow", DEFAULT_THEME.glow),
  };
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  game: GameState,
  time: number,
  theme: Theme
) {
  const size = game.size * CELL_SIZE;

  // Board with a very light checker pattern.
  ctx.fillStyle = theme.board;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = theme.tile;
  for (let y = 0; y < game.size; y++) {
    for (let x = 0; x < game.size; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      }
    }
  }

  // Food: gently pulsing glow.
  if (game.food) {
    const pulse = 1 + Math.sin(time / 220) * 0.12;

    ctx.save();
    ctx.fillStyle = theme.food;
    ctx.shadowColor = theme.food;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(
      game.food.x * CELL_SIZE + CELL_SIZE / 2,
      game.food.y * CELL_SIZE + CELL_SIZE / 2,
      6.5 * pulse,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Snake: the body fades slightly towards the tail.
  const padding = 2;
  const last = Math.max(1, game.snake.length - 1);

  for (let i = game.snake.length - 1; i >= 0; i--) {
    const part = game.snake[i];
    const fade = 1 - (i / last) * 0.45;

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = i === 0 ? theme.head : theme.body;
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = i === 0 ? 12 : 3;

    roundedRect(
      ctx,
      part.x * CELL_SIZE + padding,
      part.y * CELL_SIZE + padding,
      CELL_SIZE - padding * 2,
      CELL_SIZE - padding * 2,
      i === 0 ? 6 : 5
    );
    ctx.fill();
    ctx.restore();
  }

  // Eyes look in the direction of travel.
  const head = game.snake[0];
  const cx = head.x * CELL_SIZE + CELL_SIZE / 2;
  const cy = head.y * CELL_SIZE + CELL_SIZE / 2;
  const { x: fx, y: fy } = game.direction;

  ctx.fillStyle = theme.board;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + fx * 3 + -fy * 3.6 * side, cy + fy * 3 + fx * 3.6 * side, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function SnakeArenaPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const themeRef = useRef<Theme>(DEFAULT_THEME);

  // The game state lives in a ref: it changes many times a second and React
  // does not need to re-render for each step. Only score and status are React state.
  const gameRef = useRef<GameState>(PREVIEW_GAME);
  const statusRef = useRef<GameStatus>("ready");
  const bestRef = useRef(0);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);
  const levelTimer = useRef<number | undefined>(undefined);

  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [levelUp, setLevelUp] = useState<number | null>(null);

  const playSound = useSound(soundEnabled);

  const level = levelForScore(score);
  const stepMs = speedForScore(score);

  const changeStatus = useCallback((next: GameStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  /* ---------- Saved settings ---------- */

  useEffect(() => {
    const best = Number(readStorage(BEST_KEY));
    if (Number.isFinite(best) && best > 0) {
      bestRef.current = best;
      setBestScore(best);
    }

    if (readStorage(SOUND_KEY) === "off") setSoundEnabled(false);

    return () => window.clearTimeout(levelTimer.current);
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    writeStorage(SOUND_KEY, next ? "on" : "off");
  };

  /* ---------- Drawing ---------- */

  const paint = useCallback((time: number = performance.now()) => {
    const ctx = ctxRef.current;
    if (ctx) drawBoard(ctx, gameRef.current, time, themeRef.current);
  }, []);

  // Sharp canvas on high density screens.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(LOGICAL_SIZE * ratio);
    canvas.height = Math.round(LOGICAL_SIZE * ratio);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctxRef.current = ctx;
    themeRef.current = readTheme(canvas);
    paint();
  }, [paint]);

  // Repaint whenever the status changes while the loop is not running.
  useEffect(() => {
    if (status !== "playing") paint();
  }, [status, paint]);

  /* ---------- Game flow ---------- */

  const finishGame = useCallback(
    (result: "over" | "won", finalScore: number) => {
      changeStatus(result);
      playSound("over");

      if (finalScore > bestRef.current) {
        bestRef.current = finalScore;
        setBestScore(finalScore);
        setIsNewBest(true);
        writeStorage(BEST_KEY, String(finalScore));
      }
    },
    [changeStatus, playSound]
  );

  const startGame = useCallback(() => {
    gameRef.current = createGame();
    setScore(0);
    setIsNewBest(false);
    setLevelUp(null);
    changeStatus("playing");
    playSound("start");
  }, [changeStatus, playSound]);

  const pauseGame = useCallback(() => {
    if (statusRef.current === "playing") changeStatus("paused");
  }, [changeStatus]);

  const resumeGame = useCallback(() => {
    if (statusRef.current === "paused") changeStatus("playing");
  }, [changeStatus]);

  const togglePause = () => {
    if (statusRef.current === "playing") pauseGame();
    else resumeGame();
  };

  const steer = useCallback((direction: Direction) => {
    if (statusRef.current !== "playing") return;
    gameRef.current = enqueueDirection(gameRef.current, direction);
  }, []);

  // Game loop: fixed time step, so the speed does not depend on the screen refresh rate.
  useEffect(() => {
    if (status !== "playing") return;

    let frame = 0;
    let previous = performance.now();
    let pending = 0;

    const tick = (now: number) => {
      // Clamp so a long freeze does not make the snake race ahead.
      pending += Math.min(now - previous, 250);
      previous = now;

      let game = gameRef.current;

      while (pending >= speedForScore(game.score)) {
        pending -= speedForScore(game.score);

        const before = game.score;
        const result = stepGame(game);
        game = result.state;
        gameRef.current = game;

        if (result.event === "ate" || result.event === "won") {
          setScore(game.score);
          playSound("eat");

          const reached = levelForScore(game.score);
          if (reached > levelForScore(before)) {
            setLevelUp(reached);
            window.clearTimeout(levelTimer.current);
            levelTimer.current = window.setTimeout(() => setLevelUp(null), 1400);
          }
        }

        if (result.event === "died" || result.event === "won") {
          paint(now);
          finishGame(result.event === "won" ? "won" : "over", game.score);
          return; // loop ends: no new frame is requested
        }
      }

      paint(now);
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [status, paint, playSound, finishGame]);

  // Pause automatically when the player leaves the tab or window.
  useEffect(() => {
    const onHidden = () => {
      if (document.hidden) pauseGame();
    };

    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("blur", pauseGame);

    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", pauseGame);
    };
  }, [pauseGame]);

  /* ---------- Keyboard ---------- */

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toLowerCase();
      const direction = KEY_TO_DIRECTION[key];

      if (direction) {
        event.preventDefault();
        steer(direction);
        return;
      }

      // Space and Enter on a focused button belong to that button.
      const onButton =
        event.target instanceof HTMLElement && event.target.closest("button");
      if (onButton && (key === " " || key === "enter")) return;

      const current = statusRef.current;

      if (key === " " || key === "p" || key === "escape") {
        event.preventDefault();

        if (current === "playing") pauseGame();
        else if (current === "paused") resumeGame();
        else if (key === " ") startGame(); // ready, over or won
        return;
      }

      if (key === "enter" && current !== "playing" && current !== "paused") {
        event.preventDefault();
        startGame();
        return;
      }

      // R restarts from the pause or end screen, never in the middle of a run.
      if (key === "r" && current !== "ready" && current !== "playing") {
        event.preventDefault();
        startGame();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [steer, pauseGame, resumeGame, startGame]);

  /* ---------- Touch swipe ---------- */

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    touchOrigin.current = { x: touch.clientX, y: touch.clientY };
  };

  // Turn as soon as the finger has moved far enough, then measure the next swipe from there.
  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const origin = touchOrigin.current;
    if (!origin) return;

    const touch = event.touches[0];
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) return;

    steer(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0 ? RIGHT : LEFT
        : dy > 0 ? DOWN : UP
    );

    touchOrigin.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = () => {
    touchOrigin.current = null;
  };

  /* ---------- Render ---------- */

  const statusMessage =
    status === "playing"
      ? ""
      : status === "paused"
        ? "Game paused"
        : status === "over"
          ? `Game over. Score ${score}.`
          : status === "won"
            ? `You filled the arena. Score ${score}.`
            : "Ready to play";

  const dpad = (direction: Direction, label: string, symbol: string) => (
    <button
      type="button"
      onPointerDown={() => steer(direction)}
      onClick={() => steer(direction)}
      aria-label={label}
    >
      {symbol}
    </button>
  );

  return (
    <main className="snake-page">

      {/* HEADER */}

      <header className="snake-header">

        <Link href="/gaming" className="snake-back">
          ← Gaming Arena
        </Link>

        <div className="snake-brand">
          <span>THRONES</span>
          <small>BEYOND ENTERTAINMENT</small>
        </div>

        <div className="snake-live-badge">
          <span />
          GAME
        </div>

      </header>

      {/* GAME CONTENT */}

      <section className="snake-container">

        <div className="snake-heading">

          <div>
            <span className="snake-eyebrow">
              THRONES ORIGINAL GAME
            </span>

            <h1>Snake Arena</h1>

            <p>
              Eat. Grow. Survive. Beat your best score.
            </p>
          </div>

          <div className="snake-level">
            <span>LEVEL</span>
            <strong>{level}</strong>
            {levelUp !== null && (
              <em className="snake-levelup" role="status">
                LEVEL UP
              </em>
            )}
          </div>

        </div>

        {/* SCORE CARDS */}

        <div className="snake-stats">

          <div className="snake-stat-card">
            <span>YOUR SCORE</span>
            <strong aria-live="off">{score}</strong>
          </div>

          <div className="snake-stat-card">
            <span>BEST SCORE</span>
            <strong>{bestScore}</strong>
          </div>

          <div className="snake-stat-card">
            <span>GAME SPEED</span>
            <strong>{speedLabel(stepMs)}</strong>
          </div>

        </div>

        {/* GAME BOARD */}

        <div className="snake-game-card">

          <div className="snake-board-top">

            <span>
              <i /> ARENA BOARD
            </span>

            <div className="snake-board-actions">

              <button
                type="button"
                className="snake-pause-btn snake-sound-btn"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? "Turn sound off" : "Turn sound on"}
              >
                {soundEnabled ? "🔊" : "🔇"}
              </button>

              <button
                type="button"
                className="snake-pause-btn"
                onClick={togglePause}
                disabled={status !== "playing" && status !== "paused"}
              >
                {status === "paused" ? "▶ Resume" : "Ⅱ Pause"}
              </button>

            </div>

          </div>

          <div
            className="snake-canvas-wrapper"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
          >

            <canvas
              ref={canvasRef}
              width={LOGICAL_SIZE}
              height={LOGICAL_SIZE}
              className="snake-canvas"
              role="img"
              aria-label={`Snake game board. Score ${score}.`}
            />

            {status !== "playing" && (

              <div className="snake-overlay">

                {status === "ready" && (
                  <>
                    <div className="snake-overlay-icon">🐍</div>

                    <h2>Ready to Play?</h2>

                    <p>
                      Enter the arena and beat your record.
                    </p>

                    <button type="button" onClick={startGame}>
                      START GAME
                    </button>
                  </>
                )}

                {status === "paused" && (
                  <>
                    <h2>Game Paused</h2>

                    <p>Take a breath. Continue when ready.</p>

                    <button type="button" onClick={resumeGame}>
                      RESUME GAME
                    </button>
                  </>
                )}

                {(status === "over" || status=== "won") && (
                  <>
                    <div className="snake-overlay-icon">🏆</div>

                    <h2>{status === "won" ? "Perfect Game!" : "Game Over!"}</h2>

                    {isNewBest && (
                      <span className="snake-newbest">NEW BEST SCORE</span>
                    )}

                    <p>
                      Your Score: <strong>{score}</strong>
                    </p>

                    <p>
                      Best Score: <strong>{bestScore}</strong>
                    </p>

                    <button type="button" onClick={startGame}>
                      PLAY AGAIN
                    </button>
                  </>
                )}

              </div>

            )}

          </div>

          <p style={SR_ONLY} role="status" aria-live="assertive">
            {statusMessage}
          </p>

          <div className="snake-board-footer">
            <span>● SNAKE</span>
            <span>● FOOD</span>
            <span>GRID {BOARD_SIZE} × {BOARD_SIZE}</span>
          </div>

        </div>

        {/* MOBILE CONTROLS */}

        <div className="snake-controls">

          <h3>Touch Controls</h3>

          <div className="snake-dpad">

            {dpad(UP, "Move Up", "↑")}

            <div className="snake-middle-controls">
              {dpad(LEFT, "Move Left", "←")}
              {dpad(RIGHT, "Move Right", "→")}
            </div>

            {dpad(DOWN, "Move Down", "↓")}

          </div>

          <p className="snake-hint">Or swipe anywhere on the board.</p>

        </div>

        {/* INSTRUCTIONS */}

        <div className="snake-instructions">

          <h3>How to Play</h3>

          <div className="snake-instruction-grid">

            <div>
              <span>01</span>
              <strong>Eat Food</strong>
              <p>Collect the glowing food to grow.</p>
            </div>

            <div>
              <span>02</span>
              <strong>Avoid Walls</strong>
              <p>Don&apos;t hit the arena boundaries.</p>
            </div>

            <div>
              <span>03</span>
              <strong>Avoid Yourself</strong>
              <p>Don&apos;t let the snake hit its body.</p>
            </div>

            <div>
              <span>04</span>
              <strong>Beat Your Record</strong>
              <p>Earn 10 points for every food. Speed rises every level.</p>
            </div>

          </div>

          <p className="snake-keyboard-info">
            Keyboard: Arrow Keys / WASD · Space or P: Pause / Resume · R: Restart
          </p>

        </div>

      </section>

      <BottomNavigation />

    </main>
  );
}
