// =====================================================
// THRONES SNAKE ARENA - GAME ENGINE EXPORTS
// =====================================================

// PART 1: GAME CREATION AND TYPES
export {
  createGame,
  WormSoundManager,
} from "./worm-engine-part1";

export type {
  GameState,
  Worm,
} from "./worm-engine-part1";

// PART 2: GAME LOGIC AND MOVEMENT
export {
  updateGame,
  setPlayerDirection,
  setTouchDirection,
  setWormBoost,
} from "./worm-engine-part2";

// PART 3: RENDERING, CONTROLS AND LEADERBOARD
export {
  renderGame,
  pauseGame,
  resumeGame,
  restartGame,
  getLocalLeaderboard,
  applyWormSkin,
  saveLocalLeaderboard,
} from "./worm-engine-part3";
