// =====================================================
// THRONES WORMS ARENA
// GAME CONFIGURATION
// =====================================================

import type {
  FoodType,
  WormSkin,
} from "./gameTypes";

export const GAME_CONFIG = {

  // =====================================
  // ARENA
  // =====================================

  arena: {
    width: 5000,
    height: 5000,
    boundary: 100,
  },

  // =====================================
  // PLAYER WORM
  // =====================================

  worm: {
    initialLength: 25,

    radius: 15,

    segmentSpacing: 11,

    normalSpeed: 3.2,

    boostSpeed: 5.5,

    turnSpeed: 0.12,

    minimumLength: 10,

    boostLengthLoss: 0.08,

    maximumLength: 2000,
  },

  // =====================================
  // CAMERA
  // =====================================

  camera: {
    smoothness: 0.12,

    desktopZoom: 1,

    mobileZoom: 0.85,

    minimumZoom: 0.55,

    maximumZoom: 1.15,

    zoomSmoothness: 0.06,
  },

  // =====================================
  // FOOD
  // =====================================

  food: {
    initialCount: 450,

    maximumCount: 650,

    minimumSpawnDistance: 100,

    spawnInterval: 500,

    animationSpeed: 0.08,
  },

  // =====================================
  // BOOST
  // =====================================

  boost: {
    enabled: true,

    speedMultiplier: 1.7,

    lengthLossInterval: 150,

    lengthLossAmount: 1,
  },

  // =====================================
  // MULTIPLAYER
  // =====================================

  multiplayer: {
    maximumPlayers: 10,

    positionUpdateInterval: 100,

    interpolationSpeed: 0.2,

    disconnectTimeout: 10000,

    aiEnabled: false,
  },

  // =====================================
  // GAME PERFORMANCE
  // =====================================

  performance: {
    maximumDeltaTime: 40,

    targetFPS: 60,

    pixelRatioLimit: 2,

    batterySaverFPS: 30,
  },

  // =====================================
  // BRAND COLORS
  // =====================================

  colors: {
    background: "#090D18",

    purple: "#8B7CFF",

    mint: "#63E6BE",

    white: "#F4F7FF",

    navy: "#151F31",

    grey: "#98A5BC",
  },

} as const;

// =====================================================
// FOOD DEFINITIONS
// =====================================================

export type FoodDefinition = {
  type: FoodType;
  points: number;
  growth: number;
  radius: number;
  color: string;
};

export const FOOD_DEFINITIONS: FoodDefinition[] = [

  {
    type: "burger",
    points: 50,
    growth: 5,
    radius: 16,
    color: "#FFB86B",
  },

  {
    type: "pizza",
    points: 40,
    growth: 4,
    radius: 15,
    color: "#FF6B6B",
  },

  {
    type: "hotdog",
    points: 30,
    growth: 3,
    radius: 14,
    color: "#FFC078",
  },

  {
    type: "donut",
    points: 35,
    growth: 3,
    radius: 14,
    color: "#FF8CC8",
  },

  {
    type: "cake",
    points: 60,
    growth: 6,
    radius: 17,
    color: "#D8A7FF",
  },

  {
    type: "strawberry",
    points: 10,
    growth: 1,
    radius: 8,
    color: "#FF4D6D",
  },

  {
    type: "orange",
    points: 12,
    growth: 1,
    radius: 9,
    color: "#FFAA33",
  },

  {
    type: "watermelon",
    points: 45,
    growth: 5,
    radius: 16,
    color: "#63E6BE",
  },

  {
    type: "grapes",
    points: 15,
    growth: 2,
    radius: 10,
    color: "#B28DFF",
  },

  {
    type: "candy",
    points: 20,
    growth: 2,
    radius: 10,
    color: "#FF79C6",
  },

  {
    type: "lollipop",
    points: 25,
    growth: 2,
    radius: 12,
    color: "#8B7CFF",
  },

  {
    type: "pellet",
    points: 5,
    growth: 1,
    radius: 6,
    color: "#63E6BE",
  },

];

// =====================================================
// DEFAULT WORM SKIN
// =====================================================

export const DEFAULT_WORM_SKIN: WormSkin = {
  id: "royal-mint",
  name: "Royal Mint",

  bodyColor: "#63E6BE",

  secondaryColor: "#48CDAA",

  headColor: "#8B7CFF",

  eyeColor: "#FFFFFF",

  trailColor: "#8B7CFF",

  unlocked: true,
};

// =====================================================
// DEFAULT GAME SETTINGS
// =====================================================

export const DEFAULT_GAME_SETTINGS = {
  soundEnabled: true,

  musicEnabled: true,

  effectsEnabled: true,

  hapticsEnabled: true,

  batterySaver: false,

  joystickSide: "left" as const,
};