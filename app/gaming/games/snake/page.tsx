"use client";

import React, { useEffect, useRef, useState } from "react";
import "./snake.css";

// ==========================================
// THRONES WORMS ARENA - GAME TYPES
// ==========================================

type Point = {
  x: number;
  y: number;
};

type Food = {
  x: number;
  y: number;
  radius: number;
  color: string;
  value: number;
};

type Worm = {
  id: number;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  radius: number;
  length: number;
  score: number;
  alive: boolean;
  segments: Point[];
  isBot: boolean;
};

type GameData = {
  player: Worm;
  bots: Worm[];
  foods: Food[];
  camera: Point;
};

// ==========================================
// GAME SETTINGS
// ==========================================

const WORLD_SIZE = 5000;
const FOOD_COUNT = 700;
const BOT_COUNT = 10;

const FOOD_COLORS = [
  "#FF4D6D",
  "#FFD166",
  "#06D6A0",
  "#4CC9F0",
  "#B388FF",
  "#FF8C42",
  "#F72585",
  "#FFFFFF",
];

const WORM_COLORS = [
  "#FF4D6D",
  "#FFD166",
  "#4CC9F0",
  "#B388FF",
  "#FF8C42",
  "#06D6A0",
  "#F72585",
  "#8CE99A",
  "#F06595",
  "#74C0FC",
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

function normalizeAngle(angle: number) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

// ==========================================
// FOOD GENERATOR
// ==========================================

function createFood(count: number): Food[] {
  return Array.from({ length: count }, () => ({
    x: random(100, WORLD_SIZE - 100),
    y: random(100, WORLD_SIZE - 100),
    radius: random(4, 9),
    color:
      FOOD_COLORS[
        Math.floor(Math.random() * FOOD_COLORS.length)
      ],
    value: 1,
  }));
}

// ==========================================
// WORM GENERATOR
// ==========================================

function createWorm(
  id: number,
  name: string,
  color: string,
  isBot: boolean
): Worm {
  const x = random(700, WORLD_SIZE - 700);
  const y = random(700, WORLD_SIZE - 700);
  const angle = random(0, Math.PI * 2);

  const segments: Point[] = [];

  for (let i = 0; i < 22; i++) {
    segments.push({
      x: x - Math.cos(angle) * i * 12,
      y: y - Math.sin(angle) * i * 12,
    });
  }

  return {
    id,
    name,
    color,
    x,
    y,
    angle,
    speed: isBot ? random(1.7, 2.2) : 2.5,
    radius: 12,
    length: 22,
    score: 0,
    alive: true,
    segments,
    isBot,
  };
}

// ==========================================
// CREATE COMPLETE GAME
// ==========================================

function createGame(): GameData {
  const player = createWorm(
    0,
    "YOU",
    "#63E6BE",
    false
  );

  const bots = Array.from({ length: BOT_COUNT }, (_, i) =>
    createWorm(
      i + 1,
      `BOT ${i + 1}`,
      WORM_COLORS[i % WORM_COLORS.length],
      true
    )
  );

  return {
    player,
    bots,
    foods: createFood(FOOD_COUNT),
    camera: {
      x: player.x,
      y: player.y,
    },
  };
}

// ==========================================
// MAIN GAME COMPONENT
// ==========================================

export default function WormsArenaPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const gameRef = useRef<GameData>(createGame());

  const pointerRef = useRef<Point>({
    x: 1,
    y: 0,
  });

  const boostingRef = useRef(false);

  const animationRef = useRef<number | null>(null);

  const [gameStatus, setGameStatus] = useState<
    "ready" | "playing" | "over"
  >("ready");

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);

  const [playersAlive, setPlayersAlive] = useState(
    BOT_COUNT + 1
  );

  const [boosting, setBoosting] = useState(false);

  // ========================================
  // LOAD BEST SCORE
  // ========================================

  useEffect(() => {
    const saved = Number(
      localStorage.getItem("thrones_worms_best") || 0
    );

    setBestScore(saved);
  }, []);

  // ========================================
  // SAVE BEST SCORE
  // ========================================

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);

      localStorage.setItem(
        "thrones_worms_best",
        String(score)
      );
    }
  }, [score, bestScore]);

  // ========================================
  // FULLSCREEN
  // ========================================

  function enterFullscreen() {
    const element = document.documentElement;

    if (element.requestFullscreen) {
      element.requestFullscreen().catch(() => {});
    }
  }

  function exitFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ========================================
  // START GAME
  // ========================================

  function startGame() {
    gameRef.current = createGame();

    pointerRef.current = {
      x: 1,
      y: 0,
    };

    boostingRef.current = false;

    setScore(0);
    setBoosting(false);
    setPlayersAlive(BOT_COUNT + 1);
    setGameStatus("playing");

    enterFullscreen();
  }

  // ========================================
  // RESTART GAME
  // ========================================

  function restartGame() {
    gameRef.current = createGame();

    pointerRef.current = {
      x: 1,
      y: 0,
    };

    boostingRef.current = false;

    setScore(0);
    setBoosting(false);
    setPlayersAlive(BOT_COUNT + 1);
    setGameStatus("playing");
  }

  // ========================================
  // MOBILE POINTER CONTROL
  // ========================================

  function handlePointerMove(
    event: React.PointerEvent<HTMLCanvasElement>
  ) {
    const rect = event.currentTarget.getBoundingClientRect();

    pointerRef.current = {
      x: event.clientX - rect.left - rect.width / 2,
      y: event.clientY - rect.top - rect.height / 2,
    };
  }

  // ========================================
  // BOOST CONTROL
  // ========================================

  function startBoost() {
    boostingRef.current = true;
    setBoosting(true);
  }

  function stopBoost() {
    boostingRef.current = false;
    setBoosting(false);
  }

  // ========================================
  // EXIT GAME
  // ========================================

  function handleExit() {
    stopBoost();
    exitFullscreen();
    setGameStatus("ready");
  }

  // ========================================
  // PART 2 CONTINUES BELOW
  // ========================================
  // ========================================
  // DRAW FOOD
  // ========================================

  function drawFood(
    ctx: CanvasRenderingContext2D,
    food: Food,
    camera: Point,
    width: number,
    height: number
  ) {
    const x = food.x - camera.x + width / 2;
    const y = food.y - camera.y + height / 2;

    const gradient = ctx.createRadialGradient(
      x - 2,
      y - 2,
      1,
      x,
      y,
      food.radius
    );

    gradient.addColorStop(0, "#FFFFFF");
    gradient.addColorStop(0.3, food.color);
    gradient.addColorStop(1, food.color);

    ctx.beginPath();
    ctx.fillStyle = gradient;
    ctx.arc(x, y, food.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.arc(
      x - food.radius * 0.3,
      y - food.radius * 0.3,
      food.radius * 0.2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // ========================================
  // DRAW WORM
  // ========================================

  function drawWorm(
    ctx: CanvasRenderingContext2D,
    worm: Worm,
    camera: Point,
    width: number,
    height: number
  ) {
    if (!worm.alive || worm.segments.length === 0) return;

    for (let i = worm.segments.length - 1; i >= 0; i--) {
      const segment = worm.segments[i];

      const x = segment.x - camera.x + width / 2;
      const y = segment.y - camera.y + height / 2;

      const size = worm.radius * (
        1 - i / (worm.segments.length * 2)
      );

      const gradient = ctx.createRadialGradient(
        x - size * 0.35,
        y - size * 0.4,
        1,
        x,
        y,
        size
      );

      gradient.addColorStop(0, "#FFFFFF");
      gradient.addColorStop(0.2, worm.color);
      gradient.addColorStop(1, worm.color);

      ctx.beginPath();
      ctx.fillStyle = gradient;
      ctx.arc(x, y, Math.max(4, size), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // WORM HEAD
    const head = worm.segments[0];

    const hx = head.x - camera.x + width / 2;
    const hy = head.y - camera.y + height / 2;

    ctx.save();

    ctx.translate(hx, hy);
    ctx.rotate(worm.angle);

    // Eyes
    ctx.fillStyle = "#FFFFFF";

    ctx.beginPath();
    ctx.ellipse(5, -5, 4, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(5, 5, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupils
    ctx.fillStyle = "#111827";

    ctx.beginPath();
    ctx.arc(7, -5, 2, 0, Math.PI * 2);
    ctx.arc(7, 5, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // NAME TAG
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";

    ctx.fillText(
      worm.name,
      hx,
      hy - 23
    );
  }

  // ========================================
  // DRAW ARENA
  // ========================================

  function drawArena(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    camera: Point
  ) {
    ctx.fillStyle = "#090D18";
    ctx.fillRect(0, 0, width, height);

    const gridSize = 80;

    const startX =
      -((camera.x - width / 2) % gridSize);

    const startY =
      -((camera.y - height / 2) % gridSize);

    ctx.strokeStyle = "rgba(139,124,255,0.10)";
    ctx.lineWidth = 1;

    for (let x = startX; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = startY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // ========================================
  // PLAYER MOVEMENT
  // ========================================

  function updatePlayer(worm: Worm) {
    

    if (Math.hypot(target.x, target.y) > 5) {
      const targetAngle =
   const target = pointerRef.current;

    if (Math.hypot(target.x, target.y) > 5) {
      const targetAngle = Math.atan2(
        target.y,
        target.x
      );

      const difference = normalizeAngle(
        targetAngle - worm.angle
      );

      worm.angle += Math.max(
        -0.075,
        Math.min(0.075, difference)
      );
    }

    const normalSpeed = Math.max(
      1.8,
      2.7 - worm.length * 0.002
    );

    const speed = boostingRef.current
      ? normalSpeed * 1.65
      : normalSpeed;

    worm.x += Math.cos(worm.angle) * speed;
    worm.y += Math.sin(worm.angle) * speed;

    worm.segments.unshift({
      x: worm.x,
      y: worm.y,
    });

    while (worm.segments.length > worm.length) {
      worm.segments.pop();
    }
  }

  // ========================================
  // SMART BOT MOVEMENT
  // ========================================

  function updateBot(
    worm: Worm,
    foods: Food[],
    opponents: Worm[]
  ) {
    if (!worm.alive) return;

    let target: Food | null = null;
    let nearest = Infinity;

    // FOOD HUNTING
    for (const food of foods) {
      const d = distance(
        { x: worm.x, y: worm.y },
        { x: food.x, y: food.y }
      );

      if (d < nearest) {
        nearest = d;
        target = food;
      }
    }

    if (target) {
      const targetAngle = Math.atan2(
        target.y - worm.y,
        target.x - worm.x
      );

      let difference = normalizeAngle(
        targetAngle - worm.angle
      );

      // AVOID NEARBY WORMS
      let avoidX = 0;
      let avoidY = 0;

      for (const opponent of opponents) {
        if (!opponent.alive || opponent.id === worm.id) {
          continue;
        }

        const dx = worm.x - opponent.x;
        const dy = worm.y - opponent.y;
        const d = Math.hypot(dx, dy);

        if (d > 0 && d < 180) {
          avoidX += dx / d;
          avoidY += dy / d;
        }
      }

      if (Math.hypot(avoidX, avoidY) > 0.1) {
        const avoidAngle = Math.atan2(
          avoidY,
          avoidX
        );

        difference = normalizeAngle(
          avoidAngle - worm.angle
        );
      }

      worm.angle += Math.max(
        -0.045,
        Math.min(0.045, difference)
      );
    }

    // WALL AVOIDANCE
    const margin = 250;
    let wallAngle: number | null = null;

    if (worm.x < margin) wallAngle = 0;
    else if (worm.x > WORLD_SIZE - margin) {
      wallAngle = Math.PI;
    }

    if (worm.y < margin) wallAngle = Math.PI / 2;
    else if (worm.y > WORLD_SIZE - margin) {
      wallAngle = -Math.PI / 2;
    }

    if (wallAngle !== null) {
      const difference = normalizeAngle(
        wallAngle - worm.angle
      );

      worm.angle += Math.max(
        -0.04,
        Math.min(0.04, difference)
      );
    }

    // MOVE
    worm.x += Math.cos(worm.angle) * worm.speed;
    worm.y += Math.sin(worm.angle) * worm.speed;

    worm.segments.unshift({
      x: worm.x,
      y: worm.y,
    });

    while (worm.segments.length > worm.length) {
      worm.segments.pop();
    }
  }

  // ========================================
  // WALL COLLISION
  // ========================================

  function checkWallCollision(worm: Worm) {
    return (
      worm.x < 20 ||
      worm.y < 20 ||
      worm.x > WORLD_SIZE - 20 ||
      worm.y > WORLD_SIZE - 20
    );
  }

  // ========================================
  // SELF COLLISION
  // ========================================

  function checkSelfCollision(worm: Worm) {
    const head = worm.segments[0];

    if (!head) return false;

    for (let i = 12; i < worm.segments.length; i++) {
      if (
        distance(head, worm.segments[i]) <
        worm.radius * 1.2
      ) {
        return true;
      }
    }

    return false;
  }

  // ========================================
  // WORM BODY COLLISION
  // ========================================

  function checkWormCollision(
    worm: Worm,
    opponents: Worm[]
  ) {
    const head = worm.segments[0];

    if (!head) return false;

    for (const opponent of opponents) {
      if (!opponent.alive || opponent.id === worm.id) {
        continue;
      }

      for (
        let i = 5;
        i < opponent.segments.length;
        i += 2
      ) {
        if (
          distance(head, opponent.segments[i]) <
          worm.radius + opponent.radius * 0.8
        ) {
          return true;
        }
      }
    }

    return false;
  }

  // ========================================
  // PART 3 CONTINUES BELOW
  // =======================================
  // ========================================
  // GAME ANIMATION ENGINE
  // ========================================

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let lastHudUpdate = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const loop = (time: number) => {
      const game = gameRef.current;
      const player = game.player;

      if (gameStatus === "playing" && player.alive) {
        // PLAYER MOVEMENT
        updatePlayer(player);

        // AI MOVEMENT
        const allWorms = [player, ...game.bots];

        game.bots.forEach((bot) => {
          if (bot.alive) {
            updateBot(bot, game.foods, allWorms);
          }
        });

        // PLAYER EATS FOOD
        for (let i = game.foods.length - 1; i >= 0; i--) {
          const food = game.foods[i];

          if (
            distance(
              { x: player.x, y: player.y },
              { x: food.x, y: food.y }
            ) < player.radius + food.radius
          ) {
            player.score += food.value;
            player.length += 1;
            game.foods.splice(i, 1);
          }
        }

        // BOTS EAT FOOD
        for (const bot of game.bots) {
          if (!bot.alive) continue;

          for (let i = game.foods.length - 1; i >= 0; i--) {
            const food = game.foods[i];

            if (
              distance(
                { x: bot.x, y: bot.y },
                { x: food.x, y: food.y }
              ) < bot.radius + food.radius
            ) {
              bot.score += food.value;
              bot.length += 1;
              game.foods.splice(i, 1);
            }
          }
        }

        // REFILL FOOD
        if (game.foods.length < FOOD_COUNT) {
          game.foods.push(
            ...createFood(FOOD_COUNT - game.foods.length)
          );
        }

        // BOOST FOOD DROP
        if (boostingRef.current && player.length > 22) {
          if (Math.random() < 0.12) {
            player.length -= 1;

            game.foods.push({
              x: player.x - Math.cos(player.angle) * 25,
              y: player.y - Math.sin(player.angle) * 25,
              radius: 6,
              color: player.color,
              value: 1,
            });
          }
        }

        // PLAYER COLLISION
        if (
          checkWallCollision(player) ||
          checkSelfCollision(player) ||
          checkWormCollision(player, game.bots)
        ) {
          player.alive = false;
          boostingRef.current = false;
          setBoosting(false);
          setGameStatus("over");
        }

        // BOT COLLISION
        for (const bot of game.bots) {
          if (!bot.alive) continue;

          const opponents = [
            player,
            ...game.bots.filter((other) => other.id !== bot.id),
          ];

          if (
            checkWallCollision(bot) ||
            checkSelfCollision(bot) ||
            checkWormCollision(bot, opponents)
          ) {
            bot.alive = false;

            // ELIMINATED BOT DROPS FOOD
            for (let i = 0; i < 8; i++) {
              game.foods.push({
                x: bot.x + random(-35, 35),
                y: bot.y + random(-35, 35),
                radius: random(6, 10),
                color: bot.color,
                value: 1,
              });
            }
          }
        }

        // CAMERA FOLLOW
        game.camera.x += (player.x - game.camera.x) * 0.12;
        game.camera.y += (player.y - game.camera.y) * 0.12;

        // HUD UPDATE
        if (time - lastHudUpdate > 120) {
          setScore(player.score);

          setPlayersAlive(
            1 + game.bots.filter((bot) => bot.alive).length
          );

          lastHudUpdate = time;
        }
      }

      // DRAW BACKGROUND
      drawArena(ctx, width, height, game.camera);

      // DRAW FOOD
      game.foods.forEach((food) => {
        drawFood(ctx, food, game.camera, width, height);
      });

      // DRAW BOTS
      game.bots.forEach((bot) => {
        drawWorm(ctx, bot, game.camera, width, height);
      });

      // DRAW PLAYER
      drawWorm(ctx, player, game.camera, width, height);

      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameStatus]);

  // ========================================
  // GAME USER INTERFACE
  // ========================================

  return (
    <main className="worms-game">

      <canvas
        ref={canvasRef}
        className="worms-canvas"
        onPointerMove={handlePointerMove}
        onContextMenu={(event) => event.preventDefault()}
      />

      {/* TOP HUD */}
      <div className="worms-hud">

        <div className="worms-hud-left">
          <div className="worms-brand">♛ THRONES</div>
          <div className="worms-subtitle">WORMS ARENA</div>
        </div>

        <div className="worms-hud-stats">

          <div className="worms-stat">
            <span>SCORE</span>
            <strong>{score}</strong>
          </div>

          <div className="worms-stat">
            <span>BEST</span>
            <strong>{bestScore}</strong>
          </div>

          <div className="worms-stat">
            <span>ALIVE</span>
            <strong>{playersAlive}</strong>
          </div>

        </div>
      </div>

      {/* EXIT BUTTON */}
      {gameStatus === "playing" && (
        <button
          className="worms-exit-btn"
          onClick={handleExit}
        >
          ✕ EXIT
        </button>
      )}

      {/* START SCREEN */}
      {gameStatus === "ready" && (
        <div className="worms-overlay">

          <div className="worms-start-card">

            <div className="worms-logo">♛</div>

            <h1>WORMS ARENA</h1>

            <p className="worms-tagline">
              EAT • GROW • SURVIVE
            </p>

            <div className="worms-start-info">

              <div>
                <strong>10</strong>
                <span>AI RIVALS</span>
              </div>

              <div>
                <strong>∞</strong>
                <span>FOOD</span>
              </div>

              <div>
                <strong>1</strong>
                <span>ARENA</span>
              </div>

            </div>

            <button
              className="worms-play-btn"
              onClick={startGame}
            >
              PLAY NOW <span>➜</span>
            </button>

            <p className="worms-instruction">
              Move your finger to control your worm.
              Hold BOOST to move faster.
            </p>

          </div>
        </div>
      )}

      {/* GAME OVER */}
      {gameStatus === "over" && (
        <div className="worms-overlay">

          <div className="worms-start-card worms-over-card">

            <div className="worms-gameover-icon">☠</div>

            <h1>GAME OVER</h1>

            <p className="worms-tagline">
              YOUR WORM HAS BEEN ELIMINATED
            </p>

            <div className="worms-final-score">
              <span>YOUR SCORE</span>
              <strong>{score}</strong>
            </div>

            <div className="worms-best-score">
              BEST SCORE: {bestScore}
            </div>

            <button
              className="worms-play-btn"
              onClick={restartGame}
            >
              PLAY AGAIN <span>➜</span>
            </button>

            <button
              className="worms-secondary-btn"
              onClick={handleExit}
            >
              BACK TO MENU
            </button>

          </div>
        </div>
      )}

      {/* BOOST BUTTON */}
      {gameStatus === "playing" && (
        <button
          className={`worms-boost-btn ${
            boosting ? "active" : ""
          }`}
          onPointerDown={(event) => {
            event.preventDefault();
            startBoost();
          }}
          onPointerUp={stopBoost}
          onPointerLeave={stopBoost}
          onPointerCancel={stopBoost}
        >
          ⚡
          <span>BOOST</span>
        </button>
      )}

      {/* CONTROL HINT */}
      {gameStatus === "playing" && (
        <div className="worms-control-hint">
          MOVE · EAT · GROW
        </div>
      )}

    </main>
  );
}
