// =====================================================
// THRONES SNAKE ARENA
// ENGINE PART 1
// TYPES + GAME STATE + WORM CREATION
// =====================================================


// =====================================================
// TYPES
// =====================================================

export type Point = {
  x: number;
  y: number;
};


export type Worm = {
  id: string;
  name: string;

  x: number;
  y: number;

  angle: number;

  speed: number;

  baseSpeed: number;

  radius: number;

  length: number;

  score: number;

  color: string;

  eyeColor: string;

  trailColor: string;

  boost: boolean;

  alive: boolean;

  isBot: boolean;

  segments: Point[];

  targetX: number;

  targetY: number;
};


export type Food = {
  id: string;

  x: number;
  y: number;

  radius: number;

  color: string;

  value: number;
};


export type GameState = {

  width: number;

  height: number;

  player: Worm;

  worms: Worm[];

  bots: Worm[];

  foods: Food[];

  score: number;

  gameOver: boolean;

  paused: boolean;

  started: boolean;

  elapsed: number;

  lastUpdate: number;

  foodCount: number;

  maxFood: number;

  worldSize: number;

  cameraX: number;

  cameraY: number;

  activePowers: string[];

  particles: Point[];

};


// =====================================================
// CONSTANTS
// =====================================================

export const WORLD_SIZE = 3000;

export const MAX_FOOD = 180;

export const INITIAL_LENGTH = 12;

export const PLAYER_SPEED = 2.8;

export const BOOST_SPEED = 4.5;

export const WORM_RADIUS = 10;


// =====================================================
// RANDOM HELPERS
// =====================================================

const random = (
  min: number,
  max: number
) => {

  return Math.random() * (max - min) + min;

};


const randomId = () => {

  return (
    Math.random().toString(36).slice(2) +
    Date.now().toString(36)
  );

};


// =====================================================
// WORM CREATION
// =====================================================

export const createWorm = (
  options: Partial<Worm> = {}
): Worm => {

  const x = options.x ?? random(200, WORLD_SIZE - 200);

  const y = options.y ?? random(200, WORLD_SIZE - 200);

  const angle = options.angle ?? random(0, Math.PI * 2);

  const segments: Point[] = [];

  const length = options.length ?? INITIAL_LENGTH;

  for (let i = 0; i < length; i++) {

    segments.push({

      x: x - Math.cos(angle) * i * 8,

      y: y - Math.sin(angle) * i * 8,

    });

  }

  return {

    id: options.id ?? randomId(),

    name: options.name ?? "Player",

    x,

    y,

    angle,

    speed: options.speed ?? PLAYER_SPEED,

    baseSpeed: options.baseSpeed ?? PLAYER_SPEED,

    radius: options.radius ?? WORM_RADIUS,

    length,

    score: options.score ?? 0,

    color: options.color ?? "#63E6BE",

    eyeColor: options.eyeColor ?? "#FFFFFF",

    trailColor: options.trailColor ?? "#8B7CFF",

    boost: false,

    alive: true,

    isBot: options.isBot ?? false,

    segments,

    targetX: x,

    targetY: y,

  };

};


// =====================================================
// FOOD CREATION
// =====================================================

export const createFood = (): Food => {

  const colors = [

    "#63E6BE",

    "#8B7CFF",

    "#FFD166",

    "#FF6B6B",

    "#4DABF7",

    "#F783AC",

  ];

  return {

    id: randomId(),

    x: random(50, WORLD_SIZE - 50),

    y: random(50, WORLD_SIZE - 50),

    radius: random(4, 8),

    color: colors[
      Math.floor(Math.random() * colors.length)
    ],

    value: 1,

  };

};


// =====================================================
// AI BOT CREATION
// =====================================================

export const createBot = (
  index: number
): Worm => {

  const colors = [

    "#8B7CFF",

    "#FFD166",

    "#FF6B6B",

    "#4DABF7",

    "#F783AC",

  ];

  return createWorm({

    name: `AI Bot ${index + 1}`,

    color: colors[
      index % colors.length
    ],

    isBot: true,

    speed: 2.2,

    baseSpeed: 2.2,

    length: 10,

  });

};


// =====================================================
// SOUND MANAGER
// =====================================================

export class WormSoundManager {

  private context: AudioContext | null = null;

  private enabled = true;

  private getContext() {

    if (typeof window === "undefined") return null;

    if (!this.context) {

      const AudioContextClass =
        window.AudioContext ||
        (window as any).webkitAudioContext;

      if (!AudioContextClass) return null;

      this.context = new AudioContextClass();

    }

    if (this.context.state === "suspended") {

      void this.context.resume();

    }

    return this.context;

  }


  setEnabled(enabled: boolean) {

    this.enabled = enabled;

  }


  playTone(
    frequency = 440,
    duration = 0.08,
    volume = 0.04
  ) {

    if (!this.enabled) return;

    const context = this.getContext();

    if (!context) return;

    const oscillator =
      context.createOscillator();

    const gain =
      context.createGain();

    oscillator.frequency.value = frequency;

    oscillator.type = "sine";

    gain.gain.setValueAtTime(
      volume,
      context.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      context.currentTime + duration
    );

    oscillator.connect(gain);

    gain.connect(context.destination);

    oscillator.start();

    oscillator.stop(
      context.currentTime + duration
    );

  }


  eat() {

    this.playTone(650, 0.08, 0.04);

  }


  boost() {

    this.playTone(220, 0.12, 0.03);

  }


  gameOver() {

    this.playTone(110, 0.4, 0.05);

  }


  dispose() {

    if (this.context) {

      void this.context.close();

      this.context = null;

    }

  }

}


// =====================================================
// GAME CREATION
// =====================================================

export const createGame = (

  mode: string = "classic"

): GameState => {

  const player = createWorm({

    name: "You",

    color: "#63E6BE",

    eyeColor: "#FFFFFF",

    trailColor: "#8B7CFF",

    length: INITIAL_LENGTH,

  });

  const bots: Worm[] = [];

  for (let i = 0; i < 5; i++) {

    bots.push(createBot(i));

  }

  const foods: Food[] = [];

  for (let i = 0; i < MAX_FOOD; i++) {

    foods.push(createFood());

  }

  return {

    width: 900,

    height: 600,

    player,

    worms: [player, ...bots],

    bots,

    foods,

    score: 0,

    gameOver: false,

    paused: false,

    started: true,

    elapsed: 0,

    lastUpdate: Date.now(),

    foodCount: foods.length,

    maxFood: MAX_FOOD,

    worldSize: WORLD_SIZE,

    cameraX: player.x,

    cameraY: player.y,

    activePowers: [],

    particles: [],

  };

};
// =====================================================
// THRONES SNAKE ARENA
// ENGINE PART 2
// MOVEMENT + AI + FOOD + COLLISION
// =====================================================

import {
  GameState,
  Worm,
  Point,
  createFood,
} from "./worm-engine-part1";


// =====================================================
// DISTANCE
// =====================================================

const distance = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
) => {

  return Math.hypot(
    x2 - x1,
    y2 - y1
  );

};


// =====================================================
// PLAYER DIRECTION
// =====================================================

export const setPlayerDirection = (
  game: GameState,
  targetX: number,
  targetY: number
) => {

  if (
    game.gameOver ||
    game.paused ||
    !game.player.alive
  ) return;

  const player = game.player;

  const dx = targetX - player.x;
  const dy = targetY - player.y;

  if (Math.hypot(dx, dy) < 0.001) return;

  const targetAngle = Math.atan2(dy, dx);

  let difference =
    targetAngle - player.angle;

  while (difference > Math.PI) {
    difference -= Math.PI * 2;
  }

  while (difference < -Math.PI) {
    difference += Math.PI * 2;
  }

  // Prevent instant reverse direction.
  if (Math.abs(difference) > Math.PI * 0.85) {
    return;
  }

  player.angle = targetAngle;

  player.targetX = targetX;
  player.targetY = targetY;

};


// =====================================================
// TOUCH DIRECTION
// =====================================================

export const setTouchDirection = (
  game: GameState,
  targetX: number,
  targetY: number
) => {

  setPlayerDirection(
    game,
    targetX,
    targetY
  );

};


// =====================================================
// BOOST
// =====================================================

export const setWormBoost = (
  game: GameState,
  enabled: boolean
) => {

  const player = game.player;

  if (!player.alive || game.gameOver) return;

  player.boost = enabled;

  player.speed = enabled
    ? player.baseSpeed * 1.65
    : player.baseSpeed;

};


// =====================================================
// WORM MOVEMENT
// =====================================================

const moveWorm = (
  worm: Worm
) => {

  if (!worm.alive) return;

  const speed = worm.boost
    ? worm.baseSpeed * 1.65
    : worm.speed;

  worm.x += Math.cos(worm.angle) * speed;

  worm.y += Math.sin(worm.angle) * speed;

  worm.segments.unshift({

    x: worm.x,
    y: worm.y,

  });

  while (
    worm.segments.length > worm.length
  ) {

    worm.segments.pop();

  }

};


// =====================================================
// AI BOT
// =====================================================

const updateBotAI = (
  bot: Worm,
  game: GameState
) => {

  if (!bot.alive) return;

  // Find nearest food.

  let nearestFood = null;

  let nearestDistance = Infinity;

  for (const food of game.foods) {

    const d = distance(
      bot.x,
      bot.y,
      food.x,
      food.y
    );

    if (d < nearestDistance) {

      nearestDistance = d;

      nearestFood = food;

    }

  }

  if (nearestFood) {

    const desiredAngle = Math.atan2(

      nearestFood.y - bot.y,

      nearestFood.x - bot.x

    );

    let difference =
      desiredAngle - bot.angle;

    while (difference > Math.PI) {
      difference -= Math.PI * 2;
    }

    while (difference < -Math.PI) {
      difference += Math.PI * 2;
    }

    bot.angle += Math.max(
      -0.055,
      Math.min(0.055, difference)
    );

  }

  // Avoid world boundaries.

  const margin = 180;

  if (bot.x < margin) {
    bot.angle = 0;
  }

  if (bot.x > game.worldSize - margin) {
    bot.angle = Math.PI;
  }

  if (bot.y < margin) {
    bot.angle = Math.PI / 2;
  }

  if (bot.y > game.worldSize - margin) {
    bot.angle = -Math.PI / 2;
  }

};


// =====================================================
// FOOD COLLECTION
// =====================================================

const collectFood = (
  worm: Worm,
  game: GameState
) => {

  for (
    let i = game.foods.length - 1;
    i >= 0;
    i--
  ) {

    const food = game.foods[i];

    const d = distance(
      worm.x,
      worm.y,
      food.x,
      food.y
    );

    if (
      d < worm.radius + food.radius
    ) {

      worm.score += food.value;

      worm.length += food.value;

      if (!worm.isBot) {

        game.score = worm.score;

      }

      game.foods.splice(i, 1);

      game.foods.push(createFood());

    }

  }

};


// =====================================================
// COLLISION DETECTION
// =====================================================

const checkWorldCollision = (
  worm: Worm,
  game: GameState
) => {

  const margin = worm.radius;

  if (
    worm.x < margin ||
    worm.y < margin ||
    worm.x > game.worldSize - margin ||
    worm.y > game.worldSize - margin
  ) {

    worm.alive = false;

  }

};


const checkSelfCollision = (
  worm: Worm
) => {

  if (worm.segments.length < 15) return;

  for (
    let i = 12;
    i < worm.segments.length;
    i += 3
  ) {

    const segment = worm.segments[i];

    if (
      distance(
        worm.x,
        worm.y,
        segment.x,
        segment.y
      ) < worm.radius * 1.4
    ) {

      worm.alive = false;

      return;

    }

  }

};


// =====================================================
// WORM VS WORM COLLISION
// =====================================================

const checkWormCollision = (
  game: GameState
) => {

  for (const worm of game.worms) {

    if (!worm.alive) continue;

    for (const other of game.worms) {

      if (
        !other.alive ||
        other.id === worm.id
      ) continue;

      for (
        let i = 8;
        i < other.segments.length;
        i += 3
      ) {

        const segment = other.segments[i];

        if (
          distance(
            worm.x,
            worm.y,
            segment.x,
            segment.y
          ) < worm.radius + other.radius
        ) {

          worm.alive = false;

          break;

        }

      }

    }

  }

};


// =====================================================
// UPDATE GAME
// =====================================================

export const updateGame = (
  game: GameState
) => {

  if (
    game.gameOver ||
    game.paused
  ) return;

  const now = Date.now();

  const delta = Math.min(
    (now - game.lastUpdate) / 16.67,
    2
  );

  game.lastUpdate = now;

  game.elapsed += delta;


  // Update player movement.

  moveWorm(game.player);


  // Update AI.

  for (const bot of game.bots) {

    if (!bot.alive) continue;

    updateBotAI(bot, game);

    moveWorm(bot);

  }


  // Collect food.

  for (const worm of game.worms) {

    if (!worm.alive) continue;

    collectFood(worm, game);

  }


  // Collision checks.

  for (const worm of game.worms) {

    if (!worm.alive) continue;

    checkWorldCollision(worm, game);

    checkSelfCollision(worm);

  }


  checkWormCollision(game);


  // Camera follows player.

  game.cameraX +=
    (game.player.x - game.cameraX) * 0.12;

  game.cameraY +=
    (game.player.y - game.cameraY) * 0.12;


  // Game over.

  if (!game.player.alive) {

    game.gameOver = true;

    game.player.boost = false;

  }

};


// =====================================================
// END ENGINE PART 2
// =====================================================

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