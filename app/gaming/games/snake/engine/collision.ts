import type {
  Food,
  Worm,
} from "../config/gameTypes";

import {
  growWorm,
  reduceWormLength,
} from "./movement";

// =====================================
// FOOD COLLECTION RESULT
// =====================================

export type FoodCollectionResult = {
  worm: Worm;
  remainingFoods: Food[];
  collectedFoods: Food[];
  gainedPoints: number;
  gainedGrowth: number;
};

// =====================================
// FOOD COLLECTION
// =====================================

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
    const distance = Math.hypot(
      worm.x - food.x,
      worm.y - food.y
    );

    const collisionDistance =
      worm.radius + food.radius;

    if (distance <= collisionDistance) {
      collectedFoods.push(food);

      gainedPoints += Math.max(
        0,
        food.points
      );

      gainedGrowth += Math.max(
        0,
        food.growth
      );
    } else {
      remainingFoods.push(food);
    }
  }

  let updatedWorm: Worm = {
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

// =====================================
// SELF COLLISION
// =====================================

export function checkSelfCollision(
  worm: Worm
): boolean {
  if (!worm.alive) return false;

  const head = worm.segments[0];

  if (!head) return false;

  const minimumIgnoredSegments = 8;

  const collisionDistance =
    worm.radius * 1.35;

  for (
    let i = minimumIgnoredSegments;
    i < worm.segments.length;
    i++
  ) {
    const segment = worm.segments[i];

    const distance = Math.hypot(
      head.x - segment.x,
      head.y - segment.y
    );

    if (distance < collisionDistance) {
      return true;
    }
  }

  return false;
}

// =====================================
// WORM COLLISION RESULT
// =====================================

export type WormCollisionResult = {
  collided: boolean;
  victim: Worm | null;
  killer: Worm | null;
  headToHead: boolean;
};

// =====================================
// CHECK WORM COLLISION
// =====================================

export function getWormCollision(
  player: Worm,
  opponents: Worm[]
): WormCollisionResult {
  if (!player.alive) {
    return {
      collided: false,
      victim: null,
      killer: null,
      headToHead: false,
    };
  }

  for (const opponent of opponents) {
    if (
      !opponent.alive ||
      opponent.id === player.id
    ) {
      continue;
    }

    // Player head hits opponent body.
    for (
      let i = 3;
      i < opponent.segments.length;
      i++
    ) {
      const segment = opponent.segments[i];

      const distance = Math.hypot(
        player.x - segment.x,
        player.y - segment.y
      );

      if (
        distance <
        player.radius + opponent.radius * 0.8
      ) {
        return {
          collided: true,
          victim: player,
          killer: opponent,
          headToHead: false,
        };
      }
    }

    // Opponent head hits player body.
    for (
      let i = 3;
      i < player.segments.length;
      i++
    ) {
      const segment = player.segments[i];

      const distance = Math.hypot(
        opponent.x - segment.x,
        opponent.y - segment.y
      );

      if (
        distance <
        player.radius + opponent.radius * 0.8
      ) {
        return {
          collided: true,
          victim: opponent,
          killer: player,
          headToHead: false,
        };
      }
    }

    // Head-to-head collision.
    const headDistance = Math.hypot(
      player.x - opponent.x,
      player.y - opponent.y
    );

    if (
      headDistance <
      player.radius + opponent.radius
    ) {
      return {
        collided: true,
        victim: player,
        killer: opponent,
        headToHead: true,
      };
    }
  }

  return {
    collided: false,
    victim: null,
    killer: null,
    headToHead: false,
  };
}

// =====================================
// BACKWARD COMPATIBILITY
// =====================================

export function checkWormCollision(
  player: Worm,
  opponents: Worm[]
): Worm | null {
  const result = getWormCollision(
    player,
    opponents
  );

  return result.collided
    ? result.killer
    : null;
}

// =====================================
// KILL WORM
// =====================================

export function killWorm(
  worm: Worm
): Worm {
  if (!worm.alive) return worm;

  return {
    ...worm,
    alive: false,
    boosting: false,
    speed: 0,
  };
}

// =====================================
// APPLY BOOST LENGTH LOSS
// =====================================

export function applyBoostLengthLoss(
  worm: Worm,
  amount: number
): Worm {
  if (!worm.alive || !worm.boosting) {
    return worm;
  }

  if (
    worm.length <=
    10
  ) {
    return {
      ...worm,
      boosting: false,
    };
  }

  return reduceWormLength(
    worm,
    Math.max(1, Math.floor(amount))
  );
}