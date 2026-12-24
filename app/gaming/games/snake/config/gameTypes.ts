// =====================================================
// THRONES WORMS ARENA
// COMPLETE GAME TYPES
// MIDNIGHT ROYAL EDITION
// =====================================================

export type Vector2 = {
  x: number;
  y: number;
};

export type WormSegment = {
  x: number;
  y: number;
};

export type FoodType =
  | "burger"
  | "pizza"
  | "hotdog"
  | "donut"
  | "cake"
  | "strawberry"
  | "orange"
  | "watermelon"
  | "grapes"
  | "candy"
  | "lollipop"
  | "pellet";

export type Food = {
  id: string;
  type: FoodType;
  x: number;
  y: number;
  radius: number;
  points: number;
  growth: number;
  color: string;
  rotation: number;
  pulse: number;
};

export type WormSkin = {
  id: string;
  name: string;
  bodyColor: string;
  secondaryColor: string;
  headColor: string;
  eyeColor: string;
  trailColor: string;
  unlocked: boolean;
};

export type Worm = {
  id: string;
  userId: string | null;
  name: string;

  x: number;
  y: number;

  angle: number;
  targetAngle: number;

  speed: number;
  radius: number;

  length: number;
  score: number;

  segments: WormSegment[];

  alive: boolean;
  boosting: boolean;

  skin: WormSkin;

  kills: number;
};

export type Camera = {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
};

export type Arena = {
  width: number;
  height: number;
};

export type GameStatus =
  | "menu"
  | "loading"
  | "playing"
  | "paused"
  | "gameover";

export type GameMode =
  | "solo"
  | "multiplayer"
  | "hourly_contest"
  | "weekly_contest";

export type GameState = {
  status: GameStatus;
  mode: GameMode;

  arena: Arena;

  player: Worm;
  remotePlayers: Worm[];

  foods: Food[];

  camera: Camera;

  totalScore: number;
  elapsedTime: number;

  kills: number;

  gameOver: boolean;
};

export type GameInput = {
  direction: number | null;
  boosting: boolean;
};

export type GameSettings = {
  soundEnabled: boolean;
  musicEnabled: boolean;
  effectsEnabled: boolean;
  hapticsEnabled: boolean;
  batterySaver: boolean;
  joystickSide: "left" | "right";
};

export type GameStats = {
  matchesPlayed: number;
  bestScore: number;
  totalKills: number;
  totalFoodCollected: number;
};