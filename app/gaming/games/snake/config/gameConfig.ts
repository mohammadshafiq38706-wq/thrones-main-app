// =====================================================
// THRONES WORMS ARENA
// ADVANCED GAME CONFIGURATION
// MIDNIGHT ROYAL EDITION
// =====================================================

import type {
  FoodType,
  WormSkin,
  GameSettings,
} from "./gameTypes";

// =====================================================
// MAIN GAME CONFIGURATION
// =====================================================

export const GAME_CONFIG = {

  // =====================================
  // ARENA WORLD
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

    maximumLength: 2000,

    boostLengthLoss: 0.08,
  },

  // =====================================
  // CAMERA SYSTEM
  // =====================================

  camera: {
    smoothness: 0.12,

    desktopZoom: 1,

    mobileZoom: 0.85,

    minimumZoom: 0.55,

    maximumZoom: 1.15,

    zoomSmoothness: 0.06,

    followPlayer: true,

    smoothFollow: true,
  },

  // =====================================
  // FOOD ENGINE
  // =====================================

  food: {
    initialCount: 450,

    maximumCount: 650,

    minimumSpawnDistance: 100,

    spawnInterval: 500,

    animationSpeed: 0.08,

    maximumDroppedFood: 100,

    maximumRespawnPerTick: 2,

    foodMagnetEnabled: false,

    randomRotation: true,

    pulseAnimation: true,
  },

  // =====================================
  // BOOST SYSTEM
  // =====================================

  boost: {
    enabled: true,

    speedMultiplier: 1.7,

    lengthLossInterval: 150,

    lengthLossAmount: 1,

    minimumBoostLength: 10,

    dropFoodOnBoost: true,
  },

  // =====================================
  // COLLISION SYSTEM
  // =====================================

  collision: {
    selfCollisionEnabled: false,

    playerCollisionEnabled: true,

    foodCollisionEnabled: true,

    boundaryCollisionEnabled: true,

    headCollisionEnabled: true,

    minimumSelfCollisionSegments: 5,

    collisionRadiusMultiplier: 0.85,
  },

  // =====================================
  // MULTIPLAYER
  // =====================================

  multiplayer: {
    enabled: true,

    maximumPlayers: 10,

    minimumPlayers: 2,

    positionUpdateInterval: 100,

    interpolationSpeed: 0.2,

    disconnectTimeout: 10000,

    reconnectAttempts: 5,

    reconnectInterval: 2000,

    aiEnabled: false,

    humanPlayersOnly: true,
  },

  // =====================================
  // GAME PERFORMANCE
  // =====================================

  performance: {
    maximumDeltaTime: 40,

    targetFPS: 60,

    pixelRatioLimit: 2,

    batterySaverFPS: 30,

    enableFrameOptimization: true,

    enableVisibilityOptimization: true,

    enableMobileOptimization: true,
  },

  // =====================================
  // RENDERING
  // =====================================

  rendering: {
    showPlayerNames: true,

    showPlayerScores: true,

    showFoodAnimations: true,

    showWormEyes: true,

    showWormTrails: true,

    showArenaGrid: true,

    showArenaBoundary: true,

    enableShadows: true,

    enableParticles: true,
  },

  // =====================================
  // MOBILE CONTROLS
  // =====================================

  controls: {
    joystickEnabled: true,

    boostButtonEnabled: true,

    landscapePreferred: true,

    joystickSide: "left" as const,

    joystickSensitivity: 1,

    keyboardEnabled: true,

    mouseSteeringEnabled: false,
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

    border: "rgba(139,124,255,0.25)",

    glass: "rgba(21,31,49,0.78)",

    danger: "#FF5C7A",

    gold: "#FFD166",
  },

} as const;


// =====================================================
// FOOD DEFINITION TYPE
// =====================================================

export type FoodDefinition = {
  type: FoodType;

  points: number;

  growth: number;

  radius: number;

  color: string;
};


// =====================================================
// COMPLETE FOOD COLLECTION
// =====================================================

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

export const DEFAULT_GAME_SETTINGS: GameSettings = {

  soundEnabled: true,

  musicEnabled: true,

  effectsEnabled: true,

  hapticsEnabled: true,

  batterySaver: false,

  joystickSide: "left",

};


// =====================================================
// GAME CONSTANTS
// =====================================================

export const GAME_CONSTANTS = {

  // Input
  BOOST_KEY: "Space",

  PAUSE_KEY: "Escape",

  // Game
  DEFAULT_GAME_MODE: "solo",

  // Multiplayer
  MAX_PLAYERS: GAME_CONFIG.multiplayer.maximumPlayers,

  AI_ENABLED: false,

  // Performance
  TARGET_FPS: GAME_CONFIG.performance.targetFPS,

  MAX_DELTA_TIME:
    GAME_CONFIG.performance.maximumDeltaTime,

  // Arena
  ARENA_WIDTH: GAME_CONFIG.arena.width,

  ARENA_HEIGHT: GAME_CONFIG.arena.height,

  // Food
  INITIAL_FOOD_COUNT:
    GAME_CONFIG.food.initialCount,

  MAXIMUM_FOOD_COUNT:
    GAME_CONFIG.food.maximumCount,

} as const;


// =====================================================
// HELPER FUNCTIONS
// =====================================================

export function getFoodDefinition(
  type: FoodType
): FoodDefinition {

  return (
    FOOD_DEFINITIONS.find(
      (food) => food.type === type
    ) ?? FOOD_DEFINITIONS[
      FOOD_DEFINITIONS.length - 1
    ]
  );

}


export function getRandomFoodDefinition(): FoodDefinition {

  const index = Math.floor(
    Math.random() * FOOD_DEFINITIONS.length
  );

  return FOOD_DEFINITIONS[index];

}


export function getRandomFoodType(): FoodType {

  return getRandomFoodDefinition().type;

}


// =====================================================
// END OF GAME CONFIGURATION
// THRONES WORMS ARENA
// =====================================================