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
  getWormCollision,
  killWorm,
  applyBoostLengthLoss,
} from "./collision";

import {
  createCamera,
  updateCamera,
} from "./camera";

// =====================================
// CONSTANTS
// =====================================

const FOOD_RESPAWN_INTERVAL = 500;
const MAX_FOOD_DROPS_PER_EVENT = 100;
const BOOST_MINIMUM_LENGTH = 10;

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
    state.gameOver ||
    !state.player.alive
  ) {
    return state;
  }

  const dt = Math.min(
    Math.max(0, deltaTime),
    GAME_CONFIG.performance.maximumDeltaTime
  );

  if (dt === 0) return state;

  let player = updateWormMovement(
    state.player,
    input,
    dt,
    state.arena.width,
    state.arena.height
  );

  let foods = state.foods;

  let remotePlayers = state.remotePlayers;

  let kills = state.kills;

  // =====================================
  // BOOST LENGTH LOSS
  // =====================================

  if (player.boosting) {
    const nextElapsed =
      state.elapsedTime + dt;

    const interval =
      GAME_CONFIG.boost.lengthLossInterval;

    const previousTick = Math.floor(
      state.elapsedTime / interval
    );

    const currentTick = Math.floor(
      nextElapsed / interval
    );

    if (currentTick > previousTick) {
      if (
        player.length > BOOST_MINIMUM_LENGTH
      ) {
        const previousLength = player.length;

        player = applyBoostLengthLoss(
          player,
          GAME_CONFIG.boost.lengthLossAmount
        );

        const lostLength =
          previousLength - player.length;

        if (lostLength > 0) {
          const dropped = createDroppedFood(
            player,
            lostLength
          );

          foods = [
            ...foods,
            ...dropped,
          ];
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
  // TIMED FOOD RESPAWN
  // =====================================

  const previousRespawnTick = Math.floor(
    state.elapsedTime / FOOD_RESPAWN_INTERVAL
  );

  const currentRespawnTick = Math.floor(
    (state.elapsedTime + dt) /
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

  // =====================================
  // SELF COLLISION
  // =====================================

  if (checkSelfCollision(player)) {
    player = killWorm(player);

    const dropped = createDroppedFood(
      player,
      Math.min(
        player.length,
        MAX_FOOD_DROPS_PER_EVENT
      )
    );

    foods = [
      ...foods,
      ...dropped,
    ];
  }

  // =====================================
  // REMOTE WORM COLLISION
  // =====================================

  if (player.alive && remotePlayers.length > 0) {
    const collision = getWormCollision(
      player,
      remotePlayers
    );

    if (collision.collided) {
      if (
        collision.victim?.id === player.id
      ) {
        player = killWorm(player);

        const dropped = createDroppedFood(
          player,
          Math.min(
            player.length,
            MAX_FOOD_DROPS_PER_EVENT
          )
        );

        foods = [
          ...foods,
          ...dropped,
        ];

        // Do not award a client-side
        // authoritative kill or reward.
      } else if (collision.victim) {
        remotePlayers = remotePlayers.map(
          remote =>
            remote.id === collision.victim?.id
              ? killWorm(remote)
              : remote
        );

        if (
          collision.killer?.id === player.id
        ) {
          kills += 1;
          player = {
            ...player,
            kills: player.kills + 1,
          };
        }
      }
    }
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

    elapsedTime:
      state.elapsedTime + dt,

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