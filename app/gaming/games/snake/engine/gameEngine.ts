import type {
  GameState,
  GameInput,
  Worm,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

import {
  createWorm,
  updateWormMovement,
} from "./movement";

import {
  createInitialFoods,
  respawnFood,
  animateFoods,
  createDroppedFood,
  limitFoodCount,
} from "./foodEngine";

import {
  collectFood,
  getWormCollision,
  killWorm,
  applyBoostLengthLoss,
} from "./collision";

import {
  createCamera,
  updateCamera,
} from "./camera";

// =====================================
// CONFIGURATION
// =====================================

const FOOD_RESPAWN_INTERVAL =
  GAME_CONFIG.food.spawnInterval;

const MAX_FOOD_DROPS =
  GAME_CONFIG.food.maximumDroppedFood;

const BOOST_MINIMUM_LENGTH =
  GAME_CONFIG.boost.minimumBoostLength;

// =====================================
// CREATE INITIAL GAME
// =====================================

export function createGameState(
  userId: string | null,
  playerName: string,
  viewportWidth: number,
  viewportHeight: number,
  isMobile: boolean
): GameState {
  const arena = {
    width: GAME_CONFIG.arena.width,
    height: GAME_CONFIG.arena.height,
  };

  const player = createWorm(
    "local-player",
    playerName,
    userId,
    arena.width / 2,
    arena.height / 2
  );

  const camera = createCamera(
    player,
    isMobile
  );

  return {
    status: "playing",
    mode: "solo",
    arena,
    player,
    remotePlayers: [],

    foods: createInitialFoods(
      arena.width,
      arena.height,
      player
    ),

    camera,
    totalScore: 0,
    elapsedTime: 0,
    kills: 0,
    gameOver: false,
  };
}

// =====================================
// CREATE DEATH FOOD
// =====================================

function dropPlayerFood(
  player: Worm,
  foods: GameState["foods"]
) {
  const dropCount = Math.min(
    Math.max(0, player.length),
    MAX_FOOD_DROPS
  );

  const dropped = createDroppedFood(
    player,
    dropCount
  );

  return limitFoodCount([
    ...foods,
    ...dropped,
  ]);
}

// =====================================
// UPDATE GAME
// =====================================

export function updateGame(
  state: GameState,
  input: GameInput,
  deltaTime: number,
  viewportWidth: number,
  viewportHeight: number,
  isMobile: boolean
): GameState {
  if (
    state.status !== "playing" ||
    state.gameOver ||
    !state.player.alive
  ) {
    return state;
  }

  const dt = Math.min(
    Math.max(0, deltaTime),
    GAME_CONFIG.performance.maximumDeltaTime
  );

  if (dt <= 0) {
    return state;
  }

  const nextElapsedTime =
    state.elapsedTime + dt;

  let player = updateWormMovement(
    state.player,
    input,
    dt,
    state.arena.width,
    state.arena.height
  );

  let foods = state.foods;

  // Border contact is lethal; never clamp the worm to the wall.
  const hitArenaBoundary =
    player.x <= player.radius ||
    player.y <= player.radius ||
    player.x >= state.arena.width - player.radius ||
    player.y >= state.arena.height - player.radius;

  if (hitArenaBoundary) {
    player = killWorm(player);
    foods = dropPlayerFood(player, foods);
  }

  let remotePlayers = state.remotePlayers;

  const kills = state.kills;

  // =====================================
  // BOOST LENGTH LOSS
  // =====================================

  if (player.boosting) {
    const interval =
      GAME_CONFIG.boost.lengthLossInterval;

    const previousTick = Math.floor(
      state.elapsedTime / interval
    );

    const currentTick = Math.floor(
      nextElapsedTime / interval
    );

    const crossedTick =
      currentTick - previousTick;

    if (
      crossedTick > 0 &&
      player.length > BOOST_MINIMUM_LENGTH
    ) {
      for (
        let tick = 0;
        tick < crossedTick;
        tick++
      ) {
        if (
          player.length <= BOOST_MINIMUM_LENGTH
        ) {
          break;
        }

        const previousLength =
          player.length;

        player = applyBoostLengthLoss(
          player,
          GAME_CONFIG.boost.lengthLossAmount
        );

        const lostLength =
          previousLength - player.length;

        if (lostLength > 0) {
          const dropped = createDroppedFood(
            player,
            Math.min(
              lostLength,
              MAX_FOOD_DROPS
            )
          );

          foods = limitFoodCount([
            ...foods,
            ...dropped,
          ]);
        }
      }
    }
  }

  // =====================================
  // FOOD COLLECTION
  // =====================================

  const collection = collectFood(
    player,
    foods
  );

  player = collection.worm;

  foods = collection.remainingFoods;

  // =====================================
  // FOOD ANIMATION
  // =====================================

  foods = animateFoods(
    foods,
    dt
  );

  // =====================================
  // FOOD RESPAWN
  // =====================================

  const previousRespawnTick = Math.floor(
    state.elapsedTime /
      FOOD_RESPAWN_INTERVAL
  );

  const currentRespawnTick = Math.floor(
    nextElapsedTime /
      FOOD_RESPAWN_INTERVAL
  );

  if (
    currentRespawnTick >
    previousRespawnTick
  ) {
    foods = respawnFood(
      foods,
      state.arena.width,
      state.arena.height,
      player
    );
  }

  // Self-collision is intentionally disabled by THRONES rules.

  // =====================================
  // REMOTE PLAYER COLLISION
  // =====================================

  if (
    player.alive &&
    remotePlayers.length > 0
  ) {
    const collision = getWormCollision(
      player,
      remotePlayers
    );

    if (collision.collided) {
      // Head-to-head: both worms die.
      if (collision.headToHead) {
        const opponent = collision.killer;

        if (opponent) {
          remotePlayers = remotePlayers.map(remote =>
            remote.id === opponent.id
              ? killWorm(remote)
              : remote
          );

          foods = limitFoodCount([
            ...foods,
            ...createDroppedFood(
              opponent,
              Math.min(opponent.length, MAX_FOOD_DROPS)
            ),
          ]);
        }

        player = killWorm(player);
        foods = dropPlayerFood(player, foods);
      } else if (collision.victim?.id === player.id) {
        // Player head hits another player's body: this player dies.
        player = killWorm(player);
        foods = dropPlayerFood(player, foods);
      } else if (collision.victim) {
        // Another player's head hits this player's body: attacker dies.
        const victimId = collision.victim.id;

        remotePlayers = remotePlayers.map(remote =>
          remote.id === victimId
            ? killWorm(remote)
            : remote
        );

        foods = limitFoodCount([
          ...foods,
          ...createDroppedFood(
            collision.victim,
            Math.min(collision.victim.length, MAX_FOOD_DROPS)
          ),
        ]);
      }
    }

    /*
      Remote player deaths, verified kills,
      contest points and rewards must be
      handled by an authoritative server.

      This client engine does not approve
      match scores or wallet rewards.
    */
  }

  // =====================================
  // CAMERA FOLLOW
  // =====================================

  const camera = updateCamera(
    state.camera,
    player,
    viewportWidth,
    viewportHeight,
    isMobile
  );

  // =====================================
  // GAME OVER
  // =====================================

  foods = limitFoodCount(foods);

  const gameOver = !player.alive;

  return {
    ...state,

    status: gameOver
      ? "gameover"
      : "playing",

    player,
    remotePlayers,
    foods,
    camera,

    totalScore: player.score,

    elapsedTime: nextElapsedTime,

    kills,

    gameOver,
  };
}

// =====================================
// PAUSE GAME
// =====================================

export function pauseGame(
  state: GameState
): GameState {
  if (
    state.status !== "playing" ||
    state.gameOver
  ) {
    return state;
  }

  return {
    ...state,
    status: "paused",
  };
}

// =====================================
// RESUME GAME
// =====================================

export function resumeGame(
  state: GameState
): GameState {
  if (state.status !== "paused") {
    return state;
  }

  return {
    ...state,
    status: "playing",
  };
}

// =====================================
// ADD REMOTE PLAYER
// =====================================

export function addRemotePlayer(
  state: GameState,
  worm: Worm
): GameState {
  if (
    worm.id === state.player.id ||
    !worm.alive
  ) {
    return state;
  }

  const exists = state.remotePlayers.some(
    player => player.id === worm.id
  );

  if (exists) {
    return {
      ...state,

      remotePlayers: state.remotePlayers.map(
        player =>
          player.id === worm.id
            ? worm
            : player
      ),
    };
  }

  return {
    ...state,

    remotePlayers: [
      ...state.remotePlayers,
      worm,
    ],
  };
}

// =====================================
// REMOVE REMOTE PLAYER
// =====================================

export function removeRemotePlayer(
  state: GameState,
  playerId: string
): GameState {
  return {
    ...state,

    remotePlayers: state.remotePlayers.filter(
      player => player.id !== playerId
    ),
  };
}

// =====================================
// UPDATE REMOTE PLAYERS
// =====================================

export function updateRemotePlayers(
  state: GameState,
  players: Worm[]
): GameState {
  const filteredPlayers = players.filter(
    player =>
      player.id !== state.player.id
  );

  return {
    ...state,
    remotePlayers: filteredPlayers,
  };
}

// =====================================
// RESET GAME
// =====================================

export function resetGame(
  userId: string | null,
  playerName: string,
  viewportWidth: number,
  viewportHeight: number,
  isMobile: boolean
): GameState {
  return createGameState(
    userId,
    playerName,
    viewportWidth,
    viewportHeight,
    isMobile
  );
}