// =====================================================
// THRONES SNAKE ARENA
// ENGINE PART 2
// MOVEMENT + AI + FOOD + COLLISION
// =====================================================

import {
  GameState,
  Worm,
  Point,
  createFood,
} from "./worm-engine-part1";


// =====================================================
// DISTANCE
// =====================================================

const distance = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
) => {

  return Math.hypot(
    x2 - x1,
    y2 - y1
  );

};


// =====================================================
// PLAYER DIRECTION
// =====================================================

export const setPlayerDirection = (
  game: GameState,
  targetX: number,
  targetY: number
) => {

  if (
    game.gameOver ||
    game.paused ||
    !game.player.alive
  ) return;

  const player = game.player;

  const dx = targetX - player.x;
  const dy = targetY - player.y;

  if (Math.hypot(dx, dy) < 0.001) return;

  const targetAngle = Math.atan2(dy, dx);

  let difference =
    targetAngle - player.angle;

  while (difference > Math.PI) {
    difference -= Math.PI * 2;
  }

  while (difference < -Math.PI) {
    difference += Math.PI * 2;
  }

  // Prevent instant reverse direction.
  if (Math.abs(difference) > Math.PI * 0.85) {
    return;
  }

  player.angle = targetAngle;

  player.targetX = targetX;
  player.targetY = targetY;

};


// =====================================================
// TOUCH DIRECTION
// =====================================================

export const setTouchDirection = (
  game: GameState,
  targetX: number,
  targetY: number
) => {

  setPlayerDirection(
    game,
    targetX,
    targetY
  );

};


// =====================================================
// BOOST
// =====================================================

export const setWormBoost = (
  game: GameState,
  enabled: boolean
) => {

  const player = game.player;

  if (!player.alive || game.gameOver) return;

  player.boost = enabled;

  player.speed = enabled
    ? player.baseSpeed * 1.65
    : player.baseSpeed;

};


// =====================================================
// WORM MOVEMENT
// =====================================================

const moveWorm = (
  worm: Worm
) => {

  if (!worm.alive) return;

  const speed = worm.boost
    ? worm.baseSpeed * 1.65
    : worm.speed;

  worm.x += Math.cos(worm.angle) * speed;

  worm.y += Math.sin(worm.angle) * speed;

  worm.segments.unshift({

    x: worm.x,
    y: worm.y,

  });

  while (
    worm.segments.length > worm.length
  ) {

    worm.segments.pop();

  }

};


// =====================================================
// AI BOT
// =====================================================

const updateBotAI = (
  bot: Worm,
  game: GameState
) => {

  if (!bot.alive) return;

  // Find nearest food.

  let nearestFood = null;

  let nearestDistance = Infinity;

  for (const food of game.foods) {

    const d = distance(
      bot.x,
      bot.y,
      food.x,
      food.y
    );

    if (d < nearestDistance) {

      nearestDistance = d;

      nearestFood = food;

    }

  }

  if (nearestFood) {

    const desiredAngle = Math.atan2(

      nearestFood.y - bot.y,

      nearestFood.x - bot.x

    );

    let difference =
      desiredAngle - bot.angle;

    while (difference > Math.PI) {
      difference -= Math.PI * 2;
    }

    while (difference < -Math.PI) {
      difference += Math.PI * 2;
    }

    bot.angle += Math.max(
      -0.055,
      Math.min(0.055, difference)
    );

  }

  // Avoid world boundaries.

  const margin = 180;

  if (bot.x < margin) {
    bot.angle = 0;
  }

  if (bot.x > game.worldSize - margin) {
    bot.angle = Math.PI;
  }

  if (bot.y < margin) {
    bot.angle = Math.PI / 2;
  }

  if (bot.y > game.worldSize - margin) {
    bot.angle = -Math.PI / 2;
  }

};


// =====================================================
// FOOD COLLECTION
// =====================================================

const collectFood = (
  worm: Worm,
  game: GameState
) => {

  for (
    let i = game.foods.length - 1;
    i >= 0;
    i--
  ) {

    const food = game.foods[i];

    const d = distance(
      worm.x,
      worm.y,
      food.x,
      food.y
    );

    if (
      d < worm.radius + food.radius
    ) {

      worm.score += food.value;

      worm.length += food.value;

      if (!worm.isBot) {

        game.score = worm.score;

      }

      game.foods.splice(i, 1);

      game.foods.push(createFood());

    }

  }

};


// =====================================================
// COLLISION DETECTION
// =====================================================

const checkWorldCollision = (
  worm: Worm,
  game: GameState
) => {

  const margin = worm.radius;

  if (
    worm.x < margin ||
    worm.y < margin ||
    worm.x > game.worldSize - margin ||
    worm.y > game.worldSize - margin
  ) {

    worm.alive = false;

  }

};


const checkSelfCollision = (
  worm: Worm
) => {

  if (worm.segments.length < 15) return;

  for (
    let i = 12;
    i < worm.segments.length;
    i += 3
  ) {

    const segment = worm.segments[i];

    if (
      distance(
        worm.x,
        worm.y,
        segment.x,
        segment.y
      ) < worm.radius * 1.4
    ) {

      worm.alive = false;

      return;

    }

  }

};


// =====================================================
// WORM VS WORM COLLISION
// =====================================================

const checkWormCollision = (
  game: GameState
) => {

  for (const worm of game.worms) {

    if (!worm.alive) continue;

    for (const other of game.worms) {

      if (
        !other.alive ||
        other.id === worm.id
      ) continue;

      for (
        let i = 8;
        i < other.segments.length;
        i += 3
      ) {

        const segment = other.segments[i];

        if (
          distance(
            worm.x,
            worm.y,
            segment.x,
            segment.y
          ) < worm.radius + other.radius
        ) {

          worm.alive = false;

          break;

        }

      }

    }

  }

};


// =====================================================
// UPDATE GAME
// =====================================================

export const updateGame = (
  game: GameState
) => {

  if (
    game.gameOver ||
    game.paused
  ) return;

  const now = Date.now();

  const delta = Math.min(
    (now - game.lastUpdate) / 16.67,
    2
  );

  game.lastUpdate = now;

  game.elapsed += delta;


  // Update player movement.

  moveWorm(game.player);


  // Update AI.

  for (const bot of game.bots) {

    if (!bot.alive) continue;

    updateBotAI(bot, game);

    moveWorm(bot);

  }


  // Collect food.

  for (const worm of game.worms) {

    if (!worm.alive) continue;

    collectFood(worm, game);

  }


  // Collision checks.

  for (const worm of game.worms) {

    if (!worm.alive) continue;

    checkWorldCollision(worm, game);

    checkSelfCollision(worm);

  }


  checkWormCollision(game);


  // Camera follows player.

  game.cameraX +=
    (game.player.x - game.cameraX) * 0.12;

  game.cameraY +=
    (game.player.y - game.cameraY) * 0.12;


  // Game over.

  if (!game.player.alive) {

    game.gameOver = true;

    game.player.boost = false;

  }

};


// =====================================================
// END ENGINE PART 2
// =====================================================