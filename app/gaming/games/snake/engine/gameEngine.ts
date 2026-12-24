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
} from "./foodEngine";

import {
  collectFood,
  checkSelfCollision,
  killWorm,
  applyBoostLengthLoss,
} from "./collision";

import {
  createCamera,
  updateCamera,
} from "./camera";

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
    state.gameOver
  ) {
    return state;
  }

  const dt = Math.min(
    deltaTime,
    GAME_CONFIG.performance.maximumDeltaTime
  );

  let player = updateWormMovement(
    state.player,
    input,
    dt,
    state.arena.width,
    state.arena.height
  );

  let foods = state.foods;

  // =====================================
  // BOOST LENGTH LOSS
  // =====================================

  if (player.boosting) {
    const nextElapsed =
      state.elapsedTime + dt;

    const interval =
      GAME_CONFIG.boost.lengthLossInterval;

    if (
      Math.floor(nextElapsed / interval) >
      Math.floor(state.elapsedTime / interval)
    ) {
      player = applyBoostLengthLoss(
        player,
        GAME_CONFIG.boost.lengthLossAmount
      );

      // Dropped food from boosting worm.
      const dropped = createDroppedFood(
        player,
        1
      );

      foods = [...foods, ...dropped];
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

  foods = respawnFood(
    foods,
    state.arena.width,
    state.arena.height,
    player
  );

  // =====================================
  // SELF COLLISION
  // =====================================

  if (checkSelfCollision(player)) {
    player = killWorm(player);

    const dropped = createDroppedFood(
      player,
      Math.min(player.length, 100)
    );

    foods = [...foods, ...dropped];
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

  const gameOver = !player.alive;

  return {
    ...state,

    status: gameOver
      ? "gameover"
      : "playing",

    player,

    foods,

    camera,

    totalScore: player.score,

    elapsedTime: state.elapsedTime + dt,

    gameOver,
  };
}

// =====================================
// PAUSE GAME
// =====================================

export function pauseGame(
  state: GameState
): GameState {
  if (state.status !== "playing") {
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
  if (worm.id === state.player.id) {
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