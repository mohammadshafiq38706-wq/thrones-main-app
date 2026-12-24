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
  type: string;
};

export type Enemy = {
  worm: Point[];
  angle: number;
  speed: number;
  color: string;
  targetAngle: number;
  turnTimer: number;
  alive: boolean;
};

export type GameState = {
  worm: Point[];
  foods: Food[];
  enemies: Enemy[];
  angle: number;
  score: number;
  length: number;
  worldSize: number;
  dead: boolean;
  boostTimer: number;
};

const FOOD_TYPES = [
  { type: "berry", color: "#FF6B8A", value: 1, size: 6 },
  { type: "orange", color: "#FFAA45", value: 2, size: 7 },
  { type: "mint", color: "#63E6BE", value: 3, size: 8 },
  { type: "crystal", color: "#8B7CFF", value: 5, size: 9 },
  { type: "gold", color: "#FFD166", value: 10, size: 11 },
];

const ENEMY_COLORS = [
  "#FF6B8A",
  "#8B7CFF",
  "#54B7FF",
  "#FFAA45",
  "#E879F9",
];

function random(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function createFood(worldSize: number): Food {
  const type = FOOD_TYPES[
    Math.floor(Math.random() * FOOD_TYPES.length)
  ];

  return {
    x: random(100, worldSize - 100),
    y: random(100, worldSize - 100),
    size: type.size,
    value: type.value,
    color: type.color,
    type: type.type,
  };
}

function createEnemy(
  worldSize: number,
  color: string
): Enemy {
  const x = random(400, worldSize - 400);
  const y = random(400, worldSize - 400);

  const angle = random(0, Math.PI * 2);
  const worm: Point[] = [];

  for (let i = 0; i < 18; i++) {
    worm.push({
      x: x - Math.cos(angle) * i * 11,
      y: y - Math.sin(angle) * i * 11,
    });
  }

  return {
    worm,
    angle,
    speed: random(85, 115),
    color,
    targetAngle: angle,
    turnTimer: random(1, 3),
    alive: true,
  };
}

export function createGameState(): GameState {
  const worldSize = 3000;
  const center = worldSize / 2;

  const worm: Point[] = [];

  for (let i = 0; i < 12; i++) {
    worm.push({
      x: center - i * 12,
      y: center,
    });
  }

  const foods: Food[] = [];

  for (let i = 0; i < 220; i++) {
    foods.push(createFood(worldSize));
  }

  const enemies = ENEMY_COLORS.map((color) =>
    createEnemy(worldSize, color)
  );

  return {
    worm,
    foods,
    enemies,
    angle: 0,
    score: 0,
    length: 12,
    worldSize,
    dead: false,
    boostTimer: 0,
  };
}

function moveBody(
  worm: Point[],
  targetLength: number
) {
  const spacing = 11;

  for (let i = 1; i < worm.length; i++) {
    const previous = worm[i - 1];
    const current = worm[i];

    const dx = previous.x - current.x;
    const dy = previous.y - current.y;

    const dist = Math.hypot(dx, dy);

    if (dist > spacing) {
      const amount = (dist - spacing) / dist;

      current.x += dx * amount;
      current.y += dy * amount;
    }
  }

  while (worm.length > targetLength) {
    worm.pop();
  }
}

function dropFood(
  state: GameState,
  worm: Point[]
) {
  for (let i = 0; i < worm.length; i += 2) {
    const segment = worm[i];

    state.foods.push({
      x: segment.x + random(-10, 10),
      y: segment.y + random(-10, 10),
      size: 7,
      value: 2,
      color: "#FFD166",
      type: "drop",
    });
  }
}

function updateEnemy(
  enemy: Enemy,
  state: GameState,
  dt: number
) {
  if (!enemy.alive) return;

  const head = enemy.worm[0];

  enemy.turnTimer -= dt;

  if (enemy.turnTimer <= 0) {
    const nearbyFood = state.foods
      .filter(
        (food) => distance(head, food) < 450
      )
      .sort(
        (a, b) =>
          distance(head, a) - distance(head, b)
      )[0];

    if (nearbyFood) {
      enemy.targetAngle = Math.atan2(
        nearbyFood.y - head.y,
        nearbyFood.x - head.x
      );
    } else {
      enemy.targetAngle += random(-1.5, 1.5);
    }

    enemy.turnTimer = random(1, 2.5);
  }

  let difference = enemy.targetAngle - enemy.angle;

  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;

  enemy.angle += difference * Math.min(1, dt * 2.5);

  const nextHead = {
    x: head.x + Math.cos(enemy.angle) * enemy.speed * dt,
    y: head.y + Math.sin(enemy.angle) * enemy.speed * dt,
  };

  const margin = 60;

  if (
    nextHead.x < margin ||
    nextHead.x > state.worldSize - margin ||
    nextHead.y < margin ||
    nextHead.y > state.worldSize - margin
  ) {
    enemy.targetAngle += Math.PI + random(-0.5, 0.5);
  }

  enemy.worm.unshift(nextHead);

  moveBody(enemy.worm, enemy.worm.length);
  
  const headFoodIndex = state.foods.findIndex(
    (food) => distance(nextHead, food) < 17 + food.size
  );

  if (headFoodIndex !== -1) {
    const food = state.foods.splice(headFoodIndex, 1)[0];

    if (food) {
      enemy.worm.push({ ...enemy.worm[enemy.worm.length - 1] });
    }
  }
}

export function updateGame(
  state: GameState,
  direction: Point,
  boost: boolean,
  deltaTime: number
) {
  if (state.dead) return;

  const dt = Math.min(deltaTime, 0.04);
  const head = state.worm[0];

  // Player steering

  const magnitude = Math.hypot(direction.x, direction.y);

  if (magnitude > 0.08) {
    const targetAngle = Math.atan2(direction.y, direction.x);

    let difference = targetAngle - state.angle;

    while (difference > Math.PI) difference -= Math.PI * 2;
    while (difference < -Math.PI) difference += Math.PI * 2;

    state.angle += difference * Math.min(1, dt * 8);
  }

  // Boost penalty

  let speed = 145;

  if (boost && state.length > 8) {
    speed = 230;
    state.boostTimer += dt;

    if (state.boostTimer >= 0.18) {
      state.boostTimer = 0;
      state.length = Math.max(8, state.length - 1);
      state.worm.pop();

      const tail = state.worm[state.worm.length - 1];

      if (tail) {
        state.foods.push({
          x: tail.x,
          y: tail.y,
          size: 6,
          value: 1,
          color: "#63E6BE",
          type: "boost-drop",
        });
      }
    }
  } else {
    state.boostTimer = 0;
  }

  // Player movement

  const nextHead = {
    x: head.x + Math.cos(state.angle) * speed * dt,
    y: head.y + Math.sin(state.angle) * speed * dt,
  };

  const margin = 35;

  if (
    nextHead.x < margin ||
    nextHead.x > state.worldSize - margin ||
    nextHead.y < margin ||
    nextHead.y > state.worldSize - margin
  ) {
    state.dead = true;
    dropFood(state, state.worm);
    return;
  }

  state.worm.unshift(nextHead);

  moveBody(state.worm, state.length);

  // Player eats food

  for (let i = state.foods.length - 1; i >= 0; i--) {
    const food = state.foods[i];

    if (distance(nextHead, food) < 17 + food.size) {
      state.score += food.value;
      state.length += food.value >= 5 ? 3 : 2;

      state.foods.splice(i, 1);
    }
  }

  // AI update

  for (const enemy of state.enemies) {
    updateEnemy(enemy, state, dt);
  }

  // Player collision with enemy body

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

    for (let i = 0; i < enemy.worm.length; i++) {
      if (distance(nextHead, enemy.worm[i]) < 18) {
        state.dead = true;
        dropFood(state, state.worm);
        return;
      }
    }
  }

  // Player self collision

  for (let i = 12; i < state.worm.length; i++) {
    if (distance(nextHead, state.worm[i]) < 14) {
      state.dead = true;
      dropFood(state, state.worm);
      return;
    }
  }

  // Enemy death and food drop

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

    const enemyHead = enemy.worm[0];

    for (const other of state.enemies) {
      if (other === enemy || !other.alive) continue;

      for (let i = 3; i < other.worm.length; i++) {
        if (distance(enemyHead, other.worm[i]) < 15) {
          enemy.alive = false;
          dropFood(state, enemy.worm);
          break;
        }
      }

      if (!enemy.alive) break;
    }
  }

  // Respawn dead AI

  for (let i = 0; i < state.enemies.length; i++) {
    if (!state.enemies[i].alive) {
      state.enemies[i] = createEnemy(
        state.worldSize,
        ENEMY_COLORS[i]
      );
    }
  }

  // Maintain food count

  while (state.foods.length < 220) {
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

  const cameraX = head.x - width / 2;
  const cameraY = head.y - height / 2;

  context.clearRect(0, 0, width, height);

  context.save();
  context.translate(-cameraX, -cameraY);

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

  for (
    let x = Math.floor(cameraX / gridSize) * gridSize;
    x < cameraX + width + gridSize;
    x += gridSize
  ) {
    context.beginPath();
    context.moveTo(x, cameraY);
    context.lineTo(x, cameraY + height);
    context.stroke();
  }

  for (
    let y = Math.floor(cameraY / gridSize) * gridSize;
    y < cameraY + height + gridSize;
    y += gridSize
  ) {
    context.beginPath();
    context.moveTo(cameraX, y);
    context.lineTo(cameraX + width, y);
    context.stroke();
  }

  // Arena border

  context.strokeStyle = "rgba(99,230,190,0.5)";
  context.lineWidth = 5;
  context.strokeRect(0, 0, state.worldSize, state.worldSize);

  // Food

  for (const food of state.foods) {
    context.beginPath();
    context.fillStyle = food.color;
    context.shadowColor = food.color;
    context.shadowBlur = 12;
    context.arc(food.x, food.y, food.size, 0, Math.PI * 2);
    context.fill();
  }

  context.shadowBlur = 0;

  // AI worms

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

    for (let i = enemy.worm.length - 1; i >= 0; i--) {
      const segment = enemy.worm[i];

      context.beginPath();
      context.fillStyle = enemy.color;
      context.arc(
        segment.x,
        segment.y,
        i === 0 ? 14 : 11,
        0,
        Math.PI * 2
      );
      context.fill();
    }
  }

  // Player worm

  for (let i = state.worm.length - 1; i >= 0; i--) {
    const segment = state.worm[i];

    context.beginPath();
    context.fillStyle =
      i % 2 === 0 ? "#63E6BE" : "#43B99A";

    context.shadowColor = "#63E6BE";
    context.shadowBlur = i === 0 ? 18 : 5;

    context.arc(
      segment.x,
      segment.y,
      i === 0 ? 15 : 12,
      0,
      Math.PI * 2
    );

    context.fill();
  }

  context.shadowBlur = 0;

  // Player eyes

  const sideAngle = state.angle + Math.PI / 2;

  for (const side of [-1, 1]) {
    const x =
      head.x +
      Math.cos(state.angle) * 7 +
      Math.cos(sideAngle) * side * 7;

    const y =
      head.y +
      Math.sin(state.angle) * 7 +
      Math.sin(sideAngle) * side * 7;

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