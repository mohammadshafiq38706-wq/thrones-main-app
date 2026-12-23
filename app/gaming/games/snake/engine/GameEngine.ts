export {
  createGame,
  WormSoundManager,
} from "./worm-engine-part1";

export type {
  GameState,
  Worm,
} from "./worm-engine-part1";

export {
  updateGame,
  setPlayerDirection,
  setTouchDirection,
  setWormBoost,
} from "./worm-engine-part2";

export {
  renderGame,
  pauseGame,
  resumeGame,
  restartGame,
  getLocalLeaderboard,
  applyWormSkin,
} from "./worm-engine-part3";