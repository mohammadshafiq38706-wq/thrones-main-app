// ============================================
// THRONES WORMS ARENA
// ULTIMATE GAME ENGINE V3-V12
// MIDNIGHT ROYAL EDITION
// ============================================

export interface Vector {
  x: number;
  y: number;
}

export interface Segment {
  x: number;
  y: number;
  radius: number;
}

export interface Food {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  points: number;
  emoji: string;
  type: string;
}

export interface PowerUp {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  type: "speed" | "shield" | "magnet" | "double";
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface Arena {
  width: number;
  height: number;
  background: string;
  gridColor: string;
  obstacles: Obstacle[];
}

export interface Worm {
  id: string;
  name: string;
  segments: Segment[];
  direction: Vector;
  targetDirection: Vector;
  color: string;
  eyeColor: string;
  trailColor: string;
  alive: boolean;
  boost: boolean;
  shield: boolean;
  score: number;
  speed: number;
  speedTime: number;
  magnetTime: number;
  doubleTime: number;
  level: number;
  xp: number;
  kills: number;
}

export interface GameSettings {
  sound: boolean;
  music: boolean;
  effects: boolean;
  showNames: boolean;
  batterySaver: boolean;
  joystickSide: "left" | "right";
}

export interface GameState {
  player: Worm;
  bots: Worm[];
  foods: Food[];
  powerUps: PowerUp[];
  arena: Arena;
  camera: Vector;
  score: number;
  elapsed: number;
  running: boolean;
  paused: boolean;
  gameOver: boolean;
  settings: GameSettings;
  highScore: number;
  foodCollected: number;
  lastFoodSpawn: number;
  lastPowerSpawn: number;
  particles: Particle[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  radius: number;
}

// ============================================
// CONSTANTS
// ============================================

const ARENA_WIDTH = 5000;
const ARENA_HEIGHT = 5000;

const MAX_FOOD = 180;
const MAX_POWERUPS = 12;
const MAX_PARTICLES = 180;

const FOOD_TYPES = [
  { emoji: "🍎", color: "#FF5252", points: 5 },
  { emoji: "🍊", color: "#FF9800", points: 5 },
  { emoji: "🍉", color: "#4CAF50", points: 8 },
  { emoji: "🍇", color: "#9C27B0", points: 8 },
  { emoji: "🍓", color: "#F44336", points: 6 },
  { emoji: "🍍", color: "#FFC107", points: 10 },
  { emoji: "🍔", color: "#D99A42", points: 15 },
  { emoji: "🍕", color: "#FF7043", points: 15 },
  { emoji: "🥪", color: "#C49A6C", points: 12 },
  { emoji: "🍩", color: "#E879F9", points: 12 },
  { emoji: "🍒", color: "#E91E63", points: 5 },
  { emoji: "🥝", color: "#8BC34A", points: 7 },
];

const BOT_NAMES = [
  "Royal King",
  "Shadow",
  "Thunder",
  "Neon Rider",
  "Dark Beast",
  "Purple Star",
  "Emerald",
  "Night Hunter",
  "Speed Master",
  "Dragon",
];

const WORM_COLORS = [
  "#8B7CFF",
  "#63E6BE",
  "#FF7043",
  "#29B6F6",
  "#F06292",
  "#FFD54F",
  "#AB47BC",
  "#26A69A",
];

// ============================================
// HELPERS
// ============================================

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const randomInt = (min: number, max: number) =>
  Math.floor(random(min, max + 1));

const distance = (
  a: Vector,
  b: Vector
) => Math.hypot(a.x - b.x, a.y - b.y);

const normalize = (v: Vector): Vector => {
  const length = Math.hypot(v.x, v.y);

  if (length < 0.0001) {
    return { x: 1, y: 0 };
  }

  return {
    x: v.x / length,
    y: v.y / length,
  };
};

const randomPosition = (arena: Arena): Vector => ({
  x: random(100, arena.width - 100),
  y: random(100, arena.height - 100),
});

// ============================================
// SOUND MANAGER
// ============================================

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

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  private tone(
    frequency: number,
    duration = 0.1,
    type: OscillatorType = "sine"
  ) {
    if (!this.enabled) return;

    const ctx = this.getContext();

    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.08, ctx.currentTime);

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();

    oscillator.stop(ctx.currentTime + duration);
  }

  eat() {
    this.tone(650, 0.08);
  }

  powerUp() {
    this.tone(900, 0.15, "triangle");
    setTimeout(() => this.tone(1200, 0.12), 100);
  }

  gameOver() {
    this.tone(250, 0.3, "sawtooth");
  }

  boost() {
    this.tone(420, 0.06);
  }

  start() {
    this.tone(520, 0.12);
  }

  destroy() {
    if (this.context) {
      void this.context.close();
      this.context = null;
    }
  }
}

// ============================================
// CREATE WORM
// ============================================

const createWorm = (
  name: string,
  x: number,
  y: number,
  color: string,
  isPlayer = false
): Worm => {
  const segments: Segment[] = [];

  for (let i = 0; i < 8; i++) {
    segments.push({
      x: x - i * 15,
      y,
      radius: 13 - i * 0.15,
    });
  }

  return {
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`,

    name,
    segments,

    direction: { x: 1, y: 0 },
    targetDirection: { x: 1, y: 0 },

    color,
    eyeColor: "#FFFFFF",
    trailColor: color,

    alive: true,
    boost: false,
    shield: false,

    score: 0,
    speed: isPlayer ? 3.2 : 2.6,

    speedTime: 0,
    magnetTime: 0,
    doubleTime: 0,

    level: 1,
    xp: 0,
    kills: 0,
  };
};

// ============================================
// CREATE FOOD
// ============================================

const createFood = (arena: Arena): Food => {
  const position = randomPosition(arena);

  const type =
    FOOD_TYPES[randomInt(0, FOOD_TYPES.length - 1)];

  return {
    id: `${Date.now()}-${Math.random()}`,
    x: position.x,
    y: position.y,
    radius: random(9, 14),
    color: type.color,
    points: type.points,
    emoji: type.emoji,
    type: type.emoji,
  };
};

// ============================================
// CREATE POWER-UP
// ============================================

const createPowerUp = (arena: Arena): PowerUp => {
  const position = randomPosition(arena);

  const types: PowerUp["type"][] = [
    "speed",
    "shield",
    "magnet",
    "double",
  ];

  const type = types[randomInt(0, 3)];

  const colors = {
    speed: "#FFB84D",
    shield: "#4CC9F0",
    magnet: "#8B7CFF",
    double: "#FF78BE",
  };

  return {
    id: `${Date.now()}-${Math.random()}`,
    x: position.x,
    y: position.y,
    radius: 17,
    color: colors[type],
    type,
  };
};

// ============================================
// CREATE ARENA
// ============================================

const createArena = (): Arena => ({
  width: ARENA_WIDTH,
  height: ARENA_HEIGHT,

  background: "#090D18",
  gridColor: "rgba(139,124,255,0.12)",

  obstacles: [],
});

// ============================================
// CREATE GAME
// ============================================

export const createGame = (
  arenaId = "classic"
): GameState => {
  const arena = createArena();

  const player = createWorm(
    "YOU",
    ARENA_WIDTH / 2,
    ARENA_HEIGHT / 2,
    "#8B7CFF",
    true
  );

  const bots: Worm[] = [];

  for (let i = 0; i < 10; i++) {
    const position = randomPosition(arena);

    bots.push(
      createWorm(
        BOT_NAMES[i],
        position.x,
        position.y,
        WORM_COLORS[i % WORM_COLORS.length]
      )
    );
  }

  const foods: Food[] = [];

  for (let i = 0; i < MAX_FOOD; i++) {
    foods.push(createFood(arena));
  }

  const powerUps: PowerUp[] = [];

  for (let i = 0; i < 5; i++) {
    powerUps.push(createPowerUp(arena));
  }

  return {
    player,
    bots,
    foods,
    powerUps,
    arena,

    camera: {
      x: player.segments[0].x,
      y: player.segments[0].y,
    },

    score: 0,
    elapsed: 0,

    running: false,
    paused: false,
    gameOver: false,

    settings: {
      sound: true,
      music: false,
      effects: true,
      showNames: true,
      batterySaver: false,
      joystickSide: "left",
    },

    highScore: 0,
    foodCollected: 0,

    lastFoodSpawn: 0,
    lastPowerSpawn: 0,

    particles: [],
  };
};

// ============================================
// MOVEMENT
// ============================================

const updateWormMovement = (
  worm: Worm,
  arena: Arena,
  delta: number
) => {
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const head = worm.segments[0];

  const desired = normalize(worm.targetDirection);

  const turnSpeed = Math.min(1, 0.12 * delta);

  worm.direction = normalize({
    x:
      worm.direction.x +
      (desired.x - worm.direction.x) * turnSpeed,

    y:
      worm.direction.y +
      (desired.y - worm.direction.y) * turnSpeed,
  });

  let speed = worm.speed;

  if (worm.speedTime > 0) speed *= 1.45;

  if (worm.boost) speed *= 1.65;

  const movement = speed * delta;

  const newHead = {
    x: head.x + worm.direction.x * movement,
    y: head.y + worm.direction.y * movement,
  };

  if (
    newHead.x < 15 ||
    newHead.y < 15 ||
    newHead.x > arena.width - 15 ||
    newHead.y > arena.height - 15
  ) {
    if (!worm.shield) {
      worm.alive = false;
      return;
    }

    newHead.x = Math.max(20, Math.min(arena.width - 20, newHead.x));
    newHead.y = Math.max(20, Math.min(arena.height - 20, newHead.y));
  }

  worm.segments.unshift({
    x: newHead.x,
    y: newHead.y,
    radius: 13,
  });

  while (worm.segments.length > 8 + worm.score / 10) {
    worm.segments.pop();
  }

  for (let i = 1; i < worm.segments.length; i++) {
    const segment = worm.segments[i];
    const previous = worm.segments[i - 1];

    const dx = previous.x - segment.x;
    const dy = previous.y - segment.y;

    const dist = Math.hypot(dx, dy);

    if (dist > 15) {
      const move = dist - 15;

      segment.x += (dx / dist) * move;
      segment.y += (dy / dist) * move;
    }
  }
};

// ============================================
// PLAYER DIRECTION
// ============================================

export const setPlayerDirection = (
  game: GameState,
  targetX: number,
  targetY: number
) => {
  if (game.gameOver || game.paused) return;

  const head = game.player.segments[0];

  if (!head) return;

  game.player.targetDirection = normalize({
    x: targetX - head.x,
    y: targetY - head.y,
  });
};

// ============================================
// TOUCH DIRECTION
// ============================================

export const setTouchDirection = (
  game: GameState,
  touchX: number,
  touchY: number,
  canvasWidth: number,
  canvasHeight: number
) => {
  if (game.gameOver || game.paused) return;

  const dx = touchX - canvasWidth / 2;
  const dy = touchY - canvasHeight / 2;

  if (Math.hypot(dx, dy) < 5) return;

  game.player.targetDirection = normalize({ x: dx, y: dy });
};

// ============================================
// BOOST
// ============================================

export const setWormBoost = (
  worm: Worm,
  enabled: boolean
) => {
  if (!worm.alive) return;

  worm.boost = enabled;
};

// ============================================
// BOT AI
// ============================================

const updateBot = (
  bot: Worm,
  foods: Food[],
  arena: Arena,
  delta: number
) => {
  if (!bot.alive || bot.segments.length === 0) return;

  const head = bot.segments[0];

  let nearestFood: Food | null = null;
  let nearestDistance = Infinity;

  for (const food of foods) {
    const dist = Math.hypot(
      food.x - head.x,
      food.y - head.y
    );

    if (dist < nearestDistance) {
      nearestDistance = dist;
      nearestFood = food;
    }
  }

  if (nearestFood) {
    bot.targetDirection = normalize({
      x: nearestFood.x - head.x,
      y: nearestFood.y - head.y,
    });
  }

  // Arena boundary avoidance

  const margin = 250;

  if (head.x < margin) {
    bot.targetDirection.x += 1;
  }

  if (head.x > arena.width - margin) {
    bot.targetDirection.x -= 1;
  }

  if (head.y < margin) {
    bot.targetDirection.y += 1;
  }

  if (head.y > arena.height - margin) {
    bot.targetDirection.y -= 1;
  }

  bot.targetDirection = normalize(bot.targetDirection);

  updateWormMovement(bot, arena, delta);
};

// ============================================
// PARTICLES
// ============================================

const addParticles = (
  game: GameState,
  x: number,
  y: number,
  color: string
) => {
  for (let i = 0; i < 7; i++) {
    game.particles.push({
      x,
      y,
      vx: random(-2, 2),
      vy: random(-2, 2),
      life: 30,
      color,
      radius: random(2, 5),
    });
  }

  if (game.particles.length > MAX_PARTICLES) {
    game.particles.splice(
      0,
      game.particles.length - MAX_PARTICLES
    );
  }
};

// ============================================
// FOOD COLLECTION
// ============================================

const collectFood = (
  worm: Worm,
  foods: Food[],
  game: GameState,
  sound?: WormSoundManager
) => {
  if (!worm.alive || !worm.segments.length) return;

  const head = worm.segments[0];

  for (let i = foods.length - 1; i >= 0; i--) {
    const food = foods[i];

    if (
      Math.hypot(
        head.x - food.x,
        head.y - food.y
      ) < 22 + food.radius
    ) {
      const multiplier = worm.doubleTime > 0 ? 2 : 1;

      worm.score += food.points * multiplier;
      worm.xp += food.points;

      worm.level = 1 + Math.floor(worm.xp / 100);

      foods.splice(i, 1);

      game.foodCollected++;

      addParticles(game, food.x, food.y, food.color);

      sound?.eat();
    }
  }
};

// ============================================
// POWER-UP COLLECTION
// ============================================

const collectPowerUps = (
  worm: Worm,
  powerUps: PowerUp[],
  sound?: WormSoundManager
) => {
  if (!worm.alive || !worm.segments.length) return;

  const head = worm.segments[0];

  for (let i = powerUps.length - 1; i >= 0; i--) {
    const power = powerUps[i];

    if (
      Math.hypot(
        head.x - power.x,
        head.y - power.y
      ) < 25 + power.radius
    ) {
      switch (power.type) {
        case "speed":
          worm.speedTime = 10000;
          break;

        case "shield":
          worm.shield = true;
          break;

        case "magnet":
          worm.magnetTime = 10000;
          break;

        case "double":
          worm.doubleTime = 10000;
          break;
      }

      powerUps.splice(i, 1);

      sound?.powerUp();
    }
  }
};

// ============================================
// TIMERS
// ============================================

const updateWormTimers = (
  worm: Worm,
  deltaMs: number
) => {
  worm.speedTime = Math.max(0, worm.speedTime - deltaMs);
  worm.magnetTime = Math.max(0, worm.magnetTime - deltaMs);
  worm.doubleTime = Math.max(0, worm.doubleTime - deltaMs);
};

// ============================================
// COLLISION
// ============================================

const checkCollisions = (
  worm: Worm,
  others: Worm[],
  game: GameState
) => {
  if (!worm.alive || worm.segments.length === 0) return;

  const head = worm.segments[0];

  for (const other of others) {
    if (!other.alive || other.id === worm.id) continue;

    for (let i = 3; i < other.segments.length; i++) {
      const segment = other.segments[i];

      if (
        Math.hypot(
          head.x - segment.x,
          head.y - segment.y
        ) < 17
      ) {
        if (worm.shield) {
          worm.shield = false;
          break;
        }

        worm.alive = false;

        // Dead worm drops food

        for (
          let j = 0;
          j < other.segments.length;
          j += 3
        ) {
          const body = other.segments[j];

          game.foods.push({
            id: `${Date.now()}-${Math.random()}`,
            x: body.x,
            y: body.y,
            radius: 12,
            color: other.color,
            points: 8,
            emoji: "✨",
            type: "bonus",
          });
        }

        break;
      }
    }
  }
};

// ============================================
// UPDATE GAME
// ============================================

export const updateGame = (
  game: GameState,
  delta: number,
  sound?: WormSoundManager
) => {
  if (
    game.gameOver ||
    game.paused ||
    !game.running
  ) {
    return;
  }

  // Accept milliseconds or frame-based delta.

  const deltaMs = delta > 10 ? delta : delta * 16.67;

  const frameDelta = Math.min(
    2,
    Math.max(0, deltaMs / 16.67)
  );

  game.elapsed += deltaMs;

  updateWormMovement(
    game.player,
    game.arena,
    frameDelta
  );

  for (const bot of game.bots) {
    updateBot(
      bot,
      game.foods,
      game.arena,
      frameDelta
    );
  }

  const allWorms = [game.player, ...game.bots];

  for (const worm of allWorms) {
    collectFood(worm, game.foods, game, sound);

    collectPowerUps(
      worm,
      game.powerUps,
      sound
    );

    updateWormTimers(worm, deltaMs);

    if (worm.magnetTime > 0) {
      const head = worm.segments[0];

      for (const food of game.foods) {
        const dist = Math.hypot(
          head.x - food.x,
          head.y - food.y
        );

        if (dist < 180) {
          food.x += (head.x - food.x) * 0.025;
          food.y += (head.y - food.y) * 0.025;
        }
      }
    }
  }

  // Collision detection

  for (const worm of allWorms) {
    checkCollisions(
      worm,
      allWorms,
      game
    );
  }

  // Food respawn

  if (game.foods.length < MAX_FOOD) {
    game.lastFoodSpawn += deltaMs;

    if (game.lastFoodSpawn > 250) {
      game.foods.push(createFood(game.arena));
      game.lastFoodSpawn = 0;
    }
  }

  // Power-up respawn

  if (game.powerUps.length < MAX_POWERUPS) {
    game.lastPowerSpawn += deltaMs;

    if (game.lastPowerSpawn > 5000) {
      game.powerUps.push(createPowerUp(game.arena));
      game.lastPowerSpawn = 0;
    }
  }

  // Particle updates

  game.particles = game.particles.filter(particle => {
    particle.x += particle.vx * frameDelta;
    particle.y += particle.vy * frameDelta;
    particle.life -= frameDelta;

    return particle.life > 0;
  });

  // Score

  game.score = game.player.score;

  // Camera follow

  const head = game.player.segments[0];

  if (head) {
    game.camera.x +=
      (head.x - game.camera.x) * 0.12;

    game.camera.y +=
      (head.y - game.camera.y) * 0.12;
  }

  // Game over

  if (!game.player.alive) {
    game.gameOver = true;
    game.running = false;

    sound?.gameOver();
  }
};

// ============================================
// DRAW FOOD
// ============================================

const drawFood = (
  ctx: CanvasRenderingContext2D,
  food: Food
) => {
  ctx.save();

  ctx.shadowColor = food.color;
  ctx.shadowBlur = 15;

  const gradient = ctx.createRadialGradient(
    food.x - 3,
    food.y - 3,
    1,
    food.x,
    food.y,
    food.radius
  );

  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.35, food.color);
  gradient.addColorStop(1, "#263047");

  ctx.fillStyle = gradient;

  ctx.beginPath();
  ctx.arc(food.x, food.y, food.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;

  ctx.font = `${food.radius * 1.8}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText(
    food.emoji,
    food.x,
    food.y
  );

  ctx.restore();
};

// ============================================
// DRAW POWER-UP
// ============================================

const drawPowerUp = (
  ctx: CanvasRenderingContext2D,
  power: PowerUp
) => {
  ctx.save();

  ctx.shadowColor = power.color;
  ctx.shadowBlur = 20;

  ctx.fillStyle = power.color;

  ctx.beginPath();
  ctx.arc(power.x, power.y, power.radius, 0, Math.PI * 2);
  ctx.fill();

  const symbols: Record<PowerUp["type"], string> = {
    speed: "⚡",
    shield: "◆",
    magnet: "◎",
    double: "2×",
  };

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText(
    symbols[power.type],
    power.x,
    power.y
  );

  ctx.restore();
};

// ============================================
// DRAW WORM
// ============================================

const drawWorm = (
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  showName: boolean
) => {
  if (!worm.alive || !worm.segments.length) return;

  ctx.save();

  const head = worm.segments[0];

  // Shield

  if (worm.shield) {
    ctx.beginPath();
    ctx.arc(head.x, head.y, 27, 0, Math.PI * 2);

    ctx.strokeStyle = "#4CC9F0";
    ctx.lineWidth = 4;
    ctx.shadowColor = "#4CC9F0";
    ctx.shadowBlur = 15;

    ctx.stroke();
  }

  // Trail

  ctx.strokeStyle = worm.trailColor;
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 35;
  ctx.lineCap = "round";
  ctx.beginPath();

  worm.segments.forEach((segment, index) => {
    if (index === 0) {
      ctx.moveTo(segment.x, segment.y);
    } else {
      ctx.lineTo(segment.x, segment.y);
    }
  });

  ctx.stroke();

  ctx.globalAlpha = 1;

  // Body

  for (let i = worm.segments.length - 1; i >= 0; i--) {
    const segment = worm.segments[i];

    const radius =
      segment.radius *
      (1 - (i / worm.segments.length) * 0.15);

    ctx.beginPath();
    ctx.arc(segment.x, segment.y, radius, 0, Math.PI * 2);

    ctx.fillStyle = worm.color;

    ctx.shadowColor = worm.color;
    ctx.shadowBlur = i === 0 ? 12 : 4;

    ctx.fill();

    // Highlight

    ctx.beginPath();

    ctx.arc(
      segment.x - radius * 0.25,
      segment.y - radius * 0.3,
      radius * 0.35,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fill();
  }

  // Eyes

  const angle = Math.atan2(
    worm.direction.y,
    worm.direction.x
  );

  for (const side of [-1, 1]) {
    const eyeX =
      head.x + Math.cos(angle + side * 0.55) * 8;

    const eyeY =
      head.y + Math.sin(angle + side * 0.55) * 8;

    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);

    ctx.fillStyle = worm.eyeColor;
    ctx.fill();

    ctx.beginPath();

    ctx.arc(
      eyeX + Math.cos(angle) * 2,
      eyeY + Math.sin(angle) * 2,
      2.5,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#111827";
    ctx.fill();
  }

  // Name
if (showName) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      worm.name,
      head.x,
      head.y - 30
    );
  }

  ctx.restore();
};

// ============================================
// DRAW ARENA
// ============================================

const drawArena = (
  ctx: CanvasRenderingContext2D,
  arena: Arena
) => {
  ctx.fillStyle = arena.background;

  ctx.fillRect(
    0,
    0,
    arena.width,
    arena.height
  );

  ctx.strokeStyle = arena.gridColor;
  ctx.lineWidth = 1;

  const gridSize = 100;

  for (let x = 0; x <= arena.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, arena.height);
    ctx.stroke();
  }

  for (let y = 0; y <= arena.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(arena.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#8B7CFF";
  ctx.lineWidth = 12;

  ctx.strokeRect(
    0,
    0,
    arena.width,
    arena.height
  );

  for (const obstacle of arena.obstacles) {
    ctx.fillStyle = obstacle.color;

    ctx.beginPath();

    ctx.roundRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height,
      14
    );

    ctx.fill();

    ctx.strokeStyle = "#8B7CFF";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
};

// ============================================
// RENDER GAME
// ============================================
export const renderGame = (
  ctx: CanvasRenderingContext2D,
  game: GameState,
  width: number,
  height: number,
  time = 0
) => {
  ctx.clearRect(0, 0, width, height);

  ctx.save();

  const cameraX = game.camera.x - width / 2;
  const cameraY = game.camera.y - height / 2;

  ctx.translate(-cameraX, -cameraY);

  drawArena(ctx, game.arena);

  for (const food of game.foods) {
    drawFood(ctx, food);
  }

  for (const power of game.powerUps) {
    drawPowerUp(ctx, power);
  }

  // Particles

  for (const particle of game.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / 30);

    ctx.fillStyle = particle.color;

    ctx.beginPath();

    ctx.arc(
      particle.x,
      particle.y,
      particle.radius,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.globalAlpha = 1;

  for (const bot of game.bots) {
    drawWorm(
      ctx,
      bot,
      game.settings.showNames
    );
  }

  drawWorm(
    ctx,
    game.player,
    game.settings.showNames
  );

  ctx.restore();

  void time;
};

// ============================================
// PAUSE / RESUME
// ============================================

export const pauseGame = (
  game: GameState
) => {
  if (game.gameOver) return;

  game.paused = true;
  game.running = false;
};

export const resumeGame = (
  game: GameState
) => {
  if (game.gameOver) return;

  game.paused = false;
  game.running = true;
};

// ============================================
// RESTART GAME
// ============================================

export const restartGame = (
  arenaId = "classic"
): GameState => {
  const game = createGame(arenaId);

  game.running = true;
  game.paused = false;
  game.gameOver = false;

  return game;
};

// ============================================
// LOCAL LEADERBOARD
// ============================================

export const getLocalLeaderboard = (
  game: GameState
): Worm[] => {
  return [
    game.player,
    ...game.bots,
  ]
    .filter(worm => worm.alive)
    .sort((a, b) => b.score - a.score);
};


// ============================================
// SKIN SUPPORT
// ============================================

export const applyWormSkin = (
  worm: Worm,
  color: string,
  eyeColor = "#FFFFFF",
  trailColor = color
) => {
  worm.color = color;
  worm.eyeColor = eyeColor;
  worm.trailColor = trailColor;
};

// ============================================
// ENGINE COMPLETE
// ============================================

