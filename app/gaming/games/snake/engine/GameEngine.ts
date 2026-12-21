// ============================================
// THRONES WORMS ARENA - ULTIMATE GAME ENGINE
// Corrected Engine V3-V12
// PART 1 / 3
// ============================================

export type Vector = {
  x: number;
  y: number;
};

export type WormSegment = {
  x: number;
  y: number;
  radius: number;
};

export type Food = {
  id: string;
  x: number;
  y: number;
  radius: number;
  value: number;
  color: string;
};

export type PowerUpType =
  | "speed"
  | "shield"
  | "magnet"
  | "double";

export type PowerUp = {
  id: string;
  x: number;
  y: number;
  type: PowerUpType;
  radius: number;
  duration: number;
};

export type ArenaObstacle = {
  id: string;
  x: number;
  y: number;
  radius: number;
  type: "rock" | "tree" | "crystal" | "lava";
};

export type Worm = {
  id: string;
  name: string;
  isPlayer: boolean;
  isBot: boolean;

  x: number;
  y: number;
  angle: number;
  targetAngle: number;

  baseSpeed: number;
  speed: number;
  turnSpeed: number;

  score: number;
  kills: number;

  segments: WormSegment[];

  color: string;
  eyeColor: string;
  trailColor: string;
  skin: string;

  boost: boolean;
  alive: boolean;

  shieldTime: number;
  speedTime: number;
  magnetTime: number;
  doubleTime: number;

  aiTarget: Vector | null;
  aiUpdateTimer: number;
};

export type Arena = {
  id: string;
  name: string;
  theme: string;
  size: number;
  background: string;
  gridColor: string;
  obstacles: ArenaObstacle[];
};

export type GameSettings = {
  foodCount: number;
  botCount: number;
  worldSize: number;
  difficulty: "easy" | "normal" | "hard";
  soundEnabled: boolean;
};

export type GameState = {
  player: Worm;
  worms: Worm[];
  foods: Food[];
  powerUps: PowerUp[];
  arena: Arena;

  camera: Vector;

  running: boolean;
  paused: boolean;
  gameOver: boolean;

  elapsedTime: number;
  totalFoodEaten: number;
  highScore: number;
};

export const WORLD_SIZE = 5000;

export const FOOD_COLORS = [
  "#FF4D6D",
  "#FFD166",
  "#06D6A0",
  "#4CC9F0",
  "#B388FF",
  "#FF9F1C",
  "#F72585",
  "#A3E635",
  "#FFFFFF",
];

export const WORM_COLORS = [
  "#8B7CFF",
  "#63E6BE",
  "#FF6B9D",
  "#4CC9F0",
  "#FFD166",
  "#FF914D",
  "#C77DFF",
  "#80ED99",
];

export const EYE_COLORS = [
  "#FFFFFF",
  "#FFD166",
  "#63E6BE",
  "#FF9F1C",
];

export const TRAIL_COLORS = [
  "#8B7CFF",
  "#63E6BE",
  "#FF6B9D",
  "#4CC9F0",
  "#FFD166",
];

// ============================================
// BASIC HELPERS
// ============================================

export function random(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function distance(
  a: Vector,
  b: Vector
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;

  return Math.sqrt(dx * dx + dy * dy);
}

export function normalizeAngle(angle: number): number {
  while (angle > Math.PI) {
    angle -= Math.PI * 2;
  }

  while (angle < -Math.PI) {
    angle += Math.PI * 2;
  }

  return angle;
}

export function clamp(
  value: number,
  min: number,
  max: number
): number {
  return Math.max(min, Math.min(max, value));
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

// ============================================
// FOOD CREATION
// ============================================

export function createFood(
  worldSize: number = WORLD_SIZE
): Food {
  const radius = random(5, 11);

  return {
    id: createId("food"),
    x: random(80, worldSize - 80),
    y: random(80, worldSize - 80),
    radius,
    value: Math.max(1, Math.round(radius / 2)),
    color: randomItem(FOOD_COLORS),
  };
}

export function createFoods(
  count: number,
  worldSize: number = WORLD_SIZE
): Food[] {
  return Array.from(
    { length: count },
    () => createFood(worldSize)
  );
}

// ============================================
// POWER-UP CREATION
// ============================================

export function createPowerUp(
  worldSize: number = WORLD_SIZE
): PowerUp {
  const types: PowerUpType[] = [
    "speed",
    "shield",
    "magnet",
    "double",
  ];

  return {
    id: createId("power"),
    x: random(100, worldSize - 100),
    y: random(100, worldSize - 100),
    type: randomItem(types),
    radius: 18,
    duration: 8,
  };
}

// ============================================
// WORM CREATION
// ============================================

export function createWorm(
  options: {
    id?: string;
    name?: string;
    isPlayer?: boolean;
    isBot?: boolean;
    x?: number;
    y?: number;
    color?: string;
    eyeColor?: string;
    trailColor?: string;
    skin?: string;
  } = {}
): Worm {
  const x = options.x ?? WORLD_SIZE / 2;
  const y = options.y ?? WORLD_SIZE / 2;

  const color =
    options.color ?? randomItem(WORM_COLORS);

  const segments: WormSegment[] = [];

  for (let i = 0; i < 12; i++) {
    segments.push({
      x: x - i * 13,
      y,
      radius: Math.max(9, 15 - i * 0.25),
    });
  }

  return {
    id: options.id ?? createId("worm"),
    name: options.name ?? "Worm",

    isPlayer: options.isPlayer ?? false,
    isBot: options.isBot ?? true,

    x,
    y,

    angle: 0,
    targetAngle: 0,

    baseSpeed: 2.8,
    speed: 2.8,
    turnSpeed: 0.075,

    score: 0,
    kills: 0,

    segments,

    color,
    eyeColor: options.eyeColor ?? "#FFFFFF",
    trailColor: options.trailColor ?? color,
    skin: options.skin ?? "classic",

    boost: false,
    alive: true,

    shieldTime: 0,
    speedTime: 0,
    magnetTime: 0,
    doubleTime: 0,

    aiTarget: null,
    aiUpdateTimer: 0,
  };
}

// ============================================
// ARENA CREATION
// ============================================

export function createArena(
  arenaId: string = "classic"
): Arena {
  const arena: Arena = {
    id: arenaId,
    name: "Classic Arena",
    theme: "classic",
    size: WORLD_SIZE,
    background: "#101827",
    gridColor: "rgba(139,124,255,0.10)",
    obstacles: [],
  };

  if (arenaId === "jungle") {
    arena.name = "Jungle Arena";
    arena.theme = "jungle";
    arena.background = "#10251B";
    arena.gridColor = "rgba(99,230,190,0.10)";
  }

  if (arenaId === "lava") {
    arena.name = "Lava Arena";
    arena.theme = "lava";
    arena.background = "#28130F";
    arena.gridColor = "rgba(255,145,77,0.12)";
  }

  if (arenaId === "crystal") {
    arena.name = "Crystal Arena";
    arena.theme = "crystal";
    arena.background = "#17152D";
    arena.gridColor = "rgba(179,136,255,0.12)";
  }

  // Obstacles are kept away from the central spawn area.
  if (arenaId !== "classic") {
    const obstacleType =
      arenaId === "jungle"
        ? "tree"
        : arenaId === "lava"
          ? "lava"
          : "crystal";

    for (let i = 0; i < 35; i++) {
      const x = random(150, WORLD_SIZE - 150);
      const y = random(150, WORLD_SIZE - 150);

      if (
        distance(
          { x, y },
          { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 }
        ) < 450
      ) {
        continue;
      }

      arena.obstacles.push({
        id: createId("obstacle"),
        x,
        y,
        radius: random(25, 55),
        type: obstacleType,
      });
    }
  }

  return arena;
}

// ============================================
// GAME CREATION
// ============================================

export function createGame(
  settings: Partial<GameSettings> = {},
  arenaId: string = "classic"
): GameState {
  const finalSettings: GameSettings = {
    foodCount: settings.foodCount ?? 650,
    botCount: settings.botCount ?? 10,
    worldSize: settings.worldSize ?? WORLD_SIZE,
    difficulty: settings.difficulty ?? "normal",
    soundEnabled: settings.soundEnabled ?? true,
  };

  const player = createWorm({
    id: "player",
    name: "You",
    isPlayer: true,
    isBot: false,
    x: finalSettings.worldSize / 2,
    y: finalSettings.worldSize / 2,
    color: "#8B7CFF",
    eyeColor: "#FFFFFF",
    trailColor: "#63E6BE",
  });

  const bots: Worm[] = [];

  for (let i = 0; i < finalSettings.botCount; i++) {
    bots.push(
      createWorm({
        id: `bot_${i + 1}`,
        name: `Worm ${i + 1}`,
        isPlayer: false,
        isBot: true,
        x: random(250, finalSettings.worldSize - 250),
        y: random(250, finalSettings.worldSize - 250),
      })
    );
  }

  return {
    player,
    worms: [player, ...bots],

    foods: createFoods(
      finalSettings.foodCount,
      finalSettings.worldSize
    ),

    powerUps: Array.from(
      { length: 12 },
      () => createPowerUp(finalSettings.worldSize)
    ),

    arena: createArena(arenaId),

    camera: {
      x: player.x,
      y: player.y,
    },

    running: false,
    paused: false,
    gameOver: false,

    elapsedTime: 0,
    totalFoodEaten: 0,
    highScore: 0,
  };
}

// ============================================
// WORM MOVEMENT
// ============================================

export function moveWorm(
  worm: Worm,
  deltaFrames: number = 1
): void {
  if (!worm.alive) return;

  const frameScale = clamp(deltaFrames, 0, 3);

  // Smooth turning.
  const angleDifference = normalizeAngle(
    worm.targetAngle - worm.angle
  );

  worm.angle = normalizeAngle(
    worm.angle +
      clamp(
        angleDifference,
        -worm.turnSpeed * frameScale,
        worm.turnSpeed * frameScale
      )
  );

  // Boost consumes score instead of growing the worm.
  if (worm.boost && worm.score > 0) {
    worm.score = Math.max(
      0,
      worm.score - 0.08 * frameScale
    );
  }

  if (worm.boost && worm.score <= 0) {
    worm.boost = false;
  }

  const movementSpeed =
    worm.speed * (worm.boost ? 1.65 : 1);

  const newHead: WormSegment = {
    x:
      worm.segments[0].x +
      Math.cos(worm.angle) *
        movementSpeed *
        frameScale,

    y:
      worm.segments[0].y +
      Math.sin(worm.angle) *
        movementSpeed *
        frameScale,

    radius: 15,
  };

  worm.segments.unshift(newHead);

  // Always remove the tail during movement.
  // Food collection is responsible for growth.
  worm.segments.pop();

  worm.x = newHead.x;
  worm.y = newHead.y;
}

// ============================================
// FOOD COLLECTION
// ============================================

export function collectFood(
  worm: Worm,
  food: Food,
  doubleMultiplier: number = 1
): void {
  if (!worm.alive) return;

  const reward = food.value * doubleMultiplier;

  worm.score += reward;

  // Each collected food adds one body segment.
  const tail = worm.segments[
    worm.segments.length - 1
  ];

  worm.segments.push({
    x: tail.x,
    y: tail.y,
    radius: 14,
  });
}

// ============================================
// CAMERA FOLLOW
// ============================================

export function updateCamera(
  game: GameState,
  smoothing: number = 0.12
): void {
  const targetX = game.player.x;
  const targetY = game.player.y;

  game.camera.x +=
    (targetX - game.camera.x) * smoothing;

  game.camera.y +=
    (targetY - game.camera.y) * smoothing;
}

// ============================================
// END OF PART 1
// ============================================
// ============================================
// THRONES WORMS ARENA - ULTIMATE GAME ENGINE
// PART 2 / 3
// ============================================

// ============================================
// BOOST & FOOD DROP
// ============================================

export function dropFood(
  worm: Worm,
  foods: Food[],
  count: number = 3
): void {
  if (!worm.alive || worm.score < 1) return;

  const dropCount = Math.min(
    count,
    Math.floor(worm.score / 2)
  );

  for (let i = 0; i < dropCount; i++) {
    const tail =
      worm.segments[
        Math.max(0, worm.segments.length - 1 - i)
      ];

    foods.push({
      id: createId("dropped"),
      x: tail.x + random(-12, 12),
      y: tail.y + random(-12, 12),
      radius: 7,
      value: 2,
      color: worm.color,
    });
  }

  worm.score = Math.max(
    0,
    worm.score - dropCount * 0.5
  );
}

export function setWormBoost(
  worm: Worm,
  enabled: boolean
): void {
  if (!worm.alive) return;

  worm.boost =
    enabled && worm.score >= 1;
}

// ============================================
// POWER-UP MANAGEMENT
// ============================================

export function collectPowerUps(
  worm: Worm,
  powerUp: PowerUp
): void {
  if (!worm.alive) return;

  switch (powerUp.type) {
    case "speed":
      worm.speedTime = Math.max(
        worm.speedTime,
        powerUp.duration
      );
      break;

    case "shield":
      worm.shieldTime = Math.max(
        worm.shieldTime,
        powerUp.duration
      );
      break;

    case "magnet":
      worm.magnetTime = Math.max(
        worm.magnetTime,
        powerUp.duration
      );
      break;

    case "double":
      worm.doubleTime = Math.max(
        worm.doubleTime,
        powerUp.duration
      );
      break;
  }
}

export function updatePowerUpTimers(
  worm: Worm,
  deltaSeconds: number
): void {
  if (!worm.alive) return;

  const dt = Math.max(0, deltaSeconds);

  worm.speedTime = Math.max(
    0,
    worm.speedTime - dt
  );

  worm.shieldTime = Math.max(
    0,
    worm.shieldTime - dt
  );

  worm.magnetTime = Math.max(
    0,
    worm.magnetTime - dt
  );

  worm.doubleTime = Math.max(
    0,
    worm.doubleTime - dt
  );

  // Speed effect is applied from base speed.
  worm.speed =
    worm.baseSpeed *
    (worm.speedTime > 0 ? 1.45 : 1);
}

export function getFoodReward(
  worm: Worm,
  food: Food
): number {
  return food.value *
    (worm.doubleTime > 0 ? 2 : 1);
}

// ============================================
// MAGNET EFFECT
// ============================================

export function updateMagnet(
  worm: Worm,
  foods: Food[],
  deltaFrames: number = 1
): void {
  if (!worm.alive || worm.magnetTime <= 0) {
    return;
  }

  const head = worm.segments[0];
  const range = 260;
  const pull = 0.08 * clamp(deltaFrames, 0, 3);

  for (const food of foods) {
    const dx = head.x - food.x;
    const dy = head.y - food.y;

    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0 && dist < range) {
      food.x += (dx / dist) * pull * dist;
      food.y += (dy / dist) * pull * dist;
    }
  }
}

// ============================================
// COLLISION DETECTION
// ============================================

export function checkWallCollision(
  worm: Worm,
  worldSize: number = WORLD_SIZE
): boolean {
  const head = worm.segments[0];

  return (
    head.x < 15 ||
    head.y < 15 ||
    head.x > worldSize - 15 ||
    head.y > worldSize - 15
  );
}

export function checkSelfCollision(
  worm: Worm
): boolean {
  if (worm.segments.length < 8) return false;

  const head = worm.segments[0];

  for (
    let i = 7;
    i < worm.segments.length;
    i++
  ) {
    const segment = worm.segments[i];

    if (
      distance(head, segment) <
      head.radius + segment.radius - 5
    ) {
      return true;
    }
  }

  return false;
}

export function checkWormCollision(
  player: Worm,
  opponent: Worm
): boolean {
  if (
    !player.alive ||
    !opponent.alive ||
    player.id === opponent.id
  ) {
    return false;
  }

  const head = player.segments[0];

  for (
    let i = 2;
    i < opponent.segments.length;
    i++
  ) {
    const segment = opponent.segments[i];

    if (
      distance(head, segment) <
      head.radius + segment.radius - 4
    ) {
      return true;
    }
  }

  return false;
}

export function checkObstacleCollision(
  worm: Worm,
  obstacles: ArenaObstacle[]
): boolean {
  if (!worm.alive) return false;

  const head = worm.segments[0];

  for (const obstacle of obstacles) {
    if (
      distance(head, obstacle) <
      head.radius + obstacle.radius
    ) {
      return true;
    }
  }

  return false;
}

// ============================================
// BOT AI
// ============================================

export function updateBotAI(
  bot: Worm,
  foods: Food[],
  worldSize: number = WORLD_SIZE,
  difficulty: "easy" | "normal" | "hard" = "normal"
): void {
  if (!bot.alive) return;

  bot.aiUpdateTimer -= 1;

  if (
    bot.aiUpdateTimer > 0 &&
    bot.aiTarget
  ) {
    return;
  }

  bot.aiUpdateTimer =
    difficulty === "hard" ? 8 :
    difficulty === "normal" ? 14 : 22;

  let nearestFood: Food | null = null;
  let nearestDistance = Infinity;

  // Sample food positions to reduce CPU usage.
  const sampleStep = Math.max(
    1,
    Math.floor(foods.length / 100)
  );

  for (
    let i = 0;
    i < foods.length;
    i += sampleStep
  ) {
    const food = foods[i];

    const d = distance(
      { x: bot.x, y: bot.y },
      { x: food.x, y: food.y }
    );

    if (d < nearestDistance) {
      nearestDistance = d;
      nearestFood = food;
    }
  }

  if (nearestFood) {
    bot.aiTarget = {
      x: nearestFood.x,
      y: nearestFood.y,
    };
  } else {
    bot.aiTarget = {
      x: random(100, worldSize - 100),
      y: random(100, worldSize - 100),
    };
  }

  // Avoid arena boundaries.
  const margin = 300;

  if (bot.x < margin) {
    bot.aiTarget.x = worldSize * 0.65;
  }

  if (bot.x > worldSize - margin) {
    bot.aiTarget.x = worldSize * 0.35;
  }

  if (bot.y < margin) {
    bot.aiTarget.y = worldSize * 0.65;
  }

  if (bot.y > worldSize - margin) {
    bot.aiTarget.y = worldSize * 0.35;
  }
}

export function updateBot(
  bot: Worm,
  foods: Food[],
  deltaFrames: number = 1,
  worldSize: number = WORLD_SIZE,
  difficulty: "easy" | "normal" | "hard" = "normal"
): void {
  if (!bot.alive) return;

  updateBotAI(
    bot,
    foods,
    worldSize,
    difficulty
  );

  if (!bot.aiTarget) return;

  const dx = bot.aiTarget.x - bot.x;
  const dy = bot.aiTarget.y - bot.y;

  bot.targetAngle = Math.atan2(dy, dx);

  // Hard bots occasionally use boost.
  if (
    difficulty === "hard" &&
    bot.score > 15 &&
    Math.random() < 0.008
  ) {
    bot.boost = true;
  }

  if (bot.score <= 0) {
    bot.boost = false;
  }

  moveWorm(bot, deltaFrames);
}

// ============================================
// ELIMINATION & GAME CONTROL
// ============================================

export function eliminateWorm(
  worm: Worm,
  foods: Food[]
): void {
  if (!worm.alive) return;

  worm.alive = false;
  worm.boost = false;

  // Eliminated worm drops some of its score as food.
  const dropCount = Math.min(
    25,
    Math.floor(worm.score / 2)
  );

  for (let i = 0; i < dropCount; i++) {
    const segment =
      worm.segments[
        Math.min(
          i,
          worm.segments.length - 1
        )
      ];

    foods.push({
      id: createId("elimination"),
      x: segment.x + random(-15, 15),
      y: segment.y + random(-15, 15),
      radius: 8,
      value: 2,
      color: worm.color,
    });
  }
}

export function setDifficulty(
  game: GameState,
  difficulty: "easy" | "normal" | "hard"
): void {
  game.worms.forEach((worm) => {
    if (worm.isBot) {
      worm.aiUpdateTimer = 0;
      worm.aiTarget = null;
    }
  });
}

export function pauseGame(
  game: GameState
): void {
  if (!game.gameOver) {
    game.paused = true;
    game.running = false;
  }
}

export function resumeGame(
  game: GameState
): void {
  if (!game.gameOver) {
    game.paused = false;
    game.running = true;
  }
}

// ============================================
// END OF PART 2
// ============================================
// ============================================
// THRONES WORMS ARENA - ULTIMATE GAME ENGINE
// PART 3 / 3
// ============================================

// ============================================
// SOUND MANAGER
// ============================================

export class WormSoundManager {
  private context: AudioContext | null = null;
  enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") {
      return null;
    }

    try {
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
    } catch {
      return null;
    }
  }

  play(
    frequency: number,
    duration: number = 0.08,
    type: OscillatorType = "sine"
  ): void {
    const context = this.getContext();
    if (!context) return;

    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = type;
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(
        0.08,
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
    } catch {
      // Audio is optional.
    }
  }

  eat(): void {
    this.play(620, 0.07);
  }

  powerUp(): void {
    this.play(850, 0.16, "triangle");
  }

  boost(): void {
    this.play(180, 0.05, "sawtooth");
  }

  gameOver(): void {
    this.play(110, 0.4, "triangle");
  }

  toggle(enabled: boolean): void {
    this.enabled = enabled;
  }

  destroy(): void {
    if (this.context) {
      void this.context.close();
      this.context = null;
    }
  }
}

// ============================================
// CANVAS DRAW HELPERS
// ============================================

function drawGrid(
  ctx: CanvasRenderingContext2D,
  camera: Vector,
  width: number,
  height: number,
  gridColor: string
): void {
  const gridSize = 80;

  const startX =
    -((camera.x - width / 2) % gridSize);

  const startY =
    -((camera.y - height / 2) % gridSize);

  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;

  ctx.beginPath();

  for (
    let x = startX;
    x < width;
    x += gridSize
  ) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }

  for (
    let y = startY;
    y < height;
    y += gridSize
  ) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }

  ctx.stroke();
}

function drawFood(
  ctx: CanvasRenderingContext2D,
  food: Food,
  camera: Vector,
  width: number,
  height: number
): void {
  const x = food.x - camera.x + width / 2;
  const y = food.y - camera.y + height / 2;

  if (
    x < -30 ||
    y < -30 ||
    x > width + 30 ||
    y > height + 30
  ) {
    return;
  }

  const gradient = ctx.createRadialGradient(
    x - food.radius * 0.3,
    y - food.radius * 0.3,
    1,
    x,
    y,
    food.radius
  );

  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.35, food.color);
  gradient.addColorStop(1, food.color);

  ctx.beginPath();
  ctx.arc(
    x,
    y,
    food.radius,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = gradient;
  ctx.shadowColor = food.color;
  ctx.shadowBlur = 9;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  power: PowerUp,
  camera: Vector,
  width: number,
  height: number
): void {
  const x = power.x - camera.x + width / 2;
  const y = power.y - camera.y + height / 2;

  if (
    x < -40 ||
    y < -40 ||
    x > width + 40 ||
    y > height + 40
  ) {
    return;
  }

  const colors: Record<PowerUpType, string> = {
    speed: "#FFD166",
    shield: "#4CC9F0",
    magnet: "#FF6B9D",
    double: "#63E6BE",
  };

  const symbols: Record<PowerUpType, string> = {
    speed: "⚡",
    shield: "◆",
    magnet: "M",
    double: "2X",
  };

  const color = colors[power.type];

  ctx.save();

  ctx.beginPath();
  ctx.arc(x, y, power.radius, 0, Math.PI * 2);

  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#090D18";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(symbols[power.type], x, y);

  ctx.restore();
}

function drawWorm(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Vector,
  width: number,
  height: number
): void {
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const head = worm.segments[0];

  const screenX =
    head.x - camera.x + width / 2;

  const screenY =
    head.y - camera.y + height / 2;

  // Draw tail to head for smooth overlapping.
  for (
    let i = worm.segments.length - 1;
    i >= 0;
    i--
  ) {
    const segment = worm.segments[i];

    const x =
      segment.x - camera.x + width / 2;

    const y =
      segment.y - camera.y + height / 2;

    if (
      x < -50 ||
      y < -50 ||
      x > width + 50 ||
      y > height + 50
    ) {
      continue;
    }

    const gradient = ctx.createRadialGradient(
      x - segment.radius * 0.35,
      y - segment.radius * 0.35,
      1,
      x,
      y,
      segment.radius
    );

    gradient.addColorStop(0, "#FFFFFF");
    gradient.addColorStop(0.18, worm.color);
    gradient.addColorStop(1, worm.color);

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      segment.radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.stroke();
  }

  // Shield visual.
  if (worm.shieldTime > 0) {
    ctx.beginPath();

    ctx.arc(
      screenX,
      screenY,
      head.radius + 9,
      0,
      Math.PI * 2
    );

    ctx.strokeStyle = "#4CC9F0";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#4CC9F0";
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Eyes.
  const eyeOffset = 7;
  const eyeRadius = 4;

  const perpendicular = worm.angle + Math.PI / 2;

  for (const side of [-1, 1]) {
    const eyeX =
      screenX +
      Math.cos(worm.angle) * eyeOffset +
      Math.cos(perpendicular) * side * 6;

    const eyeY =
      screenY +
      Math.sin(worm.angle) * eyeOffset +
      Math.sin(perpendicular) * side * 6;

    ctx.beginPath();

    ctx.arc(
      eyeX,
      eyeY,
      eyeRadius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = worm.eyeColor;
    ctx.fill();

    ctx.beginPath();

    ctx.arc(
      eyeX + Math.cos(worm.angle) * 1.5,
      eyeY + Math.sin(worm.angle) * 1.5,
      1.8,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#090D18";
    ctx.fill();
  }

  // Player name.
  if (worm.isPlayer || worm.score > 15) {
    ctx.fillStyle = "#F4F7FF";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      worm.name,
      screenX,
      screenY - 29
    );
  }
}

// ============================================
// ARENA DRAWING
// ============================================

function drawArena(
  ctx: CanvasRenderingContext2D,
  game: GameState,
  width: number,
  height: number
): void {
  ctx.fillStyle = game.arena.background;
  ctx.fillRect(0, 0, width, height);

  drawGrid(
    ctx,
    game.camera,
    width,
    height,
    game.arena.gridColor
  );

  // World boundary.
  const worldLeft =
    -game.camera.x + width / 2;

  const worldTop =
    -game.camera.y + height / 2;

  ctx.strokeStyle = "#8B7CFF";
  ctx.lineWidth = 5;

  ctx.strokeRect(
    worldLeft,
    worldTop,
    game.arena.size,
    game.arena.size
  );

  // Obstacles.
  for (const obstacle of game.arena.obstacles) {
    const x =
      obstacle.x - game.camera.x + width / 2;

    const y =
      obstacle.y - game.camera.y + height / 2;

    if (
      x < -100 ||
      y < -100 ||
      x > width + 100 ||
      y > height + 100
    ) {
      continue;
    }

    const colors = {
      rock: "#687080",
      tree: "#287A50",
      crystal: "#A78BFA",
      lava: "#FF633D",
    };

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      obstacle.radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = colors[obstacle.type];
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// ============================================
// COMPLETE GAME RENDER
// ============================================

export function renderGame(
  ctx: CanvasRenderingContext2D,
  game: GameState,
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);

  drawArena(ctx, game, width, height);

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

  game.worms.forEach((worm) => {
    drawWorm(
      ctx,
      worm,
      game.camera,
      width,
      height
    );
  });
}

// ============================================
// GAME UPDATE
// ============================================

export function updateGame(
  game: GameState,
  deltaFrames: number = 1,
  difficulty: "easy" | "normal" | "hard" = "normal"
): void {
  if (
    !game.running ||
    game.paused ||
    game.gameOver
  ) {
    return;
  }

  const frameScale = clamp(deltaFrames, 0, 3);
  const deltaSeconds = frameScale / 60;

  game.elapsedTime += deltaSeconds;

  const player = game.player;

  // Player movement.
  moveWorm(player, frameScale);

  updatePowerUpTimers(player, deltaSeconds);
  updateMagnet(player, game.foods, frameScale);

  // Player food collection.
  for (let i = game.foods.length - 1; i >= 0; i--) {
    const food = game.foods[i];

    if (
      distance(player.segments[0], food) <
      player.segments[0].radius + food.radius
    ) {
      collectFood(
        player,
        food,
        player.doubleTime > 0 ? 2 : 1
      );

      game.foods.splice(i, 1);
      game.totalFoodEaten++;
    }
  }

  // Player power-up collection.
  for (
    let i = game.powerUps.length - 1;
    i >= 0;
    i--
  ) {
    const power = game.powerUps[i];

    if (
      distance(player.segments[0], power) <
      player.segments[0].radius + power.radius
    ) {
      collectPowerUps(player, power);
      game.powerUps.splice(i, 1);
    }
  }

  // Bots.
  for (const bot of game.worms) {
    if (bot.isPlayer || !bot.alive) continue;

    updatePowerUpTimers(bot, deltaSeconds);

    updateBot(
      bot,
      game.foods,
      frameScale,
      game.arena.size,
      difficulty
    );

    // Bot collects food.
    for (
      let i = game.foods.length - 1;
      i >= 0;
      i--
    ) {
      const food = game.foods[i];

      if (
        distance(bot.segments[0], food) <
        bot.segments[0].radius + food.radius
      ) {
        collectFood(
          bot,
          food,
          bot.doubleTime > 0 ? 2 : 1
        );

        game.foods.splice(i, 1);
      }
    }

    // Bot power-ups.
    for (
      let i = game.powerUps.length - 1;
      i >= 0;
      i--
    ) {
      const power = game.powerUps[i];

      if (
        distance(bot.segments[0], power) <
        bot.segments[0].radius + power.radius
      ) {
        collectPowerUps(bot, power);
        game.powerUps.splice(i, 1);
      }
    }
  }

  // Collision checks.
  for (const worm of game.worms) {
    if (!worm.alive) continue;

    const hitWall = checkWallCollision(
      worm,
      game.arena.size
    );

    const hitSelf = checkSelfCollision(worm);

    const hitObstacle = checkObstacleCollision(
      worm,
      game.arena.obstacles
    );

    let hitOther = false;

    for (const opponent of game.worms) {
      if (
        opponent.id === worm.id ||
        !opponent.alive
      ) {
        continue;
      }

      if (checkWormCollision(worm, opponent)) {
        hitOther = true;
        break;
      }
    }

    if (
      hitWall ||
      hitSelf ||
      hitObstacle ||
      hitOther
    ) {
      if (worm.shieldTime > 0) {
        worm.shieldTime = 0;
      } else {
        eliminateWorm(worm, game.foods);
      }
    }
  }

  // Replenish food and power-ups.
  while (game.foods.length < 650) {
    game.foods.push(createFood(game.arena.size));
  }

  while (game.powerUps.length < 12) {
    game.powerUps.push(
      createPowerUp(game.arena.size)
    );
  }

  updateCamera(game);

  if (!player.alive) {
    game.gameOver = true;
    game.running = false;
  }
}

// ============================================
// PLAYER CONTROLS
// ============================================

export function setPlayerDirection(
  game: GameState,
  targetX: number,
  targetY: number
): void {
  if (!game.player.alive) return;

  const dx = targetX - game.player.x;
  const dy = targetY - game.player.y;

  game.player.targetAngle = Math.atan2(dy, dx);
}

export function setTouchDirection(
  game: GameState,
  directionX: number,
  directionY: number
): void {
  if (!game.player.alive) return;

  if (
    Math.abs(directionX) < 0.01 &&
    Math.abs(directionY) < 0.01
  ) {
    return;
  }

  game.player.targetAngle = Math.atan2(
    directionY,
    directionX
  );
}

export function handleGameKey(
  game: GameState,
  key: string
): void {
  const normalizedKey = key.toLowerCase();

  const directions: Record<string, number> = {
    arrowup: -Math.PI / 2,
    w: -Math.PI / 2,
    arrowdown: Math.PI / 2,
    s: Math.PI / 2,
    arrowleft: Math.PI,
    a: Math.PI,
    arrowright: 0,
    d: 0,
  };

  if (normalizedKey in directions) {
    game.player.targetAngle =
      directions[normalizedKey];
  }

  if (
    normalizedKey === "shift" ||
    normalizedKey === " "
  ) {
    setWormBoost(game.player, true);
  }

  if (normalizedKey === "escape") {
    pauseGame(game);
  }
}

export function handleGameKeyUp(
  game: GameState,
  key: string
): void {
  const normalizedKey = key.toLowerCase();

  if (
    normalizedKey === "shift" ||
    normalizedKey === " "
  ) {
    setWormBoost(game.player, false);
  }
}

// ============================================
// LOCAL LEADERBOARD
// ============================================

export type LeaderboardEntry = {
  id: string;
  name: string;
  score: number;
  kills: number;
  isPlayer: boolean;
};

export function getLocalLeaderboard(
  game: GameState
): LeaderboardEntry[] {
  return game.worms
    .map((worm) => ({
      id: worm.id,
      name: worm.name,
      score: Math.floor(worm.score),
      kills: worm.kills,
      isPlayer: worm.isPlayer,
    }))
    .sort((a, b) => b.score - a.score);
}

// ============================================
// RESTART GAME
// ============================================

export function restartGame(
  settings: Partial<GameSettings> = {},
  arenaId: string = "classic"
): GameState {
  return createGame(settings, arenaId);
}

// ============================================
// END OF GAME ENGINE
// ============================================