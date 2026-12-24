import type {
  Food,
  Worm,
} from "../config/gameTypes";

import {
  growWorm,
  reduceWormLength,
} from "./movement";

export type FoodCollectionResult = {
  worm: Worm;
  remainingFoods: Food[];
  collectedFoods: Food[];
  gainedPoints: number;
  gainedGrowth: number;
};

export function collectFood(
  worm: Worm,
  foods: Food[]
): FoodCollectionResult {
  if (!worm.alive) {
    return {
      worm,
      remainingFoods: foods,
      collectedFoods: [],
      gainedPoints: 0,
      gainedGrowth: 0,
    };
  }

  const collectedFoods: Food[] = [];
  const remainingFoods: Food[] = [];

  let gainedPoints = 0;
  let gainedGrowth = 0;

  for (const food of foods) {
    const dx = worm.x - food.x;
    const dy = worm.y - food.y;

    const distance = Math.hypot(dx, dy);

    const collisionDistance =
      worm.radius + food.radius;

    if (distance <= collisionDistance) {
      collectedFoods.push(food);

      gainedPoints += food.points;

      gainedGrowth += food.growth;
    } else {
      remainingFoods.push(food);
    }
  }

  let updatedWorm = {
    ...worm,
    score: worm.score + gainedPoints,
  };

  updatedWorm = growWorm(
    updatedWorm,
    gainedGrowth
  );

  return {
    worm: updatedWorm,
    remainingFoods,
    collectedFoods,
    gainedPoints,
    gainedGrowth,
  };
}

export function checkSelfCollision(
  worm: Worm
): boolean {
  if (!worm.alive) return false;

  const head = worm.segments[0];

  if (!head) return false;

  // Ignore segments close to the head.
  for (
    let i = 8;
    i < worm.segments.length;
    i++
  ) {
    const segment = worm.segments[i];

    const distance = Math.hypot(
      head.x - segment.x,
      head.y - segment.y
    );

    if (distance < worm.radius * 1.35) {
      return true;
    }
  }

  return false;
}

export function checkWormCollision(
  player: Worm,
  opponents: Worm[]
): Worm | null {
  if (!player.alive) return null;

  for (const opponent of opponents) {
    if (!opponent.alive) continue;

    // Check player head against opponent body.
    for (const segment of opponent.segments) {
      const distance = Math.hypot(
        player.x - segment.x,
        player.y - segment.y
      );

      if (
        distance <
        player.radius + opponent.radius * 0.8
      ) {
        return opponent;
      }
    }

    // Check opponent head against player body.
    for (const segment of player.segments) {
      const distance = Math.hypot(
        opponent.x - segment.x,
        opponent.y - segment.y
      );

      if (
        distance <
        player.radius + opponent.radius * 0.8
      ) {
        return opponent;
      }
    }
  }

  return null;
}

export function killWorm(worm: Worm): Worm {
  return {
    ...worm,
    alive: false,
    boosting: false,
    speed: 0,
  };
}

export function applyBoostLengthLoss(
  worm: Worm,
  amount: number
): Worm {
  if (!worm.boosting) return worm;

  if (worm.length <= 10) return worm;

  return reduceWormLength(worm, amount);
}