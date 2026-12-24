import type {
  Worm,
  GameInput,
  Vector2,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

const TAU = Math.PI * 2;

function normalizeAngle(angle: number) {
  while (angle > Math.PI) angle -= TAU;
  while (angle < -Math.PI) angle += TAU;

  return angle;
}

export function createWorm(
  id: string,
  name: string,
  userId: string | null,
  x: number,
  y: number
): Worm {
  const segments = [];

  for (
    let i = 0;
    i < GAME_CONFIG.worm.initialLength;
    i++
  ) {
    segments.push({
      x: x - i * GAME_CONFIG.worm.segmentSpacing,
      y,
    });
  }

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

    length: GAME_CONFIG.worm.initialLength,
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

export function updateWormMovement(
  worm: Worm,
  input: GameInput,
  deltaTime: number,
  arenaWidth: number,
  arenaHeight: number
): Worm {
  if (!worm.alive) return worm;

  const next = {
    ...worm,
    segments: worm.segments.map(segment => ({ ...segment })),
  };

  const dt = Math.min(deltaTime, 40) / 16.67;

  if (input.direction !== null) {
    next.targetAngle = input.direction;
  }

  const difference = normalizeAngle(
    next.targetAngle - next.angle
  );

  const turnAmount =
    GAME_CONFIG.worm.turnSpeed * dt;

  next.angle += Math.max(
    -turnAmount,
    Math.min(turnAmount, difference)
  );

  next.angle = normalizeAngle(next.angle);

  next.boosting = input.boosting &&
    next.length > GAME_CONFIG.worm.minimumLength;

  next.speed = next.boosting
    ? GAME_CONFIG.worm.boostSpeed
    : GAME_CONFIG.worm.normalSpeed;

  const distance = next.speed * dt;

  next.x += Math.cos(next.angle) * distance;
  next.y += Math.sin(next.angle) * distance;

  // Arena boundary
  next.x = Math.max(
    next.radius,
    Math.min(arenaWidth - next.radius, next.x)
  );

  next.y = Math.max(
    next.radius,
    Math.min(arenaHeight - next.radius, next.y)
  );

  const head = {
    x: next.x,
    y: next.y,
  };

  const previousSegments = next.segments;

  const updatedSegments = [head];

  for (let i = 1; i < next.length; i++) {
    const previous = updatedSegments[i - 1];

    const oldSegment = previousSegments[i];

    if (!oldSegment) {
      updatedSegments.push({ ...previous });
      continue;
    }

    const dx = oldSegment.x - previous.x;
    const dy = oldSegment.y - previous.y;

    const distanceBetween = Math.hypot(dx, dy);

    const spacing = GAME_CONFIG.worm.segmentSpacing;

    if (distanceBetween > spacing) {
      const ratio = spacing / distanceBetween;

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
  }

  next.segments = updatedSegments;

  return next;
}

export function growWorm(
  worm: Worm,
  amount: number
): Worm {
  const growth = Math.max(0, Math.floor(amount));

  if (growth === 0) return worm;

  return {
    ...worm,
    length: Math.min(
      GAME_CONFIG.worm.maximumLength,
      worm.length + growth
    ),
  };
}

export function reduceWormLength(
  worm: Worm,
  amount: number
): Worm {
  const newLength = Math.max(
    GAME_CONFIG.worm.minimumLength,
    worm.length - amount
  );

  return {
    ...worm,
    length: newLength,
    segments: worm.segments.slice(0, newLength),
  };
}

export function getWormHead(worm: Worm): Vector2 {
  return {
    x: worm.x,
    y: worm.y,
  };
}