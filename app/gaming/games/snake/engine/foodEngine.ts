import type {
  Food,
  FoodType,
  Worm,
} from "../config/gameTypes";

import {
  GAME_CONFIG,
  FOOD_DEFINITIONS,
} from "../config/gameConfig";

// =====================================
// HELPERS
// =====================================

const TAU = Math.PI * 2;

function randomFoodId(): string {
  return `food-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function randomBetween(
  min: number,
  max: number
): number {
  return min + Math.random() * (max - min);
}

function getRandomDefinition() {
  return FOOD_DEFINITIONS[
    Math.floor(
      Math.random() * FOOD_DEFINITIONS.length
    )
  ];
}

// =====================================
// CREATE FOOD
// =====================================

export function createFood(
  arenaWidth: number,
  arenaHeight: number,
  worm?: Worm
): Food {
  const definition = getRandomDefinition();

  const margin = definition.radius;

  let x = randomBetween(
    margin,
    Math.max(margin, arenaWidth - margin)
  );

  let y = randomBetween(
    margin,
    Math.max(margin, arenaHeight - margin)
  );

  if (worm) {
    let attempts = 0;

    while (
      Math.hypot(
        x - worm.x,
        y - worm.y
      ) <
        GAME_CONFIG.food.minimumSpawnDistance &&
      attempts < 30
    ) {
      x = randomBetween(
        margin,
        Math.max(margin, arenaWidth - margin)
      );

      y = randomBetween(
        margin,
        Math.max(margin, arenaHeight - margin)
      );

      attempts++;
    }
  }

  return {
    id: randomFoodId(),

    type: definition.type as FoodType,

    x,
    y,

    radius: definition.radius,

    points: definition.points,

    growth: definition.growth,

    color: definition.color,

    rotation: Math.random() * TAU,

    pulse: Math.random() * TAU,
  };
}

// =====================================
// INITIAL FOOD
// =====================================

export function createInitialFoods(
  arenaWidth: number,
  arenaHeight: number,
  player: Worm
): Food[] {
  const count = Math.min(
    GAME_CONFIG.food.initialCount,
    GAME_CONFIG.food.maximumCount
  );

  return Array.from(
    { length: count },
    () => createFood(
      arenaWidth,
      arenaHeight,
      player
    )
  );
}

// =====================================
// FOOD RESPAWN
// =====================================

export function respawnFood(
  foods: Food[],
  arenaWidth: number,
  arenaHeight: number,
  player: Worm
): Food[] {
  const maximum =
    GAME_CONFIG.food.maximumCount;

  if (foods.length >= maximum) {
    return foods;
  }

  // Gradual respawn prevents sudden food bursts.
  const missing = maximum - foods.length;

  const spawnCount = Math.min(
    missing,
    2
  );

  const newFoods = Array.from(
    { length: spawnCount },
    () => createFood(
      arenaWidth,
      arenaHeight,
      player
    )
  );

  return [
    ...foods,
    ...newFoods,
  ].slice(0, maximum);
}

// =====================================
// DROP FOOD
// =====================================

export function createDroppedFood(
  worm: Worm,
  amount: number
): Food[] {
  const count = Math.min(
    100,
    Math.max(0, Math.floor(amount))
  );

  const dropped: Food[] = [];

  for (let i = 0; i < count; i++) {
    const definition = getRandomDefinition();

    const angle = Math.random() * TAU;

    const distance = randomBetween(
      worm.radius,
      worm.radius + 65
    );

    const spreadX =
      Math.cos(angle) * distance;

    const spreadY =
      Math.sin(angle) * distance;

    dropped.push({
      id: randomFoodId(),

      type: definition.type as FoodType,

      x: Math.max(
        definition.radius,
        Math.min(
          GAME_CONFIG.arena.width - definition.radius,
          worm.x + spreadX
        )
      ),

      y: Math.max(
        definition.radius,
        Math.min(
          GAME_CONFIG.arena.height - definition.radius,
          worm.y + spreadY
        )
      ),

      radius: definition.radius,

      points: definition.points,

      growth: definition.growth,

      color: definition.color,

      rotation: Math.random() * TAU,

      pulse: Math.random() * TAU,
    });
  }

  return dropped;
}

// =====================================
// FOOD ANIMATION
// =====================================

export function animateFoods(
  foods: Food[],
  deltaTime: number
): Food[] {
  const safeDelta = Math.max(
    0,
    Math.min(
      deltaTime,
      GAME_CONFIG.performance.maximumDeltaTime
    )
  );

  const speed =
    GAME_CONFIG.food.animationSpeed *
    (safeDelta / 16.67);

  return foods.map(food => ({
    ...food,

    pulse:
      (food.pulse + speed) % TAU,

    rotation:
      (food.rotation + speed * 0.15) % TAU,
  }));
}

// =====================================
// REMOVE FOOD BY IDS
// =====================================

export function removeFoodsByIds(
  foods: Food[],
  ids: string[]
): Food[] {
  if (ids.length === 0) {
    return foods;
  }

  const removed = new Set(ids);

  return foods.filter(
    food => !removed.has(food.id)
  );
}

// =====================================
// CLEAN FOOD ARRAY
// =====================================

export function limitFoodCount(
  foods: Food[]
): Food[] {
  return foods.slice(
    0,
    GAME_CONFIG.food.maximumCount
  );
}