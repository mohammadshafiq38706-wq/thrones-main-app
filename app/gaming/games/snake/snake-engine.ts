// snake-engine.ts
export const BOARD_SIZE = 30;

export type Point = { x: number; y: number };
export type Direction = Point;

export const UP: Direction = { x: 0, y: -1 };
export const DOWN: Direction = { x: 0, y: 1 };
export const LEFT: Direction = { x: -1, y: 0 };
export const RIGHT: Direction = { x: 1, y: 0 };

export type GameState = {
  size: number;
  snake: Point[]; // [0] = head
  direction: Direction;
  queue: Direction[]; // agle turns (max 2)
  food: Point | null;
  score: number;
};

export type StepEvent = "moved" | "ate" | "died" | "won";
export type StepResult = { state: GameState; event: StepEvent };

const POINTS_PER_FOOD = 10;

export function levelForScore(score: number): number {
  return Math.floor(score / 50) + 1;
}

// Milliseconds per step. Level ke saath speed badhti hai.
export function speedForScore(score: number): number {
  return Math.max(70, 150 - levelForScore(score) * 8);
}

function placeFood(state: GameState, random: () => number): Point | null {
  const taken = new Set(state.snake.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];

  for (let y = 0; y < state.size; y++) {
    for (let x = 0; x < state.size; x++) {
      if (!taken.has(`${x},${y}`)) free.push({ x, y });
    }
  }

  if (free.length === 0) return null;
  return free[Math.floor(random() * free.length)];
}

export function createGame(random: () => number = Math.random): GameState {
  const mid = Math.floor(BOARD_SIZE / 2);
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];

  const base: GameState = {
    size: BOARD_SIZE,
    snake,
    direction: RIGHT,
    queue: [],
    food: null,
    score: 0,
  };

  return { ...base, food: placeFood(base, random) };
}

// Ulta direction (180 degree) aur duplicate turn ignore hote hain.
export function enqueueDirection(state: GameState, dir: Direction): GameState {
  const last =
    state.queue.length > 0 ? state.queue[state.queue.length - 1] : state.direction;

  if (dir.x === -last.x && dir.y === -last.y) return state;
  if (dir.x === last.x && dir.y === last.y) return state;
  if (state.queue.length >= 2) return state;

  return { ...state, queue: [...state.queue, dir] };
}

export function stepGame(
  state: GameState,
  random: () => number = Math.random
): StepResult {
  const direction = state.queue[0] ?? state.direction;
  const queue = state.queue.slice(1);
  const head = state.snake[0];
  const next = { x: head.x + direction.x, y: head.y + direction.y };

  const outside =
    next.x < 0 || next.y < 0 || next.x >= state.size || next.y >= state.size;

  const ate =
    state.food !== null && next.x === state.food.x && next.y === state.food.y;

  // Agar khaya nahi, to poonchh hat jaayegi, isliye woh collision mein nahi aati
  const bodyToCheck = ate ? state.snake : state.snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((p) => p.x === next.x && p.y === next.y);

  if (outside || hitSelf) {
    return { state: { ...state, direction, queue }, event: "died" };
  }

  const snake = ate
    ? [next, ...state.snake]
    : [next, ...state.snake.slice(0, -1)];

  if (!ate) {
    return { state: { ...state, snake, direction, queue }, event: "moved" };
  }

  const grown: GameState = {
    ...state,
    snake,
    direction,
    queue,
    score: state.score + POINTS_PER_FOOD,
  };
  const food = placeFood(grown, random);

  return {
    state: { ...grown, food },
    event: food ? "ate" : "won",
  };
}