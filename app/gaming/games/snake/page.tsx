"use client";

import React, { useEffect, useRef, useState } from "react";
import "./snake.css";

type Point = {
  x: number;
  y: number;
};

type Food = {
  x: number;
  y: number;
  radius: number;
  color: string;
};

type PowerUp = {
  x: number;
  y: number;
  type: "boost" | "magnet" | "shield";
  radius: number;
};

type Worm = {
  id: number;
  name: string;
  segments: Point[];
  angle: number;
  speed: number;
  length: number;
  radius: number;
  color: string;
  score: number;
  alive: boolean;
  isPlayer: boolean;
  targetFood: Point | null;
  targetTimer: number;
  powerBoost: number;
  magnetTime: number;
  shieldTime: number;
};

type GameData = {
  player: Worm;
  bots: Worm[];
  foods: Food[];
  powerUps: PowerUp[];
  camera: Point;
  frame: number;
};

const WORLD_SIZE = 5000;
const FOOD_COUNT = 650;
const BOT_COUNT = 10;

const FOOD_COLORS = [
  "#FF4D6D",
  "#FFD166",
  "#06D6A0",
  "#4CC9F0",
  "#B388FF",
  "#FF914D",
  "#F72585",
];

const SKINS = [
  { name: "Royal Purple", color: "#8B7CFF" },
  { name: "Emerald", color: "#63E6BE" },
  { name: "Fire Red", color: "#FF4D6D" },
  { name: "Ocean Blue", color: "#4CC9F0" },
  { name: "Golden", color: "#FFD166" },
  { name: "Neon Pink", color: "#F72585" },
];

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const normalizeAngle = (angle: number) => {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
};

const createFood = (): Food => ({
  x: random(100, WORLD_SIZE - 100),
  y: random(100, WORLD_SIZE - 100),
  radius: random(5, 10),
  color: FOOD_COLORS[
    Math.floor(Math.random() * FOOD_COLORS.length)
  ],
});

const createPowerUp = (): PowerUp => {
  const types: PowerUp["type"][] = [
    "boost",
    "magnet",
    "shield",
  ];

  return {
    x: random(200, WORLD_SIZE - 200),
    y: random(200, WORLD_SIZE - 200),
    type: types[Math.floor(Math.random() * types.length)],
    radius: 19,
  };
};

const createWorm = (
  id: number,
  isPlayer = false,
  color?: string
): Worm => {
  const x = random(700, WORLD_SIZE - 700);
  const y = random(700, WORLD_SIZE - 700);
  const angle = random(-Math.PI, Math.PI);

  const segments: Point[] = [];

  for (let i = 0; i < 22; i++) {
    segments.push({
      x: x - Math.cos(angle) * i * 12,
      y: y - Math.sin(angle) * i * 12,
    });
  }

  return {
    id,
    name: isPlayer ? "YOU" : `BOT ${id}`,
    segments,
    angle,
    speed: isPlayer ? 2.7 : random(1.8, 2.2),
    length: 22,
    radius: 12,
    color: color || SKINS[Math.floor(Math.random() * SKINS.length)].color,
    score: 0,
    alive: true,
    isPlayer,
    targetFood: null,
    targetTimer: 0,
    powerBoost: 0,
    magnetTime: 0,
    shieldTime: 0,
  };
};

const createGame = (playerColor: string): GameData => ({
  player: createWorm(0, true, playerColor),
  bots: Array.from({ length: BOT_COUNT }, (_, i) =>
    createWorm(i + 1)
  ),
  foods: Array.from({ length: FOOD_COUNT }, createFood),
  powerUps: Array.from({ length: 12 }, createPowerUp),
  camera: { x: 0, y: 0 },
  frame: 0,
});

export default function WormsArenaPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameData>(createGame(SKINS[0].color));

  const animationRef = useRef<number | null>(null);
  const pointerRef = useRef<Point>({ x: 1, y: 0 });

  const joystickRef = useRef({
    active: false,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
  });

  const boostingRef = useRef(false);

  const [gameStatus, setGameStatus] = useState<
    "ready" | "playing" | "over"
  >("ready");

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [playersAlive, setPlayersAlive] = useState(BOT_COUNT + 1);

  const [boosting, setBoosting] = useState(false);
  const [selectedSkin, setSelectedSkin] = useState(0);

  const [activePower, setActivePower] = useState("");
  const [leaderboard, setLeaderboard] = useState<
    { name: string; score: number; isPlayer: boolean }[]
  >([]);

  useEffect(() => {
    const saved = Number(localStorage.getItem("thrones-worms-best") || 0);
    setBestScore(saved);
  }, []);

  const enterFullscreen = async () => {
    const element = document.documentElement;

    try {
      if (!document.fullscreenElement) {
        await element.requestFullscreen();
      }
    } catch {
      // Fullscreen may not be supported by every browser.
    }
  };

  const startGame = () => {
    gameRef.current = createGame(SKINS[selectedSkin].color);

    pointerRef.current = { x: 1, y: 0 };
    joystickRef.current.active = false;
    boostingRef.current = false;

    setScore(0);
    setBoosting(false);
    setActivePower("");
    setGameStatus("playing");

    enterFullscreen();
  };

  const exitFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen errors.
    }
  };

  const handleExit = () => {
    setGameStatus("ready");
    boostingRef.current = false;
    setBoosting(false);
    joystickRef.current.active = false;
    exitFullscreen();
  };

  const handlePointerDown = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    joystickRef.current = {
      active: true,
      x,
      y,
      dx: 0,
      dy: 0,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (!joystickRef.current.active) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const dx = x - joystickRef.current.x;
    const dy = y - joystickRef.current.y;

    const length = Math.hypot(dx, dy) || 1;

    joystickRef.current.dx = dx / length;
    joystickRef.current.dy = dy / length;

    pointerRef.current = {
      x: dx,
      y: dy,
    };
  };

  const handlePointerUp = () => {
    joystickRef.current.active = false;
  };

  const startBoost = () => {
    boostingRef.current = true;
    setBoosting(true);
  };

  const stopBoost = () => {
    boostingRef.current = false;
    setBoosting(false);
  };

  // PART 2 CONTINUES BELOW
  // FOOD GRAPHICS
  const drawFood = (
    ctx: CanvasRenderingContext2D,
    food: Food,
    camera: Point,
    width: number,
    height: number
  ) => {
    const x = food.x - camera.x + width / 2;
    const y = food.y - camera.y + height / 2;

    if (x < -30 || y < -30 || x > width + 30 || y > height + 30) {
      return;
    }

    const gradient = ctx.createRadialGradient(
      x - 3,
      y - 3,
      1,
      x,
      y,
      food.radius
    );

    gradient.addColorStop(0, "#FFFFFF");
    gradient.addColorStop(0.25, food.color);
    gradient.addColorStop(1, "#333333");

    ctx.beginPath();
    ctx.arc(x, y, food.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(
      x - food.radius * 0.3,
      y - food.radius * 0.3,
      food.radius * 0.2,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fill();
  };

  // POWER-UP GRAPHICS
  const drawPowerUp = (
    ctx: CanvasRenderingContext2D,
    power: PowerUp,
    camera: Point,
    width: number,
    height: number
  ) => {
    const x = power.x - camera.x + width / 2;
    const y = power.y - camera.y + height / 2;

    if (x < -40 || y < -40 || x > width + 40 || y > height + 40) {
      return;
    }

    const colors = {
      boost: "#FFD166",
      magnet: "#F72585",
      shield: "#4CC9F0",
    };

    const symbols = {
      boost: "⚡",
      magnet: "🧲",
      shield: "🛡️",
    };

    ctx.save();

    ctx.shadowBlur = 18;
    ctx.shadowColor = colors[power.type];

    ctx.beginPath();
    ctx.arc(x, y, power.radius, 0, Math.PI * 2);
    ctx.fillStyle = colors[power.type];
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.font = "20px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbols[power.type], x, y);

    ctx.restore();
  };

  // WORM GRAPHICS
  const drawWorm = (
    ctx: CanvasRenderingContext2D,
    worm: Worm,
    camera: Point,
    width: number,
    height: number
  ) => {
    if (!worm.alive) return;

    const visibleSegments = worm.segments;

    for (let i = visibleSegments.length - 1; i >= 0; i--) {
      const segment = visibleSegments[i];

      const x = segment.x - camera.x + width / 2;
      const y = segment.y - camera.y + height / 2;

      if (x < -50 || y < -50 || x > width + 50 || y > height + 50) {
        continue;
      }

      const progress = 1 - i / visibleSegments.length;
      const radius = worm.radius * (0.75 + progress * 0.25);

      const gradient = ctx.createRadialGradient(
        x - radius * 0.35,
        y - radius * 0.4,
        1,
        x,
        y,
        radius
      );

      gradient.addColorStop(0, "#FFFFFF");
      gradient.addColorStop(0.18, worm.color);
      gradient.addColorStop(1, "#171727");

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(
        x - radius * 0.25,
        y - radius * 0.35,
        radius * 0.18,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fill();
    }

    const head = visibleSegments[0];

    if (!head) return;

    const hx = head.x - camera.x + width / 2;
    const hy = head.y - camera.y + height / 2;

    // Eyes
    const eyeOffset = worm.radius * 0.55;

    for (const side of [-1, 1]) {
      const eyeX =
        hx +
        Math.cos(worm.angle) * eyeOffset -
        Math.sin(worm.angle) * eyeOffset * side;

      const eyeY =
        hy +
        Math.sin(worm.angle) * eyeOffset +
        Math.cos(worm.angle) * eyeOffset * side;

      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(
        eyeX + Math.cos(worm.angle) * 2,
        eyeY + Math.sin(worm.angle) * 2,
        2.5,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "#101018";
      ctx.fill();
    }

    // Player shield effect
    if (worm.shieldTime > 0) {
      ctx.beginPath();
      ctx.arc(hx, hy, worm.radius + 12, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(76,201,240,0.8)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Player / bot name
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 5;
    ctx.fillText(worm.name, hx, hy - 25);
    ctx.shadowBlur = 0;
  };

  // ARENA BACKGROUND
  const drawArena = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    camera: Point
  ) => {
    ctx.fillStyle = "#090D18";
    ctx.fillRect(0, 0, width, height);

    const gridSize = 80;

    const offsetX =
      ((-camera.x + width / 2) % gridSize + gridSize) % gridSize;

    const offsetY =
      ((-camera.y + height / 2) % gridSize + gridSize) % gridSize;

    ctx.strokeStyle = "rgba(139,124,255,0.09)";
    ctx.lineWidth = 1;

    for (let x = offsetX; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = offsetY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  // PLAYER MOVEMENT
  const updatePlayer = (worm: Worm) => {
    const joystick = joystickRef.current;

    if (joystick.active) {
      const dx = joystick.dx;
      const dy = joystick.dy;

      if (Math.abs(dx) + Math.abs(dy) > 0.1) {
        const targetAngle = Math.atan2(dy, dx);

        const difference = normalizeAngle(
          targetAngle - worm.angle
        );

        worm.angle += Math.max(
          -0.09,
          Math.min(0.09, difference)
        );
      }
    } else {
      const dx = pointerRef.current.x;
      const dy = pointerRef.current.y;

      if (Math.hypot(dx, dy) > 0.1) {
        const targetAngle = Math.atan2(dy, dx);

        const difference = normalizeAngle(
          targetAngle - worm.angle
        );

        worm.angle += Math.max(
          -0.075,
          Math.min(0.075, difference)
        );
      }
    }

    const normalSpeed = Math.max(
      1.8,
      2.8 - worm.length * 0.002
    );

    const isBoosting =
      boostingRef.current && worm.length > 22;

    const speedMultiplier = isBoosting ? 1.65 : 1;

    worm.speed = normalSpeed * speedMultiplier;

    const head = worm.segments[0];

    const nextHead = {
      x: head.x + Math.cos(worm.angle) * worm.speed,
      y: head.y + Math.sin(worm.angle) * worm.speed,
    };

    worm.segments.unshift(nextHead);

    while (worm.segments.length > worm.length) {
      worm.segments.pop();
    }

    if (worm.magnetTime > 0) worm.magnetTime--;
    if (worm.shieldTime > 0) worm.shieldTime--;
  };

  // BOT AI MOVEMENT
  const updateBot = (
    bot: Worm,
    foods: Food[],
    opponents: Worm[]
  ) => {
    if (!bot.alive) return;

    const head = bot.segments[0];

    bot.targetTimer--;

    if (
      !bot.targetFood ||
      bot.targetTimer <= 0
    ) {
      let nearestFood: Food | null = null;
      let nearestDistance = Infinity;

      // Limit AI food search for better mobile performance
      for (const food of foods) {
        const d = distance(head, food);

        if (d < nearestDistance) {
          nearestDistance = d;
          nearestFood = food;
        }
      }

      bot.targetFood = nearestFood
        ? { x: nearestFood.x, y: nearestFood.y }
        : null;

      bot.targetTimer = 15 + Math.floor(Math.random() * 15);
    }

    if (bot.targetFood) {
      const targetAngle = Math.atan2(
        bot.targetFood.y - head.y,
        bot.targetFood.x - head.x
      );

      const difference = normalizeAngle(
        targetAngle - bot.angle
      );

      bot.angle += Math.max(
        -0.045,
        Math.min(0.045, difference)
      );
    }

    // Avoid nearby opponents
    for (const opponent of opponents) {
      if (!opponent.alive || opponent.id === bot.id) continue;

      const opponentHead = opponent.segments[0];

      const d = distance(head, opponentHead);

      if (d < 150) {
        const awayAngle = Math.atan2(
          head.y - opponentHead.y,
          head.x - opponentHead.x
        );

        const difference = normalizeAngle(
          awayAngle - bot.angle
        );

        bot.angle += Math.max(
          -0.07,
          Math.min(0.07, difference)
        );
      }
    }

    // Avoid arena boundaries
    const margin = 250;

    if (head.x < margin) bot.angle = 0;
    if (head.x > WORLD_SIZE - margin) bot.angle = Math.PI;
    if (head.y < margin) bot.angle = Math.PI / 2;
    if (head.y > WORLD_SIZE - margin) bot.angle = -Math.PI / 2;

    const nextHead = {
      x: head.x + Math.cos(bot.angle) * bot.speed,
      y: head.y + Math.sin(bot.angle) * bot.speed,
    };

    bot.segments.unshift(nextHead);

    while (bot.segments.length > bot.length) {
      bot.segments.pop();
    }
  };

  // WALL COLLISION
  const checkWallCollision = (worm: Worm) => {
    const head = worm.segments[0];

    return (
      head.x < 10 ||
      head.y < 10 ||
      head.x > WORLD_SIZE - 10 ||
      head.y > WORLD_SIZE - 10
    );
  };

  // SELF COLLISION
  const checkSelfCollision = (worm: Worm) => {
    const head = worm.segments[0];

    for (let i = 12; i < worm.segments.length; i += 2) {
      if (distance(head, worm.segments[i]) < worm.radius * 1.35) {
        return true;
      }
    }

    return false;
  };

  // OPPONENT COLLISION
  const checkWormCollision = (
    worm: Worm,
    opponents: Worm[]
  ) => {
    const head = worm.segments[0];

    for (const opponent of opponents) {
      if (!opponent.alive || opponent.id === worm.id) continue;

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
  };

  // PART 3 CONTINUES BELOW
  // MAIN GAME ENGINE
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let lastHudUpdate = 0;

    const animate = (time: number) => {
      const game = gameRef.current;
      const player = game.player;

      if (gameStatus === "playing" && player.alive) {
        game.frame++;

        // Move player
        updatePlayer(player);

        // Move bots
        const allWorms = [player, ...game.bots];

        game.bots.forEach((bot) => {
          if (bot.alive) {
            updateBot(
              bot,
              game.foods,
              allWorms.filter((w) => w.id !== bot.id)
            );
          }
        });

        // Player eats food
        const playerHead = player.segments[0];

        for (let i = game.foods.length - 1; i >= 0; i--) {
          const food = game.foods[i];

          if (distance(playerHead, food) < player.radius + food.radius) {
            game.foods.splice(i, 1);

            player.score += 10;
            player.length += 1;

            if (game.frame % 3 === 0) {
              player.length += 1;
            }
          }
        }

        // Magnet attracts nearby food
        if (player.magnetTime > 0) {
          for (const food of game.foods) {
            const d = distance(playerHead, food);

            if (d < 260 && d > 1) {
              const pull = Math.min(3, 90 / d);

              food.x += ((playerHead.x - food.x) / d) * pull;
              food.y += ((playerHead.y - food.y) / d) * pull;
            }
          }
        }

        // Bots eat food
        game.bots.forEach((bot) => {
          if (!bot.alive) return;

          const head = bot.segments[0];

          for (let i = game.foods.length - 1; i >= 0; i--) {
            const food = game.foods[i];

            if (distance(head, food) < bot.radius + food.radius) {
              game.foods.splice(i, 1);
              bot.score += 10;
              bot.length += 1;
            }
          }
        });

        // Collect power-ups
        for (let i = game.powerUps.length - 1; i >= 0; i--) {
          const power = game.powerUps[i];

          if (distance(playerHead, power) < player.radius + power.radius) {
            if (power.type === "boost") {
              player.powerBoost = 600;
              setActivePower("⚡ SPEED BOOST");
            }

            if (power.type === "magnet") {
              player.magnetTime = 600;
              setActivePower("🧲 FOOD MAGNET");
            }

            if (power.type === "shield") {
              player.shieldTime = 600;
              setActivePower("🛡️ SHIELD");
            }

            game.powerUps.splice(i, 1);

            setTimeout(() => {
              setActivePower("");
            }, 10000);
          }
        }

        // Power-up speed
        if (player.powerBoost > 0) {
          player.powerBoost--;
          player.speed *= 1.4;
        }

        // Natural boost food dropping
        if (
          boostingRef.current &&
          player.length > 22 &&
          game.frame % 8 === 0
        ) {
          const tail = player.segments[player.segments.length - 1];

          if (tail) {
            game.foods.push({
              x: tail.x,
              y: tail.y,
              radius: 6,
              color: player.color,
            });

            player.length -= 1;
          }
        }

        // Refill food
        while (game.foods.length < FOOD_COUNT) {
          game.foods.push(createFood());
        }

        // Refill power-ups
        if (game.powerUps.length < 12 && game.frame % 180 === 0) {
          game.powerUps.push(createPowerUp());
        }

        // Player collision
        if (
          checkWallCollision(player) ||
          checkSelfCollision(player) ||
          (
            checkWormCollision(player, game.bots) &&
            player.shieldTime <= 0
          )
        ) {
          player.alive = false;

          boostingRef.current = false;
          setBoosting(false);

          setGameStatus("over");

          const finalScore = player.score;

          if (finalScore > bestScore) {
            setBestScore(finalScore);
            localStorage.setItem(
              "thrones-worms-best",
              String(finalScore)
            );
          }
        }

        // Bot collision and elimination
        game.bots.forEach((bot) => {
          if (!bot.alive) return;

          const opponents = [player, ...game.bots].filter(
            (w) => w.id !== bot.id && w.alive
          );

          if (
            checkWallCollision(bot) ||
            checkSelfCollision(bot) ||
            checkWormCollision(bot, opponents)
          ) {
            bot.alive = false;

            for (let i = 0; i < 12; i++) {
              const head = bot.segments[
                Math.min(i * 2, bot.segments.length - 1)
              ];

              game.foods.push({
                x: head.x + random(-20, 20),
                y: head.y + random(-20, 20),
                radius: 8,
                color: bot.color,
              });
            }
          }
        });

        // Camera follows player
        game.camera.x +=
          (playerHead.x - game.camera.x) * 0.12;

        game.camera.y +=
          (playerHead.y - game.camera.y) * 0.12;

        // Update HUD
        if (time - lastHudUpdate > 150) {
          lastHudUpdate = time;

          setScore(player.score);

          const alive = game.bots.filter((b) => b.alive).length + 1;
          setPlayersAlive(alive);

          const ranks = [
            {
              name: player.name,
              score: player.score,
              isPlayer: true,
            },
            ...game.bots
              .filter((b) => b.alive)
              .map((b) => ({
                name: b.name,
                score: b.score,
                isPlayer: false,
              })),
          ]
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);

          setLeaderboard(ranks);
        }
      }

      // Draw game
      const game = gameRef.current;

      drawArena(
        ctx,
        width,
        height,
        game.camera
      );

      game.foods.forEach((food) => {
        drawFood(
          ctx,
          food,
          game.camera,
          width,
          height
        );
      });

      game.powerUps.forEach((power) => {
        drawPowerUp(
          ctx,
          power,
          game.camera,
          width,
          height
        );
      });

      game.bots.forEach((bot) => {
        drawWorm(
          ctx,
          bot,
          game.camera,
          width,
          height
        );
      });

      drawWorm(
        ctx,
        game.player,
        game.camera,
        width,
        height
      );

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", resize);

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameStatus, bestScore]);

  // FULLSCREEN UI
  return (
    <main className="worms-game">

      <canvas
        ref={canvasRef}
        className="worms-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
      />

      {gameStatus === "playing" && (
        <>
          <div className="worms-hud">
            <div className="worms-brand">
              <strong>♛ THRONES</strong>
              <span>WORMS ARENA</span>
            </div>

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

            <button
              className="worms-exit-btn"
              onClick={handleExit}
            >
              ✕
            </button>
          </div>

          {activePower && (
            <div className="worms-active-power">
              {activePower}
            </div>
          )}

          <div className="worms-leaderboard">
            <strong>🏆 TOP PLAYERS</strong>

            {leaderboard.map((item, index) => (
              <div
                key={item.name}
                className={
                  item.isPlayer
                    ? "worms-rank worms-rank-player"
                    : "worms-rank"
                }
              >
                <span>{index + 1}. {item.name}</span>
                <b>{item.score}</b>
              </div>
            ))}
          </div>

          <div
            className="worms-joystick"
            style={{
              left: joystickRef.current.active
                ? joystickRef.current.x
                : undefined,
              top: joystickRef.current.active
                ? joystickRef.current.y
                : undefined,
            }}
          >
            <div className="worms-joystick-inner" />
          </div>

          <button
            className={`worms-boost-btn ${boosting ? "active" : ""}`}
            onPointerDown={(e) => {
              e.preventDefault();
              startBoost();
            }}
            onPointerUp={stopBoost}
            onPointerLeave={stopBoost}
            onPointerCancel={stopBoost}
          >
            ⚡
            <span>BOOST</span>
          </button>
        </>
      )}

      {gameStatus === "ready" && (
        <div className="worms-overlay">
          <div className="worms-start-card">
            <div className="worms-logo">♛</div>

            <h1>THRONES</h1>
            <h2>WORMS ARENA</h2>

            <p>
              Eat food. Grow bigger. Become the arena champion.
            </p>

            <div className="worms-skin-section">
              <strong>CHOOSE YOUR WORM</strong>

              <div className="worms-skin-list">
                {SKINS.map((skin, index) => (
                  <button
                    key={skin.name}
                    className={
                      selectedSkin === index
                        ? "worms-skin selected"
                        : "worms-skin"
                    }
                    style={{ background: skin.color }}
                    onClick={() => setSelectedSkin(index)}
                    title={skin.name}
                  />
                ))}
              </div>

              <span>{SKINS[selectedSkin].name}</span>
            </div>

            <button
              className="worms-play-btn"
              onClick={startGame}
            >
              PLAY NOW
            </button>

            <div className="worms-instructions">
              <span>🕹️ Drag to move</span>
              <span>⚡ Hold to boost</span>
              <span>🍬 Eat food to grow</span>
            </div>
          </div>
        </div>
      )}

      {gameStatus === "over" && (
        <div className="worms-overlay">
          <div className="worms-start-card">
            <div className="worms-logo">💀</div>

            <h1>GAME OVER</h1>
            <h2>YOUR SCORE: {score}</h2>

            <p>
              {score > 0
                ? "Great battle! Try to beat your best score."
                : "Try again and become the arena champion."}
            </p>

            <div className="worms-best-score">
              BEST SCORE: {bestScore}
            </div>

            <button
              className="worms-play-btn"
              onClick={startGame}
            >
              PLAY AGAIN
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

    </main>
  );
}