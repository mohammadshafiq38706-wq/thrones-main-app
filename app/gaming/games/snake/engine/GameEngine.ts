// =====================================================
// THRONES WORMS ARENA
// ULTIMATE GAME ENGINE
// PART 1 OF 3
// =====================================================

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
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  value: number;
};

export type PowerUp = {
  id: number;
  x: number;
  y: number;
  type: "speed" | "shield" | "magnet" | "double";
  radius: number;
};

export type ArenaObstacle = {
  x: number;
  y: number;
  width: number;
  height: number;
  type: "rock" | "wall" | "tree";
};

export type Worm = {
  id: string;
  name: string;

  segments: WormSegment[];

  direction: number;
  targetDirection: number;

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

  aiTarget?: Vector;
};

export type Arena = {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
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

const WORLD_SIZE = 5000;

const FOOD_COLORS = [
  "#FF4D6D",
  "#FFD166",
  "#06D6A0",
  "#4CC9F0",
  "#B388FF",
  "#FF9F1C",
  "#F72585",
];

const WORM_COLORS = [
  "#8B7CFF",
  "#63E6BE",
  "#FF4D6D",
  "#FFD166",
  "#4CC9F0",
  "#F72585",
  "#FF9F1C",
];

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const distance = (a: Vector, b: Vector) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const normalizeAngle = (angle: number) => {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
};

// =====================================================
// FOOD GENERATOR
// =====================================================

export function createFood(id: number): Food {
  return {
    id,
    x: random(100, WORLD_SIZE - 100),
    y: random(100, WORLD_SIZE - 100),
    radius: random(5, 12),
    color:
      FOOD_COLORS[
        Math.floor(random(0, FOOD_COLORS.length))
      ],
    value: Math.floor(random(1, 6)),
  };
}

// =====================================================
// POWER-UP GENERATOR
// =====================================================

export function createPowerUp(id: number): PowerUp {
  const types: PowerUp["type"][] = [
    "speed",
    "shield",
    "magnet",
    "double",
  ];

  return {
    id,
    x: random(200, WORLD_SIZE - 200),
    y: random(200, WORLD_SIZE - 200),
    type: types[Math.floor(random(0, types.length))],
    radius: 18,
  };
}

// =====================================================
// WORM GENERATOR
// =====================================================

export function createWorm(
  id: string,
  name: string,
  isBot = false
): Worm {
  const x = random(500, WORLD_SIZE - 500);
  const y = random(500, WORLD_SIZE - 500);

  const segments: WormSegment[] = [];

  for (let i = 0; i < 15; i++) {
    segments.push({
      x: x - i * 12,
      y,
      radius: 13,
    });
  }

  const color =
    WORM_COLORS[
      Math.floor(random(0, WORM_COLORS.length))
    ];

  return {
    id,
    name,
    segments,

    direction: 0,
    targetDirection: 0,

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
}

// =====================================================
// ARENA GENERATOR
// =====================================================

export function createArena(
  arenaId = "classic"
): Arena {
  const arenas: Record<string, Arena> = {
    classic: {
      id: "classic",
      name: "Classic Arena",
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      background: "#10182A",
      obstacles: [],
    },

    jungle: {
      id: "jungle",
      name: "Jungle Arena",
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      background: "#10251D",
      obstacles: [],
    },

    lava: {
      id: "lava",
      name: "Lava Arena",
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      background: "#301313",
      obstacles: [],
    },

    crystal: {
      id: "crystal",
      name: "Crystal Arena",
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      background: "#17152E",
      obstacles: [],
    },
  };

  const selected = arenas[arenaId] || arenas.classic;

  if (selected.id === "jungle") {
    selected.obstacles = Array.from(
      { length: 35 },
      () => ({
        x: random(200, WORLD_SIZE - 200),
        y: random(200, WORLD_SIZE - 200),
        width: 35,
        height: 35,
        type: "tree" as const,
      })
    );
  }

  if (selected.id === "lava") {
    selected.obstacles = Array.from(
      { length: 25 },
      () => ({
        x: random(200, WORLD_SIZE - 200),
        y: random(200, WORLD_SIZE - 200),
        width: 55,
        height: 55,
        type: "rock" as const,
      })
    );
  }

  return selected;
}

// =====================================================
// GAME INITIALIZATION
// =====================================================

export function createGame(
  arenaId = "classic"
): GameState {
  const player = createWorm(
    "player",
    "You",
    false
  );

  const bots = Array.from(
    { length: 10 },
    (_, index) =>
      createWorm(
        `bot-${index + 1}`,
        `Bot ${index + 1}`,
        true
      )
  );

  const foods = Array.from(
    { length: 650 },
    (_, index) => createFood(index + 1)
  );

  const powerUps = Array.from(
    { length: 15 },
    (_, index) => createPowerUp(index + 1)
  );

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

    arena: createArena(arenaId),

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
}

// =====================================================
// WORM MOVEMENT
// =====================================================

export function moveWorm(
  worm: Worm,
  deltaTime: number
): void {
  if (!worm.alive) return;

  const head = worm.segments[0];

  const angleDifference = normalizeAngle(
    worm.targetDirection - worm.direction
  );

  worm.direction += Math.max(
    -0.08,
    Math.min(0.08, angleDifference)
  );

  const speed =
    worm.boost && worm.score > 0
      ? worm.baseSpeed * 1.7
      : worm.baseSpeed;

  const movement = speed * deltaTime;

  const newHead: WormSegment = {
    x: head.x + Math.cos(worm.direction) * movement,
    y: head.y + Math.sin(worm.direction) * movement,
    radius: 13,
  };

  worm.segments.unshift(newHead);

  if (!worm.boost) {
    worm.segments.pop();
  } else {
    worm.score = Math.max(0, worm.score - 0.02);
  }

  worm.length = worm.segments.length;
}

// =====================================================
// FOOD COLLECTION
// =====================================================

export function collectFood(
  worm: Worm,
  foods: Food[]
): number {
  const head = worm.segments[0];

  let earned = 0;

  for (let i = foods.length - 1; i >= 0; i--) {
    const food = foods[i];

    const d = distance(
      { x: head.x, y: head.y },
      { x: food.x, y: food.y }
    );

    if (d < head.radius + food.radius) {
      earned += food.value;

      worm.score += food.value;

      worm.segments.push({
        ...worm.segments[worm.segments.length - 1],
      });

      foods.splice(i, 1);
    }
  }

  return earned;
}

// =====================================================
// CAMERA FOLLOW
// =====================================================

export function updateCamera(
  game: GameState
): void {
  const head = game.player.segments[0];

  game.camera.x +=
    (head.x - game.camera.x) * 0.08;

  game.camera.y +=
    (head.y - game.camera.y) * 0.08;
}

// =====================================================
// THRONES WORMS ARENA
// GAME ENGINE
// PART 2 OF 3
// =====================================================

// =====================================================
// 1. FOOD DROP SYSTEM
// =====================================================

export function dropFood(
  worm: Worm,
  foods: Food[],
  count = 8
): void {
  if (!worm.alive) return;

  const head = worm.segments[0];

  const dropCount = Math.min(
    count,
    Math.max(0, worm.segments.length - 5)
  );

  for (let i = 0; i < dropCount; i++) {
    const segment =
      worm.segments[
        Math.min(
          worm.segments.length - 1,
          i + 4
        )
      ];

    foods.push({
      id: Date.now() + Math.floor(Math.random() * 1000000) + i,
      x: segment.x + random(-15, 15),
      y: segment.y + random(-15, 15),
      radius: 8,
      color: worm.color,
      value: 2,
    });
  }

  worm.segments.splice(
    -dropCount,
    dropCount
  );

  worm.score = Math.max(
    0,
    worm.score - dropCount * 2
  );

  worm.length = worm.segments.length;
}

// =====================================================
// 2. BOOST SYSTEM
// =====================================================

export function setWormBoost(
  worm: Worm,
  enabled: boolean
): void {
  if (!worm.alive) {
    worm.boost = false;
    return;
  }

  worm.boost = enabled && worm.score >= 1;
}

// =====================================================
// 3. POWER-UP COLLECTION
// =====================================================

export function collectPowerUps(
  worm: Worm,
  powerUps: PowerUp[]
): string[] {
  const head = worm.segments[0];

  const collected: string[] = [];

  for (let i = powerUps.length - 1; i >= 0; i--) {
    const power = powerUps[i];

    if (
      distance(
        { x: head.x, y: head.y },
        { x: power.x, y: power.y }
      ) < head.radius + power.radius
    ) {
      if (power.type === "speed") {
        worm.speedTime = 8;
      }

      if (power.type === "shield") {
        worm.shield = true;
      }

      if (power.type === "magnet") {
        worm.magnetTime = 10;
      }

      if (power.type === "double") {
        worm.doubleTime = 10;
      }

      collected.push(power.type);

      powerUps.splice(i, 1);
    }
  }

  return collected;
}

// =====================================================
// 4. POWER-UP TIMERS
// =====================================================

export function updatePowerUpTimers(
  worm: Worm,
  deltaTime: number
): void {
  worm.speedTime = Math.max(
    0,
    worm.speedTime - deltaTime
  );

  worm.magnetTime = Math.max(
    0,
    worm.magnetTime - deltaTime
  );

  worm.doubleTime = Math.max(
    0,
    worm.doubleTime - deltaTime
  );

  if (worm.speedTime > 0) {
    worm.speed = worm.baseSpeed * 1.5;
  } else {
    worm.speed = worm.baseSpeed;
  }
}

// =====================================================
// 5. MAGNET FOOD SYSTEM
// =====================================================

export function updateMagnet(
  worm: Worm,
  foods: Food[],
  deltaTime: number
): void {
  if (worm.magnetTime <= 0) return;

  const head = worm.segments[0];

  const range = 240;
  const pullSpeed = 180 * deltaTime;

  for (const food of foods) {
    const dx = head.x - food.x;
    const dy = head.y - food.y;

    const d = Math.hypot(dx, dy);

    if (d > 0 && d < range) {
      food.x += (dx / d) * pullSpeed;
      food.y += (dy / d) * pullSpeed;
    }
  }
}

// =====================================================
// 6. DOUBLE SCORE
// =====================================================

export function getFoodReward(
  worm: Worm,
  food: Food
): number {
  return food.value * (
    worm.doubleTime > 0 ? 2 : 1
  );
}

// =====================================================
// 7. WALL COLLISION
// =====================================================

export function checkWallCollision(
  worm: Worm,
  arena: Arena
): boolean {
  if (!worm.alive) return false;

  const head = worm.segments[0];

  return (
    head.x <= 0 ||
    head.y <= 0 ||
    head.x >= arena.width ||
    head.y >= arena.height
  );
}

// =====================================================
// 8. SELF COLLISION
// =====================================================

export function checkSelfCollision(
  worm: Worm
): boolean {
  if (!worm.alive) return false;

  const head = worm.segments[0];

  for (
    let i = 8;
    i < worm.segments.length;
    i++
  ) {
    const segment = worm.segments[i];

    if (
      distance(
        { x: head.x, y: head.y },
        { x: segment.x, y: segment.y }
      ) < head.radius + segment.radius * 0.65
    ) {
      return true;
    }
  }

  return false;
}

// =====================================================
// 9. WORM COLLISION
// =====================================================

export function checkWormCollision(
  player: Worm,
  opponents: Worm[]
): Worm | null {
  if (!player.alive) return null;

  const head = player.segments[0];

  for (const opponent of opponents) {
    if (
      !opponent.alive ||
      opponent.id === player.id
    ) {
      continue;
    }

    for (
      let i = 2;
      i < opponent.segments.length;
      i++
    ) {
      const segment = opponent.segments[i];

      if (
        distance(
          { x: head.x, y: head.y },
          { x: segment.x, y: segment.y }
        ) <
        head.radius + segment.radius * 0.7
      ) {
        return opponent;
      }
    }
  }

  return null;
}

// =====================================================
// 10. ARENA OBSTACLE COLLISION
// =====================================================

export function checkObstacleCollision(
  worm: Worm,
  arena: Arena
): boolean {
  const head = worm.segments[0];

  for (const obstacle of arena.obstacles) {
    const nearestX = Math.max(
      obstacle.x,
      Math.min(head.x, obstacle.x + obstacle.width)
    );

    const nearestY = Math.max(
      obstacle.y,
      Math.min(head.y, obstacle.y + obstacle.height)
    );

    const dx = head.x - nearestX;
    const dy = head.y - nearestY;

    if (
      Math.hypot(dx, dy) < head.radius
    ) {
      return true;
    }
  }

  return false;
}

// =====================================================
// 11. BOT AI TARGET SELECTION
// =====================================================

export function updateBotAI(
  bot: Worm,
  foods: Food[],
  opponents: Worm[],
  arena: Arena,
  deltaTime: number
): void {
  if (!bot.alive) return;

  const head = bot.segments[0];

  let target: Vector | null = null;

  let nearestDistance = Infinity;

  // Find nearest food.
  for (const food of foods) {
    const d = distance(
      { x: head.x, y: head.y },
      { x: food.x, y: food.y }
    );

    if (d < nearestDistance) {
      nearestDistance = d;

      target = {
        x: food.x,
        y: food.y,
      };
    }
  }

  // Avoid nearby opponents.
  let avoidX = 0;
  let avoidY = 0;

  for (const opponent of opponents) {
    if (!opponent.alive) continue;

    const otherHead = opponent.segments[0];

    const dx = head.x - otherHead.x;
    const dy = head.y - otherHead.y;

    const d = Math.hypot(dx, dy);

    if (d > 0 && d < 160) {
      avoidX += dx / d;
      avoidY += dy / d;
    }
  }

  // Avoid arena edges.
  const edgeMargin = 350;

  if (head.x < edgeMargin) avoidX += 2;
  if (head.x > arena.width - edgeMargin) avoidX -= 2;

  if (head.y < edgeMargin) avoidY += 2;
  if (head.y > arena.height - edgeMargin) avoidY -= 2;

  if (target) {
    const dx = target.x - head.x;
    const dy = target.y - head.y;

    const desiredAngle = Math.atan2(
      dy + avoidY * 180,
      dx + avoidX * 180
    );

    bot.targetDirection = desiredAngle;
  } else {
    bot.targetDirection +=
      random(-0.4, 0.4) * deltaTime;
  }
}

// =====================================================
// 12. BOT DECISION SYSTEM
// =====================================================

export function updateBot(
  bot: Worm,
  foods: Food[],
  opponents: Worm[],
  arena: Arena,
  deltaTime: number
): void {
  if (!bot.alive) return;

  updateBotAI(
    bot,
    foods,
    opponents,
    arena,
    deltaTime
  );

  if (
    bot.score > 15 &&
    Math.random() < 0.005
  ) {
    bot.boost = true;
  } else if (Math.random() < 0.02) {
    bot.boost = false;
  }
}

// =====================================================
// 13. WORM DEATH AND FOOD DROP
// =====================================================

export function eliminateWorm(
  worm: Worm,
  foods: Food[]
): void {
  if (!worm.alive) return;

  worm.alive = false;
  worm.boost = false;

  for (
    let i = 0;
    i < worm.segments.length;
    i += 2
  ) {
    const segment = worm.segments[i];

    foods.push({
      id:
        Date.now() +
        Math.floor(Math.random() * 1000000) +
        i,

      x: segment.x,
      y: segment.y,

      radius: 10,

      color: worm.color,

      value: 3,
    });
  }
}

// =====================================================
// 14. DIFFICULTY SETTINGS
// =====================================================

export function setDifficulty(
  game: GameState,
  difficulty: GameSettings["difficulty"]
): void {
  game.settings.difficulty = difficulty;

  const multiplier = {
    easy: 0.8,
    normal: 1,
    hard: 1.25,
  }[difficulty];

  game.bots.forEach((bot) => {
    bot.baseSpeed = 2.2 * multiplier;
    bot.speed = bot.baseSpeed;
  });
}

// =====================================================
// 15. PAUSE / RESUME
// =====================================================

export function pauseGame(
  game: GameState
): void {
  game.paused = true;
  game.running = false;
}

export function resumeGame(
  game: GameState
): void {
  if (game.gameOver) return;

  game.paused = false;
  game.running = true;
}
// =====================================================
// THRONES WORMS ARENA
// GAME ENGINE
// PART 3 OF 3
// RENDERING + GAME LOOP + CONTROLS
// =====================================================

// =====================================================
// 1. SOUND MANAGER
// =====================================================

export class WormSoundManager {
  private context: AudioContext | null = null;

  enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") {
      return null;
    }

    try {
      if (!this.context) {
        this.context = new AudioContext();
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
    duration = 0.08,
    type: OscillatorType = "sine"
  ): void {
    const context = this.getContext();

    if (!context) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(
      0.12,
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

  eat(): void {
    this.play(650, 0.07, "sine");
  }

  boost(): void {
    this.play(180, 0.12, "sawtooth");
  }

  powerUp(): void {
    this.play(850, 0.15, "triangle");
  }

  gameOver(): void {
    this.play(120, 0.5, "sawtooth");
  }

  dispose(): void {
    if (this.context) {
      void this.context.close();
      this.context = null;
    }
  }
}

// =====================================================
// 2. CANVAS HELPERS
// =====================================================

function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string
): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string
): void {
  ctx.save();

  ctx.shadowColor = color;
  ctx.shadowBlur = radius * 2;

  drawCircle(
    ctx,
    x,
    y,
    radius,
    color
  );

  ctx.restore();
}

// =====================================================
// 3. FOOD RENDERING
// =====================================================

export function drawFoods(
  ctx: CanvasRenderingContext2D,
  foods: Food[]
): void {
  for (const food of foods) {
    ctx.save();

    drawGlow(
      ctx,
      food.x,
      food.y,
      food.radius,
      food.color
    );

    drawCircle(
      ctx,
      food.x - food.radius * 0.25,
      food.y - food.radius * 0.25,
      food.radius * 0.3,
      "#FFFFFF"
    );

    ctx.restore();
  }
}

// =====================================================
// 4. POWER-UP RENDERING
// =====================================================

export function drawPowerUps(
  ctx: CanvasRenderingContext2D,
  powerUps: PowerUp[],
  time: number
): void {
  const colors: Record<string, string> = {
    speed: "#FFD166",
    shield: "#4CC9F0",
    magnet: "#F72585",
    double: "#63E6BE",
  };

  for (const power of powerUps) {
    const color = colors[power.type];

    const pulse =
      1 + Math.sin(time * 0.005) * 0.12;

    ctx.save();

    drawGlow(
      ctx,
      power.x,
      power.y,
      power.radius * pulse,
      color
    );

    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
      power.x,
      power.y,
      power.radius * pulse + 5,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const symbols: Record<string, string> = {
      speed: "⚡",
      shield: "◆",
      magnet: "M",
      double: "2x",
    };

    ctx.fillText(
      symbols[power.type],
      power.x,
      power.y
    );

    ctx.restore();
  }
}

// =====================================================
// 5. WORM RENDERING
// =====================================================

export function drawWorm(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  showName = true
): void {
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const segments = worm.segments;

  // Body.
  for (
    let i = segments.length - 1;
    i >= 0;
    i--
  ) {
    const segment = segments[i];

    const progress =
      1 - i / Math.max(1, segments.length);

    const radius =
      segment.radius * (0.75 + progress * 0.25);

    ctx.save();

    ctx.shadowColor = worm.color;
    ctx.shadowBlur = i < 3 ? 12 : 4;

    drawCircle(
      ctx,
      segment.x,
      segment.y,
      radius,
      worm.color
    );

    // Glossy highlight.
    drawCircle(
      ctx,
      segment.x - radius * 0.25,
      segment.y - radius * 0.3,
      radius * 0.35,
      "rgba(255,255,255,0.4)"
    );

    ctx.restore();
  }

  // Head and eyes.
  const head = segments[0];

  const eyeOffset = 7;

  const eyeAngle =
    worm.direction + Math.PI / 2;

  const leftEye = {
    x: head.x + Math.cos(eyeAngle) * eyeOffset,
    y: head.y + Math.sin(eyeAngle) * eyeOffset,
  };

  const rightEye = {
    x: head.x - Math.cos(eyeAngle) * eyeOffset,
    y: head.y - Math.sin(eyeAngle) * eyeOffset,
  };

  ctx.save();

  drawCircle(
    ctx,
    leftEye.x,
    leftEye.y,
    5,
    "#FFFFFF"
  );

  drawCircle(
    ctx,
    rightEye.x,
    rightEye.y,
    5,
    "#FFFFFF"
  );

  drawCircle(
    ctx,
    leftEye.x + Math.cos(worm.direction) * 2,
    leftEye.y + Math.sin(worm.direction) * 2,
    2.3,
    "#111827"
  );

  drawCircle(
    ctx,
    rightEye.x + Math.cos(worm.direction) * 2,
    rightEye.y + Math.sin(worm.direction) * 2,
    2.3,
    "#111827"
  );

  ctx.restore();

  // Shield effect.
  if (worm.shield) {
    ctx.save();

    ctx.strokeStyle = "#4CC9F0";
    ctx.lineWidth = 3;

    ctx.shadowColor = "#4CC9F0";
    ctx.shadowBlur = 15;

    ctx.beginPath();

    ctx.arc(
      head.x,
      head.y,
      head.radius + 12,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.restore();
  }

  // Player name.
  if (showName) {
    ctx.save();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";

    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 5;

    ctx.fillText(
      worm.name,
      head.x,
      head.y - 27
    );

    ctx.restore();
  }
}

// =====================================================
// 6. ARENA RENDERING
// =====================================================

export function drawArena(
  ctx: CanvasRenderingContext2D,
  arena: Arena
): void {
  ctx.fillStyle = arena.background;

  ctx.fillRect(
    0,
    0,
    arena.width,
    arena.height
  );

  // Arena grid.
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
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

  // Obstacles.
  for (const obstacle of arena.obstacles) {
    ctx.save();

    ctx.fillStyle =
      obstacle.type === "tree"
        ? "#236B45"
        : obstacle.type === "rock"
        ? "#777B88"
        : "#3B4560";

    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 10;

    ctx.beginPath();

    ctx.roundRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height,
      12
    );

    ctx.fill();

    ctx.restore();
  }

  // Arena border.
  ctx.strokeStyle = "#8B7CFF";
  ctx.lineWidth = 15;

  ctx.strokeRect(
    0,
    0,
    arena.width,
    arena.height
  );
}

// =====================================================
// 7. CAMERA RENDERING
// =====================================================

export function renderGame(
  ctx: CanvasRenderingContext2D,
  game: GameState,
  width: number,
  height: number,
  time = 0
): void {
  ctx.clearRect(
    0,
    0,
    width,
    height
  );

  ctx.save();

  ctx.translate(
    width / 2 - game.camera.x,
    height / 2 - game.camera.y
  );

  drawArena(
    ctx,
    game.arena
  );

  drawFoods(
    ctx,
    game.foods
  );

  drawPowerUps(
    ctx,
    game.powerUps,
    time
  );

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
}

// =====================================================
// 8. GAME UPDATE LOOP
// =====================================================

export function updateGame(
  game: GameState,
  deltaFrames: number,
  sound?: WormSoundManager
): void {
  if (
    !game.running ||
    game.paused ||
    game.gameOver
  ) {
    return;
  }

  // Limit frame time.
  const dt = Math.max(
    0,
    Math.min(deltaFrames, 2)
  );

  const seconds = dt / 60;

  game.elapsedTime += seconds;

  // Player movement.
  moveWorm(
    game.player,
    dt
  );

  updatePowerUpTimers(
    game.player,
    seconds
  );

  updateMagnet(
    game.player,
    game.foods,
    seconds
  );

  // Bot movement.
  const allWorms = [
    game.player,
    ...game.bots,
  ];

  for (const bot of game.bots) {
    updateBot(
      bot,
      game.foods,
      allWorms.filter(
        worm => worm.id !== bot.id
      ),
      game.arena,
      seconds
    );

    moveWorm(
      bot,
      dt
    );

    updatePowerUpTimers(
      bot,
      seconds
    );
  }

  // Player food collection.
  const previousScore = game.player.score;

  collectFood(
    game.player,
    game.foods
  );

  if (game.player.score > previousScore) {
    sound?.eat();
  }

  // Bot food collection.
  for (const bot of game.bots) {
    if (!bot.alive) continue;

    collectFood(
      bot,
      game.foods
    );
  }

  // Power-up collection.
  const collected = collectPowerUps(
    game.player,
    game.powerUps
  );

  if (collected.length > 0) {
    sound?.powerUp();
  }

  // Wall collision.
  if (
    checkWallCollision(
      game.player,
      game.arena
    )
  ) {
    if (!game.player.shield) {
      eliminateWorm(
        game.player,
        game.foods
      );

      game.gameOver = true;
      game.running = false;

      sound?.gameOver();
      return;
    }
  }

  // Obstacle collision.
  if (
    checkObstacleCollision(
      game.player,
      game.arena
    )
  ) {
    if (!game.player.shield) {
      eliminateWorm(
        game.player,
        game.foods
      );

      game.gameOver = true;
      game.running = false;

      sound?.gameOver();
      return;
    }
  }

  // Self collision.
  if (
    checkSelfCollision(
      game.player
    )
  ) {
    if (!game.player.shield) {
      eliminateWorm(
        game.player,
        game.foods
      );

      game.gameOver = true;
      game.running = false;

      sound?.gameOver();
      return;
    }
  }

  // Opponent collision.
  const collision = checkWormCollision(
    game.player,
    game.bots
  );

  if (collision) {
    if (!game.player.shield) {
      eliminateWorm(
        game.player,
        game.foods
      );

      game.gameOver = true;
      game.running = false;

      sound?.gameOver();
      return;
    }
  }

  // Bot collision checks.
  for (const bot of game.bots) {
    if (!bot.alive) continue;

    if (
      checkWallCollision(bot, game.arena) ||
      checkObstacleCollision(bot, game.arena) ||
      checkSelfCollision(bot) ||
      checkWormCollision(
        bot,
        allWorms.filter(
          worm => worm.id !== bot.id
        )
      )
    ) {
      eliminateWorm(
        bot,
        game.foods
      );
    }
  }

  // Update camera.
  updateCamera(game);

  // Update HUD score.
  game.score = Math.floor(
    game.player.score
  );

  // Replenish food.
  while (game.foods.length < 650) {
    game.foods.push(
      createFood(
        Date.now() + Math.floor(Math.random() * 1000000)
      )
    );
  }

  // Replenish power-ups.
  if (game.powerUps.length < 15) {
    game.powerUps.push(
      createPowerUp(
        Date.now() + Math.floor(Math.random() * 1000000)
      )
    );
  }
}

// =====================================================
// 9. PLAYER DIRECTION CONTROL
// =====================================================

export function setPlayerDirection(
  game: GameState,
  targetX: number,
  targetY: number
): void {
  const head = game.player.segments[0];

  game.player.targetDirection = Math.atan2(
    targetY - head.y,
    targetX - head.x
  );
}

// =====================================================
// 10. MOBILE TOUCH DIRECTION
// =====================================================

export function setTouchDirection(
  game: GameState,
  touchX: number,
  touchY: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  const targetX =
    game.camera.x +
    touchX -
    canvasWidth / 2;

  const targetY =
    game.camera.y +
    touchY -
    canvasHeight / 2;

  setPlayerDirection(
    game,
    targetX,
    targetY
  );
}

// =====================================================
// 11. KEYBOARD CONTROLS
// =====================================================

export function handleGameKey(
  game: GameState,
  key: string
): void {
  const direction = game.player.targetDirection;

  switch (key.toLowerCase()) {
    case "arrowup":
    case "w":
      game.player.targetDirection =
        direction - 0.15;
      break;

    case "arrowdown":
    case "s":
      game.player.targetDirection =
        direction + 0.15;
      break;

    case "arrowleft":
    case "a":
      game.player.targetDirection =
        direction - 0.3;
      break;

    case "arrowright":
    case "d":
      game.player.targetDirection =
        direction + 0.3;
      break;

    case " ":
      setWormBoost(
        game.player,
        true
      );
      break;

    case "escape":
      if (game.running) {
        pauseGame(game);
      } else {
        resumeGame(game);
      }
      break;
  }
}

// =====================================================
// 12. KEY RELEASE
// =====================================================

export function handleGameKeyUp(
  game: GameState,
  key: string
): void {
  if (key === " ") {
    setWormBoost(
      game.player,
      false
    );
  }
}

// =====================================================
// 13. LEADERBOARD SORTING
// =====================================================

export function getLocalLeaderboard(
  game: GameState
): Worm[] {
  return [
    game.player,
    ...game.bots,
  ]
    .filter(worm => worm.alive)
    .sort(
      (a, b) => b.score - a.score
    );
}

// =====================================================
// 14. GAME RESTART
// =====================================================

export function restartGame(
  arenaId = "classic"
): GameState {
  return createGame(arenaId);
}

// =====================================================
// END OF GAME ENGINE
// PART 3/3
// =====================================================