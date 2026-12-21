// ============================================
// THRONES WORMS ARENA
// GAME ENGINE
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
  color: string;
  value: number;
};

export type PowerUp = {
  id: string;
  x: number;
  y: number;
  radius: number;
  type: "speed" | "shield" | "magnet" | "double";
  color: string;
};

export type ArenaObstacle = {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
};

export type Worm = {
  id: string;
  name: string;

  segments: WormSegment[];

  direction: Vector;
  targetDirection: Vector;

  speed: number;
  baseSpeed: number;

  score: number;
  length: number;

  color: string;
  secondaryColor: string;

  isBot: boolean;
  alive: boolean;

  boost: boolean;
  shield: boolean;

  magnetTime: number;
  speedTime: number;
  doubleTime: number;
};

export type Arena = {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  gridColor: string;
  obstacles: ArenaObstacle[];
};

export type GameSettings = {
  sound: boolean;
  vibration: boolean;
  showNames: boolean;
  difficulty: "easy" | "normal" | "hard";
};

export type GameState = {
  running: boolean;
  paused: boolean;
  gameOver: boolean;

  score: number;
  elapsedTime: number;

  player: Worm;
  bots: Worm[];

  foods: Food[];
  powerUps: PowerUp[];

  arena: Arena;
  settings: GameSettings;

  camera: Vector;
};

// ============================================
// CONSTANTS
// ============================================

const WORLD_SIZE = 5000;

const FOOD_COLORS = [
  "#FF5252",
  "#FF9800",
  "#FFEB3B",
  "#4CAF50",
  "#00BCD4",
  "#2196F3",
  "#9C27B0",
  "#FF4081",
];

const WORM_COLORS = [
  "#8B7CFF",
  "#63E6BE",
  "#FF6B6B",
  "#FFD166",
  "#4CC9F0",
  "#F72585",
  "#B8F35B",
];

const POWER_COLORS = {
  speed: "#FFD166",
  shield: "#4CC9F0",
  magnet: "#B388FF",
  double: "#FF70A6",
};

// ============================================
// HELPERS
// ============================================

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const randomItem = <T,>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)];

const distance = (
  a: Vector,
  b: Vector
): number => {
  return Math.hypot(a.x - b.x, a.y - b.y);
};

const normalize = (vector: Vector): Vector => {
  const length = Math.hypot(vector.x, vector.y) || 1;

  return {
    x: vector.x / length,
    y: vector.y / length,
  };
};

const createId = () =>
  Math.random().toString(36).slice(2, 11);

// ============================================
// ARENA SYSTEM
// ============================================

export const createArena = (
  arenaId = "classic"
): Arena => {
  const arena: Arena = {
    id: arenaId,
    name: "Classic Arena",
    width: WORLD_SIZE,
    height: WORLD_SIZE,
    background: "#090D18",
    gridColor: "rgba(139,124,255,0.08)",
    obstacles: [],
  };

  if (arenaId === "forest") {
    arena.name = "Mystic Forest";
    arena.background = "#0B1916";
    arena.gridColor = "rgba(99,230,190,0.08)";
  }

  if (arenaId === "neon") {
    arena.name = "Neon Arena";
    arena.background = "#100B20";
    arena.gridColor = "rgba(183,136,255,0.12)";
  }

  if (arenaId === "desert") {
    arena.name = "Desert Arena";
    arena.background = "#21170F";
    arena.gridColor = "rgba(255,209,102,0.08)";
  }

  if (arenaId === "obstacles") {
    arena.name = "Obstacle Arena";

    for (let i = 0; i < 18; i++) {
      arena.obstacles.push({
        x: random(300, WORLD_SIZE - 300),
        y: random(300, WORLD_SIZE - 300),
        width: random(80, 180),
        height: random(80, 180),
        color: "#29334B",
      });
    }
  }

  return arena;
};

// ============================================
// WORM CREATION
// ============================================

const createWorm = (
  name: string,
  x: number,
  y: number,
  color: string,
  isBot = false
): Worm => {
  const segments: WormSegment[] = [];

  for (let i = 0; i < 12; i++) {
    segments.push({
      x: x - i * 15,
      y,
      radius: Math.max(9, 17 - i * 0.25),
    });
  }

  return {
    id: createId(),
    name,

    segments,

    direction: {
      x: 1,
      y: 0,
    },

    targetDirection: {
      x: 1,
      y: 0,
    },

    speed: isBot ? 2.2 : 2.8,
    baseSpeed: isBot ? 2.2 : 2.8,

    score: 0,
    length: segments.length,

    color,
    secondaryColor: "#FFFFFF",

    isBot,
    alive: true,

    boost: false,
    shield: false,

    magnetTime: 0,
    speedTime: 0,
    doubleTime: 0,
  };
};

// ============================================
// FOOD CREATION
// ============================================

const createFood = (
  arena: Arena
): Food => {
  const value = Math.floor(random(1, 6));

  return {
    id: createId(),

    x: random(100, arena.width - 100),
    y: random(100, arena.height - 100),

    radius: random(5, 11),

    color: randomItem(FOOD_COLORS),

    value,
  };
};

// ============================================
// POWER-UP CREATION
// ============================================

const createPowerUp = (
  arena: Arena
): PowerUp => {
  const type = randomItem([
    "speed",
    "shield",
    "magnet",
    "double",
  ] as const);

  return {
    id: createId(),

    x: random(150, arena.width - 150),
    y: random(150, arena.height - 150),

    radius: 17,

    type,

    color: POWER_COLORS[type],
  };
};

// ============================================
// GAME CREATION
// ============================================

export const createGame = (
  arenaId = "classic"
): GameState => {
  const arena = createArena(arenaId);

  const player = createWorm(
    "YOU",
    WORLD_SIZE / 2,
    WORLD_SIZE / 2,
    "#8B7CFF"
  );

  const bots: Worm[] = [];

  for (let i = 0; i < 12; i++) {
    bots.push(
      createWorm(
        `Worm ${i + 1}`,
        random(300, WORLD_SIZE - 300),
        random(300, WORLD_SIZE - 300),
        randomItem(WORM_COLORS),
        true
      )
    );
  }

  const foods: Food[] = [];

  for (let i = 0; i < 350; i++) {
    foods.push(createFood(arena));
  }

  const powerUps: PowerUp[] = [];

  for (let i = 0; i < 12; i++) {
    powerUps.push(createPowerUp(arena));
  }

  return {
    running: false,
    paused: false,
    gameOver: false,

    score: 0,
    elapsedTime: 0,

    player,
    bots,

    foods,
    powerUps,

    arena,

    settings: {
      sound: true,
      vibration: true,
      showNames: true,
      difficulty: "normal",
    },

    camera: {
      x: player.segments[0].x,
      y: player.segments[0].y,
    },
  };
};

// ============================================
// PART 1 END
// PART 2 IS CONTINUED BELOW
// ============================================

// ============================================
// THRONES WORMS ARENA
// GAME ENGINE
// PART 2 / 3
// ============================================

// ============================================
// SOUND MANAGER
// ============================================

export class WormSoundManager {
  enabled = true;
  private audio: AudioContext | null = null;

  private getAudio() {
    if (typeof window === "undefined") return null;

    try {
      if (!this.audio) {
        const AudioContextClass =
          window.AudioContext ||
          (window as any).webkitAudioContext;

        if (!AudioContextClass) return null;

        this.audio = new AudioContextClass();
      }

      if (this.audio.state === "suspended") {
        void this.audio.resume();
      }

      return this.audio;
    } catch {
      return null;
    }
  }

  private play(
    frequency: number,
    duration: number,
    type: OscillatorType = "sine"
  ) {
    if (!this.enabled) return;

    const audio = this.getAudio();
    if (!audio) return;

    try {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.type = type;
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.08, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + duration
      );

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start();
      oscillator.stop(audio.currentTime + duration);
    } catch {
      // Audio unavailable
    }
  }

  eat() {
    this.play(620, 0.08, "sine");
  }

  boost() {
    this.play(180, 0.12, "sawtooth");
  }

  powerUp() {
    this.play(880, 0.2, "sine");
  }

  gameOver() {
    this.play(120, 0.5, "triangle");
  }

  dispose() {
    if (this.audio) {
      void this.audio.close();
      this.audio = null;
    }
  }
}

// ============================================
// FOOD REWARD
// ============================================

const getFoodReward = (
  food: Food,
  worm: Worm
) => {
  const multiplier =
    worm.doubleTime > 0 ? 2 : 1;

  return food.value * multiplier;
};

// ============================================
// WORM MOVEMENT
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

  const target = normalize(worm.targetDirection);

  const turnSpeed = Math.min(1, 0.12 * delta);

  worm.direction = normalize({
    x:
      worm.direction.x +
      (target.x - worm.direction.x) * turnSpeed,

    y:
      worm.direction.y +
      (target.y - worm.direction.y) * turnSpeed,
  });

  let speed = worm.baseSpeed;

  if (worm.speedTime > 0) {
    speed *= 1.5;
  }

  if (worm.boost) {
    speed *= 1.8;
  }

  worm.speed = speed;

  const movement = speed * delta;

  const newHead = {
    x: head.x + worm.direction.x * movement,
    y: head.y + worm.direction.y * movement,
  };

  if (
    newHead.x < 20 ||
    newHead.y < 20 ||
    newHead.x > arena.width - 20 ||
    newHead.y > arena.height - 20
  ) {
    worm.alive = false;
    return;
  }

  for (const obstacle of arena.obstacles) {
    const inside =
      newHead.x > obstacle.x &&
      newHead.x < obstacle.x + obstacle.width &&
      newHead.y > obstacle.y &&
      newHead.y < obstacle.y + obstacle.height;

    if (inside) {
      if (worm.shield) {
        worm.shield = false;
      } else {
        worm.alive = false;
        return;
      }
    }
  }

  const previousHead = {
    x: head.x,
    y: head.y,
  };

  head.x = newHead.x;
  head.y = newHead.y;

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

  void previousHead;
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

  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;

  const dx = touchX - centerX;
  const dy = touchY - centerY;

  if (Math.hypot(dx, dy) < 5) return;

  game.player.targetDirection = normalize({
    x: dx,
    y: dy,
  });
};

// ============================================
// BOOST SYSTEM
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
  if (!bot.alive || bot.segments.length === 0) {
    return;
  }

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
  } else {
    bot.targetDirection = normalize({
      x: random(-1, 1),
      y: random(-1, 1),
    });
  }

  updateWormMovement(bot, arena, delta);
};

// ============================================
// FOOD COLLECTION
// ============================================

const collectFood = (
  worm: Worm,
  foods: Food[],
  sound?: WormSoundManager
) => {
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const head = worm.segments[0];

  for (let i = foods.length - 1; i >= 0; i--) {
    const food = foods[i];

    const dist = Math.hypot(
      head.x - food.x,
      head.y - food.y
    );

    if (dist < 22 + food.radius) {
      const reward = getFoodReward(food, worm);

      worm.score += reward;
      worm.length += reward;

      const tail =
        worm.segments[worm.segments.length - 1];

      for (let j = 0; j < reward; j++) {
        worm.segments.push({
          x: tail.x,
          y: tail.y,
          radius: 15,
        });
      }

      foods.splice(i, 1);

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
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const head = worm.segments[0];

  for (let i = powerUps.length - 1; i >= 0; i--) {
    const power = powerUps[i];

    const dist = Math.hypot(
      head.x - power.x,
      head.y - power.y
    );

    if (dist < 25 + power.radius) {
      switch (power.type) {
        case "speed":
          worm.speedTime = 600;
          break;

        case "shield":
          worm.shield = true;
          break;

        case "magnet":
          worm.magnetTime = 600;
          break;

        case "double":
          worm.doubleTime = 600;
          break;
      }

      powerUps.splice(i, 1);

      sound?.powerUp();
    }
  }
};

// ============================================
// TIMER UPDATES
// ============================================

const updateWormTimers = (
  worm: Worm,
  delta: number
) => {
  worm.speedTime = Math.max(
    0,
    worm.speedTime - delta
  );

  worm.magnetTime = Math.max(
    0,
    worm.magnetTime - delta
  );

  worm.doubleTime = Math.max(
    0,
    worm.doubleTime - delta
  );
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
// PART 2 END
// PART 3 IS CONTINUED BELOW
// ============================================
// ============================================
// THRONES WORMS ARENA
// GAME ENGINE
// PART 3 / 3
// ============================================

// ============================================
// WORM COLLISION
// ============================================

const checkWormCollision = (
  worm: Worm,
  opponents: Worm[]
) => {
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const head = worm.segments[0];

  for (const opponent of opponents) {
    if (
      !opponent.alive ||
      opponent.segments.length < 5
    ) {
      continue;
    }

    for (
      let i = 3;
      i < opponent.segments.length;
      i++
    ) {
      const segment = opponent.segments[i];

      const dist = Math.hypot(
        head.x - segment.x,
        head.y - segment.y
      );

      if (dist < 18) {
        if (worm.shield) {
          worm.shield = false;
        } else {
          worm.alive = false;
        }

        return;
      }
    }
  }
};

// ============================================
// MAGNET POWER-UP
// ============================================

const applyMagnet = (
  worm: Worm,
  foods: Food[]
) => {
  if (
    worm.magnetTime <= 0 ||
    worm.segments.length === 0
  ) {
    return;
  }

  const head = worm.segments[0];

  for (const food of foods) {
    const dx = head.x - food.x;
    const dy = head.y - food.y;

    const dist = Math.hypot(dx, dy);

    if (dist < 180 && dist > 1) {
      food.x += (dx / dist) * 2;
      food.y += (dy / dist) * 2;
    }
  }
};

// ============================================
// GAME UPDATE
// ============================================

export const updateGame = (
  game: GameState,
  deltaFrames: number,
  sound?: WormSoundManager
) => {
  if (
    !game.running ||
    game.paused ||
    game.gameOver
  ) {
    return;
  }

  const delta = Math.min(
    Math.max(deltaFrames, 0),
    3
  );

  game.elapsedTime += delta / 60;

  // PLAYER MOVEMENT

  updateWormMovement(
    game.player,
    game.arena,
    delta
  );

  // PLAYER TIMERS

  updateWormTimers(game.player, delta);

  // BOT MOVEMENT

  for (const bot of game.bots) {
    updateBot(
      bot,
      game.foods,
      game.arena,
      delta
    );

    updateWormTimers(bot, delta);
  }

  // MAGNET

  applyMagnet(
    game.player,
    game.foods
  );

  // FOOD COLLECTION

  collectFood(
    game.player,
    game.foods,
    sound
  );

  for (const bot of game.bots) {
    collectFood(bot, game.foods);
  }

  // POWER-UP COLLECTION

  collectPowerUps(
    game.player,
    game.powerUps,
    sound
  );

  for (const bot of game.bots) {
    collectPowerUps(bot, game.powerUps);
  }

  // COLLISION

  checkWormCollision(
    game.player,
    game.bots
  );

  for (const bot of game.bots) {
    checkWormCollision(
      bot,
      [game.player, ...game.bots.filter(
        item => item.id !== bot.id
      )]
    );
  }

  // FOOD REFILL

  while (game.foods.length < 350) {
    game.foods.push(
      createFood(game.arena)
    );
  }

  // POWER-UP REFILL

  if (
    game.powerUps.length < 12 &&
    Math.random() < 0.01
  ) {
    game.powerUps.push(
      createPowerUp(game.arena)
    );
  }

  // PLAYER SCORE

  game.score = game.player.score;

  // CAMERA FOLLOW

  if (game.player.segments.length > 0) {
    const head = game.player.segments[0];

    game.camera.x +=
      (head.x - game.camera.x) * 0.12;

    game.camera.y +=
      (head.y - game.camera.y) * 0.12;
  }

  // GAME OVER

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
  ctx.shadowBlur = 12;

  const gradient = ctx.createRadialGradient(
    food.x - 3,
    food.y - 3,
    1,
    food.x,
    food.y,
    food.radius
  );

  gradient.addColorStop(0, "#FFFFFF");
  gradient.addColorStop(0.3, food.color);
  gradient.addColorStop(1, "#263047");

  ctx.fillStyle = gradient;

  ctx.beginPath();

  ctx.arc(
    food.x,
    food.y,
    food.radius,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.restore();
};

// ============================================
// DRAW POWER-UPS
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

  ctx.arc(
    power.x,
    power.y,
    power.radius,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const symbols: Record<PowerUp["type"], string> = {
    speed: "⚡",
    shield: "◆",
    magnet: "◎",
    double: "2×",
  };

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
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  ctx.save();

  // SHIELD EFFECT

  if (worm.shield) {
    const head = worm.segments[0];

    ctx.beginPath();

    ctx.arc(
      head.x,
      head.y,
      27,
      0,
      Math.PI * 2
    );

    ctx.strokeStyle = "#4CC9F0";
    ctx.lineWidth = 4;
    ctx.shadowColor = "#4CC9F0";
    ctx.shadowBlur = 15;

    ctx.stroke();
  }

  // WORM BODY

  for (
    let i = worm.segments.length - 1;
    i >= 0;
    i--
  ) {
    const segment = worm.segments[i];

    const radius =
      segment.radius *
      (1 - (i / worm.segments.length) * 0.15);

    ctx.beginPath();

    ctx.arc(
      segment.x,
      segment.y,
      radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = worm.color;

    ctx.shadowColor = worm.color;
    ctx.shadowBlur = i === 0 ? 12 : 4;

    ctx.fill();

    // BODY HIGHLIGHT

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

  // HEAD EYES

  const head = worm.segments[0];

  const angle = Math.atan2(
    worm.direction.y,
    worm.direction.x
  );

  const eyeOffset = 8;

  for (const side of [-1, 1]) {
    const eyeX =
      head.x +
      Math.cos(angle + side * 0.55) *
        eyeOffset;

    const eyeY =
      head.y +
      Math.sin(angle + side * 0.55) *
        eyeOffset;

    ctx.beginPath();

    ctx.arc(
      eyeX,
      eyeY,
      5,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#FFFFFF";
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

  // PLAYER / BOT NAME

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

  // GRID

  ctx.strokeStyle = arena.gridColor;
  ctx.lineWidth = 1;

  const gridSize = 100;

  for (
    let x = 0;
    x <= arena.width;
    x += gridSize
  ) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, arena.height);
    ctx.stroke();
  }

  for (
    let y = 0;
    y <= arena.height;
    y += gridSize
  ) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(arena.width, y);
    ctx.stroke();
  }

  // ARENA BORDER

  ctx.strokeStyle = "#8B7CFF";
  ctx.lineWidth = 12;

  ctx.strokeRect(
    0,
    0,
    arena.width,
    arena.height
  );

  // OBSTACLES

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

  const cameraX =
    game.camera.x - width / 2;

  const cameraY =
    game.camera.y - height / 2;

  ctx.translate(
    -cameraX,
    -cameraY
  );

  // ARENA

  drawArena(
    ctx,
    game.arena
  );

  // FOOD

  for (const food of game.foods) {
    drawFood(ctx, food);
  }

  // POWER-UPS

  for (const power of game.powerUps) {
    drawPowerUp(ctx, power);
  }

  // BOTS

  for (const bot of game.bots) {
    drawWorm(
      ctx,
      bot,
      game.settings.showNames
    );
  }

  // PLAYER

  drawWorm(
    ctx,
    game.player,
    game.settings.showNames
  );

  ctx.restore();

  void time;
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
    .sort(
      (a, b) => b.score - a.score
    );
};

// ============================================
// GAME ENGINE COMPLETE
// ============================================