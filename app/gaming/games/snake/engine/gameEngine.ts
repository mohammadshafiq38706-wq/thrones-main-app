export type Point = {
  x: number;
  y: number;
};

export type Food = {
  x: number;
  y: number;
  size: number;
  value: number;
  color: string;
};

export type GameState = {
  worm: Point[];
  foods: Food[];
  angle: number;
  score: number;
  length: number;
  worldSize: number;
  lastTime: number;
};

const FOOD_COLORS = [
  "#63E6BE",
  "#8B7CFF",
  "#FFCA68",
  "#FF6B8A",
  "#54B7FF",
  "#FFFFFF",
];

function random(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export function createGameState(): GameState {
  const center = 1500;

  const worm: Point[] = [];

  for (let i = 0; i < 12; i++) {
    worm.push({
      x: center - i * 12,
      y: center,
    });
  }

  const foods: Food[] = [];

  for (let i = 0; i < 180; i++) {
    foods.push(createFood(3000));
  }

  return {
    worm,
    foods,
    angle: 0,
    score: 0,
    length: 12,
    worldSize: 3000,
    lastTime: 0,
  };
}

function createFood(worldSize: number): Food {
  return {
    x: random(100, worldSize - 100),
    y: random(100, worldSize - 100),
    size: random(4, 9),
    value: 1,
    color:
      FOOD_COLORS[
        Math.floor(Math.random() * FOOD_COLORS.length)
      ],
  };
}

export function updateGame(
  state: GameState,
  direction: Point,
  boost: boolean,
  deltaTime: number
) {
  const head = state.worm[0];

  const magnitude = Math.sqrt(
    direction.x * direction.x +
    direction.y * direction.y
  );

  if (magnitude > 0.08) {
    const targetAngle = Math.atan2(
      direction.y,
      direction.x
    );

    let difference = targetAngle - state.angle;

    while (difference > Math.PI) {
      difference -= Math.PI * 2;
    }

    while (difference < -Math.PI) {
      difference += Math.PI * 2;
    }

    state.angle += difference * Math.min(1, deltaTime * 8);
  }

  const speed = boost ? 230 : 145;

  const movement = speed * deltaTime;

  const nextHead = {
    x: head.x + Math.cos(state.angle) * movement,
    y: head.y + Math.sin(state.angle) * movement,
  };

  // Arena boundary

  const margin = 35;

  nextHead.x = Math.max(
    margin,
    Math.min(state.worldSize - margin, nextHead.x)
  );

  nextHead.y = Math.max(
    margin,
    Math.min(state.worldSize - margin, nextHead.y)
  );

  state.worm.unshift(nextHead);

  // Body follows head

  const spacing = 11;

  for (let i = 1; i < state.worm.length; i++) {
    const previous = state.worm[i - 1];
    const current = state.worm[i];

    const dx = previous.x - current.x;
    const dy = previous.y - current.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > spacing) {
      const amount = (distance - spacing) / distance;

      current.x += dx * amount;
      current.y += dy * amount;
    }
  }

  // Remove extra body segments

  while (state.worm.length > state.length) {
    state.worm.pop();
  }

  // Food collision

  for (let i = state.foods.length - 1; i >= 0; i--) {
    const food = state.foods[i];

    const dx = nextHead.x - food.x;
    const dy = nextHead.y - food.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 17 + food.size) {
      state.score += food.value;
      state.length += 2;

      state.foods.splice(i, 1);

      state.foods.push(createFood(state.worldSize));
    }
  }

  // Keep food populated

  while (state.foods.length < 180) {
    state.foods.push(createFood(state.worldSize));
  }
}

export function renderGame(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  state: GameState
) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const head = state.worm[0];

  context.clearRect(0, 0, width, height);

  // Camera follows player

  const cameraX = head.x - width / 2;
  const cameraY = head.y - height / 2;

  context.save();

  context.translate(-cameraX, -cameraY);

  // Arena background

  context.fillStyle = "#090D18";

  context.fillRect(
    cameraX,
    cameraY,
    width,
    height
  );

  // Grid

  const gridSize = 50;

  context.strokeStyle = "rgba(139,124,255,0.09)";
  context.lineWidth = 1;

  const startX =
    Math.floor(cameraX / gridSize) * gridSize;

  const startY =
    Math.floor(cameraY / gridSize) * gridSize;

  for (
    let x = startX;
    x < cameraX + width + gridSize;
    x += gridSize
  ) {
    context.beginPath();
    context.moveTo(x, cameraY);
    context.lineTo(x, cameraY + height);
    context.stroke();
  }

  for (
    let y = startY;
    y < cameraY + height + gridSize;
    y += gridSize
  ) {
    context.beginPath();
    context.moveTo(cameraX, y);
    context.lineTo(cameraX + width, y);
    context.stroke();
  }

  // Arena boundary

  context.strokeStyle = "rgba(99,230,190,0.45)";
  context.lineWidth = 5;

  context.strokeRect(
    0,
    0,
    state.worldSize,
    state.worldSize
  );

  // Food

  for (const food of state.foods) {
    context.beginPath();

    context.fillStyle = food.color;

    context.shadowColor = food.color;
    context.shadowBlur = 12;

    context.arc(
      food.x,
      food.y,
      food.size,
      0,
      Math.PI * 2
    );

    context.fill();
  }

  context.shadowBlur = 0;

  // Worm body

  for (let i = state.worm.length - 1; i >= 0; i--) {
    const segment = state.worm[i];

    const radius = i === 0 ? 15 : 12;

    context.beginPath();

    context.fillStyle =
      i % 2 === 0 ? "#63E6BE" : "#43B99A";

    context.shadowColor = "#63E6BE";
    context.shadowBlur = i === 0 ? 18 : 5;

    context.arc(
      segment.x,
      segment.y,
      radius,
      0,
      Math.PI * 2
    );

    context.fill();
  }

  context.shadowBlur = 0;

  // Head and eyes

  const eyeDistance = 7;

  const eyeX =
    head.x + Math.cos(state.angle) * eyeDistance;

  const eyeY =
    head.y + Math.sin(state.angle) * eyeDistance;

  const sideAngle = state.angle + Math.PI / 2;

  for (const side of [-1, 1]) {
    const x =
      eyeX + Math.cos(sideAngle) * side * 7;

    const y =
      eyeY + Math.sin(sideAngle) * side * 7;

    context.beginPath();

    context.fillStyle = "#FFFFFF";

    context.arc(x, y, 4.5, 0, Math.PI * 2);

    context.fill();

    context.beginPath();

    context.fillStyle = "#090D18";

    context.arc(
      x + Math.cos(state.angle) * 1.5,
      y + Math.sin(state.angle) * 1.5,
      2,
      0,
      Math.PI * 2
    );

    context.fill();
  }

  context.restore();
}