import type {
  Worm,
  GameInput,
  Vector2,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

const TAU = Math.PI * 2;

function normalizeAngle(angle: number): number {
  while (angle > Math.PI) angle -= TAU;
  while (angle < -Math.PI) angle += TAU;

  return angle;
}

function clamp(
  value: number,
  min: number,
  max: number
): number {
  return Math.max(min, Math.min(max, value));
}

// =====================================
// CREATE WORM
// =====================================

export function createWorm(
  id: string,
  name: string,
  userId: string | null,
  x: number,
  y: number
): Worm {
  const initialLength =
    GAME_CONFIG.worm.initialLength;

  const spacing =
    GAME_CONFIG.worm.segmentSpacing;

  const segments = Array.from(
    { length: initialLength },
    (_, index) => ({
      x: x - index * spacing,
      y,
    })
  );

  return {
    id,
    userId,
    name,

    x,
    y,

    angle: 0,
    targetAngle: 0,

    speed: GAME_CONFIG.worm.normalSpeed,
    radius: GAME_CONFIG.worm.radius,

    length: initialLength,
    score: 0,

    segments,

    alive: true,
    boosting: false,

    skin: {
      id: "royal-mint",
      name: "Royal Mint",
      bodyColor: "#63E6BE",
      secondaryColor: "#48CDAA",
      headColor: "#8B7CFF",
      eyeColor: "#FFFFFF",
      trailColor: "#8B7CFF",
      unlocked: true,
    },

    kills: 0,
  };
}

// =====================================
// UPDATE WORM MOVEMENT
// =====================================

export function updateWormMovement(
  worm: Worm,
  input: GameInput,
  deltaTime: number,
  arenaWidth: number,
  arenaHeight: number
): Worm {
  if (!worm.alive) return worm;

  // Prevent invalid time values.
  const safeDelta = Number.isFinite(deltaTime)
    ? Math.max(0, deltaTime)
    : 0;

  if (safeDelta === 0) return worm;

  // Normalize frame time.
  const dt =
    Math.min(
      safeDelta,
      GAME_CONFIG.performance.maximumDeltaTime
    ) / 16.67;

  const next: Worm = {
    ...worm,
    segments: worm.segments.map(segment => ({
      x: segment.x,
      y: segment.y,
    })),
  };

  // =====================================
  // DIRECTION
  // =====================================

  if (
    input.direction !== null &&
    Number.isFinite(input.direction)
  ) {
    next.targetAngle = normalizeAngle(
      input.direction
    );
  }

  const difference = normalizeAngle(
    next.targetAngle - next.angle
  );

  const turnAmount =
    GAME_CONFIG.worm.turnSpeed * dt;

  next.angle = normalizeAngle(
    next.angle +
      clamp(
        difference,
        -turnAmount,
        turnAmount
      )
  );

  // =====================================
  // BOOST
  // =====================================

  next.boosting =
    input.boosting === true &&
    next.length >
      GAME_CONFIG.worm.minimumLength;

  next.speed = next.boosting
    ? GAME_CONFIG.worm.boostSpeed
    : GAME_CONFIG.worm.normalSpeed;

  // =====================================
  // HEAD MOVEMENT
  // =====================================

  const distance = next.speed * dt;

  next.x += Math.cos(next.angle) * distance;
  next.y += Math.sin(next.angle) * distance;

  // =====================================
  // ARENA BOUNDARY
  // =====================================

  next.x = clamp(
    next.x,
    next.radius,
    arenaWidth - next.radius
  );

  next.y = clamp(
    next.y,
    next.radius,
    arenaHeight - next.radius
  );

  // =====================================
  // BODY SEGMENTS
  // =====================================

  const targetLength = clamp(
    Math.floor(next.length),
    GAME_CONFIG.worm.minimumLength,
    GAME_CONFIG.worm.maximumLength
  );

  const previousSegments = next.segments;

  const updatedSegments = [
    {
      x: next.x,
      y: next.y,
    },
  ];

  const spacing =
    GAME_CONFIG.worm.segmentSpacing;

  for (let i = 1; i < targetLength; i++) {
    const previous = updatedSegments[i - 1];

    const oldSegment = previousSegments[i];

    if (oldSegment) {
      const dx = oldSegment.x - previous.x;
      const dy = oldSegment.y - previous.y;

      const segmentDistance = Math.hypot(
        dx,
        dy
      );

      if (
        segmentDistance > spacing &&
        segmentDistance > 0
      ) {
        const ratio =
          spacing / segmentDistance;

        updatedSegments.push({
          x: previous.x + dx * ratio,
          y: previous.y + dy * ratio,
        });
      } else {
        updatedSegments.push({
          x: oldSegment.x,
          y: oldSegment.y,
        });
      }
    } else {
      // Backfill missing segments during growth.
      const last =
        updatedSegments[i - 1];

      const before =
        updatedSegments[i - 2] ?? {
          x: last.x - Math.cos(next.angle) * spacing,
          y: last.y - Math.sin(next.angle) * spacing,
        };

      const dx = last.x - before.x;
      const dy = last.y - before.y;

      const length = Math.hypot(dx, dy) || 1;

      updatedSegments.push({
        x: last.x + (dx / length) * spacing,
        y: last.y + (dy / length) * spacing,
      });
    }
  }

  next.length = targetLength;
  next.segments = updatedSegments;

  return next;
}

// =====================================
// GROW WORM
// =====================================

export function growWorm(
  worm: Worm,
  amount: number
): Worm {
  if (!worm.alive) return worm;

  const growth = Math.max(
    0,
    Math.floor(
      Number.isFinite(amount) ? amount : 0
    )
  );

  if (growth === 0) return worm;

  const newLength = Math.min(
    GAME_CONFIG.worm.maximumLength,
    worm.length + growth
  );

  return {
    ...worm,
    length: newLength,
  };
}

// =====================================
// REDUCE WORM LENGTH
// =====================================

export function reduceWormLength(
  worm: Worm,
  amount: number
): Worm {
  if (!worm.alive) return worm;

  const reduction = Math.max(
    0,
    Math.floor(
      Number.isFinite(amount) ? amount : 0
    )
  );

  if (reduction === 0) return worm;

  const newLength = Math.max(
    GAME_CONFIG.worm.minimumLength,
    worm.length - reduction
  );

  return {
    ...worm,
    length: newLength,
    segments: worm.segments.slice(
      0,
      newLength
    ),
  };
}

// =====================================
// GET WORM HEAD
// =====================================

export function getWormHead(
  worm: Worm
): Vector2 {
  return {
    x: worm.x,
    y: worm.y,
  };
}