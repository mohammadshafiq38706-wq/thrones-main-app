"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  DOWN,
  LEFT,
  RIGHT,
  UP,
  BOARD_SIZE,
  createGame,
  enqueueDirection,
  levelForScore,
  speedForScore,
  stepGame,
  type Direction,
  type GameState,
  type Point,
} from "./snake-engine";
import { useMultiplayer, type RemotePlayer } from "./useMultiplayer";
import "./snake.css";

type GameStatus = "ready" | "playing" | "paused" | "over" | "won";
type Sfx = "start" | "eat" | "over";

const CELL_SIZE = 20;
const LOGICAL_SIZE = BOARD_SIZE * CELL_SIZE;
const SWIPE_DISTANCE = 18;
const MISSION_TARGET = 80;
const SEND_EVERY_MS = 100; // server ko 10 baar per second state bhejo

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

const PREVIEW_GAME: GameState = createGame(() => 0.75);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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
    /* save nahi hoga, game phir bhi chalega */
  }
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** Synthesized sounds, audio files nahi. */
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

      const tones: Record<
        Sfx,
        [OscillatorType, number, number, number, number]
      > = {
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
      /* audio optional hai */
    }
  }, []);
}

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

type Theme = {
  board: string;
  tile: string;
  food: string;
  head: string;
  body: string;
  glow: string;
  rival: string;
  rivalBody: string;
};

const DEFAULT_THEME: Theme = {
  board: "#090d18",
  tile: "rgba(139,124,255,0.035)",
  food: "#8b7cff",
  head: "#63e6be",
  body: "#3fc9a2",
  glow: "#63e6be",
  rival: "#f4f7ff",
  rivalBody: "#98a5bc",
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
    rival: get("--snake-rival", DEFAULT_THEME.rival),
    rivalBody: get("--snake-rival-body", DEFAULT_THEME.rivalBody),
  };
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  game: GameState,
  time: number,
  theme: Theme,
  others: RemotePlayer[],
  serverFood: Point[]
) {
  const size = game.size * CELL_SIZE;

  // Board + checker pattern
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

  // Players ke marne se bana food (server se)
  ctx.fillStyle = theme.food;
  ctx.globalAlpha = 0.6;
  for (const f of serverFood) {
    ctx.beginPath();
    ctx.arc(
      f.x * CELL_SIZE + CELL_SIZE / 2,
      f.y * CELL_SIZE + CELL_SIZE / 2,
      4,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Apna food: pulse karta glow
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

  // Dusre players ke snake
  for (const other of others) {
    other.snake.forEach((part, i) => {
      ctx.globalAlpha = i === 0 ? 0.95 : 0.55;
      ctx.fillStyle = i === 0 ? theme.rival : theme.rivalBody;
      roundedRect(
        ctx,
        part.x * CELL_SIZE + 2,
        part.y * CELL_SIZE + 2,
        CELL_SIZE - 4,
        CELL_SIZE - 4,
        i === 0 ? 6 : 5
      );
      ctx.fill();
    });
  }
  ctx.globalAlpha = 1;

  // Apna snake: poonchh ki taraf halka fade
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

  // Aankhein direction ki taraf
  const head = game.snake[0];
  const cx = head.x * CELL_SIZE + CELL_SIZE / 2;
  const cy = head.y * CELL_SIZE + CELL_SIZE / 2;
  const { x: fx, y: fy } = game.direction;

  ctx.fillStyle = theme.board;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      cx + fx * 3 + -fy * 3.6 * side,
      cy + fy * 3 + fx * 3.6 * side,
      1.8,
      0,
      Math.PI * 2
    );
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
  const [caught, setCaught] = useState(false);

  const {
    players,
    food: serverFood,
    myId,
    connected,
    dead,
    sendState,
    reportDeath,
    respawn,
  } = useMultiplayer("Player");

  // Paint function server data ko ref se padhta hai, taaki loop ko dobara na banana pade
  const liveRef = useRef<{
    players: RemotePlayer[];
    food: Point[];
    myId: string | null;
  }>({ players: [], food: [], myId: null });

  useEffect(() => {
    liveRef.current = { players, food: serverFood, myId };
  }, [players, serverFood, myId]);

  const playSound = useSound(soundEnabled);

  const level = levelForScore(score);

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
    if (!ctx) return;

    const live = liveRef.current;
    const others = live.players.filter((p) => p.id !== live.myId);

    drawBoard(
      ctx,
      gameRef.current,
      time,
      themeRef.current,
      others,
      live.food
    );
  }, []);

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

  // Game chal nahi rahi ho to server ka data aane par bhi repaint
  useEffect(() => {
    if (statusRef.current !== "playing") paint();
  }, [status, players, serverFood, paint]);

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
    respawn();
    gameRef.current = createGame();
    setScore(0);
    setIsNewBest(false);
    setLevelUp(null);
    setCaught(false);
    changeStatus("playing");
    playSound("start");
  }, [respawn, changeStatus, playSound]);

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

  // Server ne bataya ki dusre player se takra gaye
  useEffect(() => {
    if (!dead) return;

    if (statusRef.current === "playing") {
      setCaught(true);
      finishGame("over", gameRef.current.score);
    }
  }, [dead, finishGame]);

  // Game loop: fixed time step
  useEffect(() => {
    if (status !== "playing") return;

    let frame = 0;
    let previous = performance.now();
    let pending = 0;
    let lastSent = 0;

    const tick = (now: number) => {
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
            levelTimer.current = window.setTimeout(
              () => setLevelUp(null),
              1400
            );
          }
        }

        if (result.event === "died" || result.event === "won") {
          if (result.event === "died") reportDeath();
          paint(now);
          finishGame(result.event === "won" ? "won" : "over", game.score);
          return;
        }
      }

      if (now - lastSent >= SEND_EVERY_MS) {
        sendState(game.score, game.snake);
        lastSent = now;
      }

      paint(now);
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [status, paint, playSound, finishGame, reportDeath, sendState]);

  // Tab ya window chhodne par auto pause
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

      const onButton =
        event.target instanceof HTMLElement && event.target.closest("button");
      if (onButton && (key === " " || key === "enter")) return;

      const current = statusRef.current;

      if (key === " " || key === "p" || key === "escape") {
        event.preventDefault();

        if (current === "playing") pauseGame();
        else if (current === "paused") resumeGame();
        else if (key === " ") startGame();
        return;
      }

      if (key === "enter" && current !== "playing" && current !== "paused") {
        event.preventDefault();
        startGame();
        return;
      }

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

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const origin = touchOrigin.current;
    if (!origin) return;

    const touch = event.touches[0];
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) return;

    steer(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? RIGHT
          : LEFT
        : dy > 0
          ? DOWN
          : UP
    );

    touchOrigin.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = () => {
    touchOrigin.current = null;
  };

  /* ---------- Render ---------- */

  const leaders = [
    { id: "me", name: "You", score },
    ...players
      .filter((p) => p.id !== myId)
      .map((p) => ({ id: p.id, name: p.name, score: p.score })),
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const overTitle = caught
    ? "You were caught!"
    : status === "won"
      ? "Arena Filled!"
      : "Game Over";

  return (
    <main className="snake-page">
      <header className="snake-header">
        <Link href="/gaming" className="snake-back" aria-label="Back">
          ←
        </Link>
      </header>

      <section className="snake-container">
        <div className="snake-game-card">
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

            <div className="hud hud-leaderboard">
              <strong>{connected ? "Top players" : "Offline"}</strong>
              <ol>
                {leaders.map((p) => (
                  <li key={p.id}>
                    <span>{p.name}</span>
                    <b>{p.score.toLocaleString()}</b>
                  </li>
                ))}
              </ol>
            </div>

            <div className="hud hud-mission">
              <small>LEVEL {level}</small>
              <span>
                Reach score {MISSION_TARGET} · {score}/{MISSION_TARGET}
              </span>
              <div className="hud-bar">
                <i
                  style={{
                    width: `${Math.min(100, (score / MISSION_TARGET) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="hud hud-coins">🪙 {score}</div>

            <div className="hud hud-minimap" aria-hidden="true" />

            {levelUp !== null && (
              <div className="snake-levelup" role="status">
                LEVEL {levelUp} UP
              </div>
            )}

            <div className="hud hud-powerups">
              {["🧲", "⚡", "🔍"].map((icon) => (
                <button key={icon} type="button" disabled>
                  {icon}
                  <small>0</small>
                </button>
              ))}
            </div>

            <div className="snake-board-top">
              <div className="snake-board-actions">
                <button
                  type="button"
                  className="snake-pause-btn"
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
                  {status === "paused" ? "▶" : "Ⅱ"}
                </button>
              </div>
            </div>

            {status !== "playing" && (
 <div className="snake-overlay">
                {status === "ready" && (
                  <>
                    <div className="snake-overlay-icon">🐍</div>
                    <h2>Ready to Play?</h2>
                    <p>Enter the arena and beat your record.</p>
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

                {(status === "over" || status === "won") && (
                  <>
                    {isNewBest && (
                      <span className="snake-newbest">NEW BEST</span>
                    )}
                    <h2>{overTitle}</h2>
                    <p>
                      Score <strong>{score}</strong> · Best{" "}
                      <strong>{bestScore}</strong>
                    </p>
                    <button type="button" onClick={startGame}>
                      PLAY AGAIN
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>