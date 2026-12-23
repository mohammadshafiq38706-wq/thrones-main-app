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