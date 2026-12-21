/**
 * Snake Arena game engine.
 *
 * Pure functions only: no React, no DOM, no timers. The page owns rendering
 * and timing, the engine owns the rules. That keeps the rules easy to test.
 */

export type Point = { x: number; y: number };
export type Direction = Point;
export type Rng = () => number;

export type StepEvent = "moved" | "ate" | "died" | "won";

export type GameState = {
  size: number;
  /** Head first. */
  snake: Point[];
  /** null only when the board is completely full. */
  food: Point | null;
  /** Direction the snake moved on its last step. */
  direction: Direction;
  /** Turns waiting for the next steps (max MAX_QUEUE). */
  queue: Direction[];
  score: number;
};

export const BOARD_SIZE = 21;
export const POINTS_PER_FOOD = 10;
export const POINTS_PER_LEVEL = 50;
export const MAX_QUEUE = 2;

export const UP: Direction = { x: 0, y: -1 };
export const DOWN: Direction = { x: 0, y: 1 };
export const LEFT: Direction = { x: -1, y: 0 };
export const RIGHT: Direction = { x: 1, y: 0 };

const isSame = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const isOpposite = (a: Direction, b: Direction) => a.x === -b.x && a.y === -b.y;

/** Picks a random free cell, or null when the snake fills the board. */
export function createFood(
  snake: Point[],
  rng: Rng = Math.random,
  size: number = BOARD_SIZE
): Point | null {
  const taken = new Set(snake.map((p) => p.y * size + p.x));
  const free: number[] = [];

  for (let i = 0; i < size * size; i++) {
    if (!taken.has(i)) free.push(i);
  }

  if (free.length === 0) return null;

  const cell = free[Math.floor(rng() * free.length)];
  return { x: cell % size, y: Math.floor(cell / size) };
}

export function createGame(
  rng: Rng = Math.random,
  size: number = BOARD_SIZE
): GameState {
  const cx = Math.floor(size / 2);
  const snake: Point[] = [
    { x: cx, y: cx },
    { x: cx - 1, y: cx },
    { x: cx - 2, y: cx },
  ];

  return {
    size,
    snake,
    food: createFood(snake, rng, size),
    direction: RIGHT,
    queue: [],
    score: 0,
  };
}

/**
 * Queues a turn. Turns are checked against the last queued turn (or the
 * current direction), so two quick key presses between steps both count and
 * the snake can never reverse into itself.
 */
export function enqueueDirection(
  state: GameState,
  dir: Direction
): GameState {
  if (state.queue.length >= MAX_QUEUE) return state;

  const last = state.queue.length
    ? state.queue[state.queue.length - 1]
    : state.direction;

  if (isSame(dir, last) || isOpposite(dir, last)) return state;

  return { ...state, queue: [...state.queue, dir] };
}

/** Advances the game by one step. */
export function stepGame(
  state: GameState,
  rng: Rng = Math.random
): { state: GameState; event: StepEvent } {
  const direction = state.queue[0] ?? state.direction;
  const queue = state.queue.slice(1);
  const head = state.snake[0];
  const next: Point = { x: head.x + direction.x, y: head.y + direction.y };

  const hitWall =
    next.x < 0 || next.x >= state.size || next.y < 0 || next.y >= state.size;

  if (hitWall) {
    return { state: { ...state, direction, queue }, event: "died" };
  }

  const eating = state.food !== null && isSame(next, state.food);

  // The tail moves away this step unless the snake is growing.
  const body = eating ? state.snake : state.snake.slice(0, -1);

  if (body.some((part) => isSame(part, next))) {
    return { state: { ...state, direction, queue }, event: "died" };
  }

  const snake = [next, ...state.snake];

  if (!eating) {
    snake.pop();
    return { state: { ...state, snake, direction, queue }, event: "moved" };
  }

  const food = createFood(snake, rng, state.size);
  const score = state.score + POINTS_PER_FOOD;

  return {
    state: { ...state, snake, food, direction, queue, score },
    event: food ? "ate" : "won",
  };
}

export const levelForScore = (score: number) =>
  Math.floor(score / POINTS_PER_LEVEL) + 1;

/** Milliseconds per step. Gets faster every level, never below 65 ms. */
export const speedForScore = (score: number) =>
  Math.max(65, 150 - Math.floor(score / POINTS_PER_LEVEL) * 10);

export const speedLabel = (stepMs: number) =>
  stepMs <= 80 ? "FAST" : stepMs <= 120 ? "MEDIUM" : "NORMAL";
