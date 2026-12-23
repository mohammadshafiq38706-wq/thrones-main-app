// =====================================================
// THRONES SNAKE ARENA
// ENGINE PART 3
// RENDERING + SKINS + LEADERBOARD
// =====================================================

import {
  GameState,
  Worm,
} from "./worm-engine-part1";


// =====================================================
// COLORS
// =====================================================

const BACKGROUND = "#090D18";


// =====================================================
// SKIN SYSTEM
// =====================================================

export const applyWormSkin = (
  worm: Worm,
  skin: {
    color?: string;
    eyeColor?: string;
    trailColor?: string;
  }
) => {

  if (skin.color) {
    worm.color = skin.color;
  }

  if (skin.eyeColor) {
    worm.eyeColor = skin.eyeColor;
  }

  if (skin.trailColor) {
    worm.trailColor = skin.trailColor;
  }

};


// =====================================================
// PAUSE
// =====================================================

export const pauseGame = (
  game: GameState
) => {

  game.paused = true;

};


// =====================================================
// RESUME
// =====================================================

export const resumeGame = (
  game: GameState
) => {

  if (game.gameOver) return;

  game.paused = false;

  game.lastUpdate = Date.now();

};


// =====================================================
// RESTART
// =====================================================

export const restartGame = (
  game: GameState
) => {

  game.gameOver = false;

  game.paused = false;

  game.started = true;

  game.score = 0;

  game.elapsed = 0;

  game.player.alive = true;

  game.player.score = 0;

  game.player.boost = false;

  game.player.speed = game.player.baseSpeed;

  game.player.length = 12;

  game.player.segments = [];

  game.player.x = game.worldSize / 2;

  game.player.y = game.worldSize / 2;

  game.player.angle = 0;

  for (let i = 0; i < 12; i++) {

    game.player.segments.push({

      x: game.player.x - i * 8,

      y: game.player.y,

    });

  }

  game.bots.forEach((bot) => {

    bot.alive = true;

    bot.score = 0;

  });

  game.cameraX = game.player.x;

  game.cameraY = game.player.y;

  game.lastUpdate = Date.now();

};


// =====================================================
// BACKGROUND GRID
// =====================================================

const drawGrid = (
  ctx: CanvasRenderingContext2D,
  game: GameState
) => {

  const gridSize = 60;

  const startX =
    -game.cameraX % gridSize;

  const startY =
    -game.cameraY % gridSize;

  ctx.strokeStyle = "rgba(139,124,255,0.09)";

  ctx.lineWidth = 1;

  for (
    let x = startX;
    x < game.width;
    x += gridSize
  ) {

    ctx.beginPath();

    ctx.moveTo(x, 0);

    ctx.lineTo(x, game.height);

    ctx.stroke();

  }

  for (
    let y = startY;
    y < game.height;
    y += gridSize
  ) {

    ctx.beginPath();

    ctx.moveTo(0, y);

    ctx.lineTo(game.width, y);

    ctx.stroke();

  }

};


// =====================================================
// DRAW FOOD
// =====================================================

const drawFood = (
  ctx: CanvasRenderingContext2D,
  food: any,
  cameraX: number,
  cameraY: number
) => {

  const x = food.x - cameraX;

  const y = food.y - cameraY;

  ctx.save();

  ctx.shadowBlur = 15;

  ctx.shadowColor = food.color;

  ctx.fillStyle = food.color;

  ctx.beginPath();

  ctx.arc(
    x,
    y,
    food.radius,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.restore();

};


// =====================================================
// DRAW WORM
// =====================================================

const drawWorm = (
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  cameraX: number,
  cameraY: number
) => {

  if (!worm.alive) return;

  ctx.save();

  // Body segments.

  for (
    let i = worm.segments.length - 1;
    i >= 0;
    i--
  ) {

    const segment = worm.segments[i];

    const x = segment.x - cameraX;

    const y = segment.y - cameraY;

    const ratio =
      1 - i / Math.max(worm.segments.length, 1);

    const radius =
      worm.radius * (0.65 + ratio * 0.35);

    ctx.fillStyle = worm.color;

    ctx.shadowBlur = worm.boost ? 15 : 5;

    ctx.shadowColor = worm.trailColor;

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      radius,
      0,
      Math.PI * 2
    );

    ctx.fill();

  }


  // Head.

  const headX = worm.x - cameraX;

  const headY = worm.y - cameraY;

  ctx.shadowBlur = 18;

  ctx.shadowColor = worm.trailColor;

  ctx.fillStyle = worm.color;

  ctx.beginPath();

  ctx.arc(
    headX,
    headY,
    worm.radius + 2,
    0,
    Math.PI * 2
  );

  ctx.fill();


  // Eyes.

  const eyeDistance = worm.radius * 0.55;

  const eyeOffset = worm.radius * 0.5;

  const leftX =
    headX +
    Math.cos(worm.angle - 0.5) * eyeOffset;

  const leftY =
    headY +
    Math.sin(worm.angle - 0.5) * eyeOffset;

  const rightX =
    headX +
    Math.cos(worm.angle + 0.5) * eyeOffset;

  const rightY =
    headY +
    Math.sin(worm.angle + 0.5) * eyeOffset;

  ctx.shadowBlur = 0;

  ctx.fillStyle = worm.eyeColor;

  ctx.beginPath();

  ctx.arc(
    leftX,
    leftY,
    eyeDistance / 2,
    0,
    Math.PI * 2
  );

  ctx.arc(
    rightX,
    rightY,
    eyeDistance / 2,
    0,
    Math.PI * 2
  );

  ctx.fill();


  // Player name.

  ctx.font = "bold 12px Arial";

  ctx.textAlign = "center";

  ctx.fillStyle = "#F4F7FF";

  ctx.shadowBlur = 4;

  ctx.shadowColor = "#000000";

  ctx.fillText(
    worm.name,
    headX,
    headY - worm.radius - 12
  );

  ctx.restore();

};


// =====================================================
// MAIN RENDER
// =====================================================

export const renderGame = (
  ctx: CanvasRenderingContext2D,
  game: GameState
) => {

  const width = ctx.canvas.width;

  const height = ctx.canvas.height;

  game.width = width;

  game.height = height;

  ctx.clearRect(
    0,
    0,
    width,
    height
  );

  ctx.fillStyle = BACKGROUND;

  ctx.fillRect(
    0,
    0,
    width,
    height
  );


  // Camera offset.

  const cameraX =
    game.cameraX - width / 2;

  const cameraY =
    game.cameraY - height / 2;


  // Grid.

  ctx.save();

  drawGrid(
    ctx,
    game
  );

  ctx.restore();


  // Food.

  for (const food of game.foods) {

    drawFood(
      ctx,
      food,
      cameraX,
      cameraY
    );

  }


  // Worms.

  for (const worm of game.worms) {

    drawWorm(
      ctx,
      worm,
      cameraX,
      cameraY
    );

  }


  // World boundary.

  ctx.save();

  ctx.strokeStyle = "#8B7CFF";

  ctx.lineWidth = 5;

  ctx.strokeRect(

    -cameraX,

    -cameraY,

    game.worldSize,

    game.worldSize

  );

  ctx.restore();

};


// =====================================================
// LOCAL LEADERBOARD
// =====================================================

const LEADERBOARD_KEY =
  "thrones_snake_leaderboard";


export const getLocalLeaderboard = (): any[] => {

  if (typeof window === "undefined") {

    return [];

  }

  try {

    const raw = localStorage.getItem(
      LEADERBOARD_KEY
    );

    if (!raw) return [];

    const data = JSON.parse(raw);

    return Array.isArray(data)
      ? data
      : [];

  } catch {

    return [];

  }

};


// =====================================================
// SAVE LEADERBOARD
// =====================================================

export const saveLocalLeaderboard = (
  score: number
) => {

  if (typeof window === "undefined") return;

  const leaderboard =
    getLocalLeaderboard();

  leaderboard.push({

    name: "Player",

    score,

    date: new Date().toISOString(),

  });

  leaderboard.sort(
    (a, b) => b.score - a.score
  );

  localStorage.setItem(

    LEADERBOARD_KEY,

    JSON.stringify(
      leaderboard.slice(0, 10)
    )

  );

};

export {
  createGame,
  WormSoundManager,
} from "./worm-engine-part1";

export type {
  GameState,
  Worm,
} from "./worm-engine-part1";

export {
  updateGame,
  setPlayerDirection,
  setTouchDirection,
  setWormBoost,
} from "./worm-engine-part2";

export {
  renderGame,
  pauseGame,
  resumeGame,
  restartGame,
  getLocalLeaderboard,
  applyWormSkin,
  saveLocalLeaderboard,
} from "./worm-engine-part3";
// =====================================================
// END PART 3
// =====================================================