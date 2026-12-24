import type {
  Food,
  FoodType,
  Worm,
} from "../config/gameTypes";

import {
  GAME_CONFIG,
  FOOD_DEFINITIONS,
} from "../config/gameConfig";

function randomFoodId() {
  return `food-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function createFood(
  arenaWidth: number,
  arenaHeight: number,
  worm?: Worm
): Food {
  const definition =
    FOOD_DEFINITIONS[
      Math.floor(Math.random() * FOOD_DEFINITIONS.length)
    ];

  let x = Math.random() * arenaWidth;
  let y = Math.random() * arenaHeight;

  // Food should not spawn directly on player.
  if (worm) {
    let attempts = 0;

    while (
      Math.hypot(x - worm.x, y - worm.y) <
        GAME_CONFIG.food.minimumSpawnDistance &&
      attempts < 20
    ) {
      x = Math.random() * arenaWidth;
      y = Math.random() * arenaHeight;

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

    rotation: Math.random() * Math.PI * 2,

    pulse: Math.random() * Math.PI * 2,
  };
}

export function createInitialFoods(
  arenaWidth: number,
  arenaHeight: number,
  player: Worm
): Food[] {
  const foods: Food[] = [];

  for (
    let i = 0;
    i < GAME_CONFIG.food.initialCount;
    i++
  ) {
    foods.push(
      createFood(arenaWidth, arenaHeight, player)
    );
  }

  return foods;
}

export function respawnFood(
  foods: Food[],
  arenaWidth: number,
  arenaHeight: number,
  player: Worm
): Food[] {
  if (foods.length >= GAME_CONFIG.food.maximumCount) {
    return foods;
  }

  const missing =
    GAME_CONFIG.food.maximumCount - foods.length;

  const count = Math.min(missing, 5);

  const newFoods = Array.from(
    { length: count },
    () => createFood(arenaWidth, arenaHeight, player)
  );

  return [...foods, ...newFoods];
}

export function createDroppedFood(
  worm: Worm,
  amount: number
): Food[] {
  const dropped: Food[] = [];

  const count = Math.min(
    Math.max(0, amount),
    100
  );

  for (let i = 0; i < count; i++) {
    const definition =
      FOOD_DEFINITIONS[
        Math.floor(Math.random() * FOOD_DEFINITIONS.length)
      ];

    const angle = Math.random() * Math.PI * 2;

    const distance = Math.random() * 60;

    dropped.push({
      id: randomFoodId(),

      type: definition.type,

      x: worm.x + Math.cos(angle) * distance,

      y: worm.y + Math.sin(angle) * distance,

      radius: definition.radius,

      points: definition.points,

      growth: definition.growth,

      color: definition.color,

      rotation: Math.random() * Math.PI * 2,

      pulse: Math.random() * Math.PI * 2,
    });
  }

  return dropped;
}

export function animateFoods(
  foods: Food[],
  deltaTime: number
): Food[] {
  const speed =
    GAME_CONFIG.food.animationSpeed *
    (deltaTime / 16.67);

  return foods.map(food => ({
    ...food,
    pulse: (food.pulse + speed) % (Math.PI * 2),
    rotation: food.rotation + speed * 0.15,
  }));
}