import {
  Food,
  GameState,
  WormSegment,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

let foodId = 0;

function random(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export function createFood(): Food {
  const colors = GAME_CONFIG.foodColors;

  return {
    id: foodId++,
    x: random(100, GAME_CONFIG.arenaWidth - 100),
    y: random(100, GAME_CONFIG.arenaHeight - 100),
    radius: GAME_CONFIG.foodRadius,
    value: 1,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}

export function createGameState(): GameState {
  const segments: WormSegment[] = [];

  for (let i = 0; i < GAME_CONFIG.initialLength; i++) {
    segments.push({
      x: 2500 - i * GAME_CONFIG.segmentSpacing,
      y: 2500,
    });
  }

  const foods = Array.from(
    { length: GAME_CONFIG.foodCount },
    () => createFood()
  );

  return {
    worm: {
      x: 2500,
      y: 2500,
      angle: 0,
      speed: GAME_CONFIG.normalSpeed,
      radius: GAME_CONFIG.wormRadius,
      segments,
      length: GAME_CONFIG.initialLength,
    },

    foods,

    camera: {
      x: 2500,
      y: 2500,
    },

    score: 0,
    gameOver: false,
    nextFoodId: foodId,
  };
}

export function updateGame(
  state: GameState,
  targetAngle: number | null,
  boosting: boolean,
  delta: number
): GameState {
  if (state.gameOver) return state;

  const worm = state.worm;

  if (targetAngle !== null) {
    let difference = targetAngle - worm.angle;

    while (difference > Math.PI) {
      difference -= Math.PI * 2;
    }

    while (difference < -Math.PI) {
      difference += Math.PI * 2;
    }

    worm.angle +=
      difference *
      GAME_CONFIG.turnSpeed *
      Math.min(delta / 16.67, 2);
  }

  const speed = boosting
    ? GAME_CONFIG.boostSpeed
    : GAME_CONFIG.normalSpeed;

  worm.speed = speed;

  const movement = speed * Math.min(delta / 16.67, 2);

  worm.x += Math.cos(worm.angle) * movement;
  worm.y += Math.sin(worm.angle) * movement;

  // Arena boundary collision

  if (
    worm.x < 20 ||
    worm.y < 20 ||
    worm.x > GAME_CONFIG.arenaWidth - 20 ||
    worm.y > GAME_CONFIG.arenaHeight - 20
  ) {
    state.gameOver = true;
    return state;
  }

  // Segment movement

  const head = worm.segments[0];

  head.x = worm.x;
  head.y = worm.y;

  for (let i = 1; i < worm.segments.length; i++) {
    const previous = worm.segments[i - 1];
    const current = worm.segments[i];

    const dx = previous.x - current.x;
    const dy = previous.y - current.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > GAME_CONFIG.segmentSpacing) {
      const difference =
        (distance - GAME_CONFIG.segmentSpacing) / distance;

      current.x += dx * difference;
      current.y += dy * difference;
    }
  }

  // Food collection

  const remainingFoods: Food[] = [];

  for (const food of state.foods) {
    const dx = worm.x - food.x;
    const dy = worm.y - food.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < worm.radius + food.radius) {
      state.score += food.value;
      worm.length += food.value;

      const last = worm.segments[worm.segments.length - 1];

      for (let i = 0; i < food.value; i++) {
        worm.segments.push({
          x: last.x,
          y: last.y,
        });
      }
    } else {
      remainingFoods.push(food);
    }
  }

  state.foods = remainingFoods;

  while (state.foods.length < GAME_CONFIG.foodCount) {
    state.foods.push(createFood());
  }

  // Camera follows worm

  state.camera.x +=
    (worm.x - state.camera.x) *
    GAME_CONFIG.cameraSmoothness;

  state.camera.y +=
    (worm.y - state.camera.y) *
    GAME_CONFIG.cameraSmoothness;

  state.nextFoodId = foodId;

  return state;
}