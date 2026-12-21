"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import BottomNavigation from "../../../components/BottomNavigation";
import "./snake.css";

// ===============================
// GAME TYPES
// ===============================

type Vector = {
  x: number;
  y: number;
};

type Food = {
  x: number;
  y: number;
  radius: number;
  color: string;
  value: number;
};

type Worm = {
  id: number;
  name: string;
  x: number;
  y: number;
  angle: number;
  radius: number;
  length: number;
  color: string;
  speed: number;
  score: number;
  isBot: boolean;
  alive: boolean;
  segments: Vector[];
};

type GameState = {
  player: Worm;
  bots: Worm[];
  foods: Food[];
  camera: Vector;
  worldSize: number;
  running: boolean;
  gameOver: boolean;
};

// ===============================
// GAME SETTINGS
// ===============================

const WORLD_SIZE = 5000;

const FOOD_COUNT = 650;

const BOT_COUNT = 12;

const FOOD_COLORS = [
  "#FF647C",
  "#63E6BE",
  "#8B7CFF",
  "#FFD166",
  "#4CC9F0",
  "#FF9F43",
  "#F4F7FF",
];

const WORM_COLORS = [
  "#8B7CFF",
  "#63E6BE",
  "#FF647C",
  "#FFD166",
  "#4CC9F0",
  "#FF9F43",
  "#E879F9",
];

// ===============================
// HELPER FUNCTIONS
// ===============================

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const distance = (a: Vector, b: Vector) =>
  Math.hypot(a.x - b.x, a.y - b.y);

// ===============================
// FOOD GENERATOR
// ===============================

function createFood(count: number): Food[] {
  return Array.from({ length: count }, () => ({
    x: random(100, WORLD_SIZE - 100),
    y: random(100, WORLD_SIZE - 100),
    radius: random(4, 9),
    color:
      FOOD_COLORS[
        Math.floor(Math.random() * FOOD_COLORS.length)
      ],
    value: 1,
  }));
}

// ===============================
// WORM GENERATOR
// ===============================

function createWorm(
  id: number,
  name: string,
  color: string,
  isBot: boolean
): Worm {
  const x = random(700, WORLD_SIZE - 700);

  const y = random(700, WORLD_SIZE - 700);

  const angle = random(0, Math.PI * 2);

  const segments: Vector[] = [];

  for (let i = 0; i < 18; i++) {
    segments.push({
      x: x - Math.cos(angle) * i * 13,
      y: y - Math.sin(angle) * i * 13,
    });
  }

  return {
    id,
    name,
    x,
    y,
    angle,
    radius: 12,
    length: 18,
    color,
    speed: isBot ? random(1.5, 2.1) : 2.4,
    score: 0,
    isBot,
    alive: true,
    segments,
  };
}

// ===============================
// INITIAL GAME
// ===============================

function createInitialGame(): GameState {
  const player = createWorm(
    0,
    "YOU",
    "#63E6BE",
    false
  );

  const bots = Array.from(
    { length: BOT_COUNT },
    (_, i) =>
      createWorm(
        i + 1,
        `BOT ${i + 1}`,
        WORM_COLORS[i % WORM_COLORS.length],
        true
      )
  );

  return {
    player,
    bots,
    foods: createFood(FOOD_COUNT),

    camera: {
      x: player.x,
      y: player.y,
    },

    worldSize: WORLD_SIZE,
    running: false,
    gameOver: false,
  };
}

// ===============================
// MAIN GAME COMPONENT
// ===============================

export default function WormsArenaPage() {

  // CANVAS

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // GAME DATA

  const gameRef = useRef<GameState>(
    createInitialGame()
  );

  // POINTER CONTROL

  const pointerRef = useRef<Vector>({
    x: 0,
    y: 0,
  });

  // BOOST CONTROL

  const boostingRef = useRef(false);

  // ANIMATION

  const animationRef = useRef<number | null>(null);

  // ===============================
  // REACT STATES
  // ===============================

  const [score, setScore] = useState(0);

  const [bestScore, setBestScore] = useState(0);

  const [gameStatus, setGameStatus] = useState<
    "ready" | "playing" | "over"
  >("ready");

  const [boosting, setBoosting] = useState(false);

  const [playersAlive, setPlayersAlive] = useState(
    BOT_COUNT + 1
  );

  const [soundEnabled, setSoundEnabled] = useState(true);

  // ===============================
  // LOAD BEST SCORE
  // ===============================

  useEffect(() => {
    const saved = localStorage.getItem(
      "thrones_worms_best"
    );

    if (saved) {
      setBestScore(Number(saved));
    }
  }, []);

  // ===============================
  // SAVE BEST SCORE
  // ===============================

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);

      localStorage.setItem(
        "thrones_worms_best",
        String(score)
      );
    }
  }, [score, bestScore]);

    // FULL SCREEN

  const enterFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      console.log("Fullscreen unavailable");
    }
  };

  // GLOSSY FOOD RENDERING

  const drawFood = (
    ctx: CanvasRenderingContext2D,
    food: Food,
    camera: Vector,
    width: number,
    height: number
  ) => {
    const x = food.x - camera.x + width / 2;
    const y = food.y - camera.y + height / 2;

    if (
      x < -30 ||
      y < -30 ||
      x > width + 30 ||
      y > height + 30
    ) return;

    const pulse = 1 + Math.sin(Date.now() / 250 + food.x) * 0.08;
    const radius = food.radius * pulse;

    const gradient = ctx.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.4,
      1,
      x,
      y,
      radius * 1.5
    );

    gradient.addColorStop(0, "#FFFFFF");
    gradient.addColorStop(0.18, food.color);
    gradient.addColorStop(1, food.color);

    ctx.save();

    ctx.shadowColor = food.color;
    ctx.shadowBlur = 13;

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.arc(
      x - radius * 0.3,
      y - radius * 0.3,
      radius * 0.22,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  };

  // WORM BODY RENDERING

  const drawWorm = (
    ctx: CanvasRenderingContext2D,
    worm: Worm,
    camera: Vector,
    width: number,
    height: number
  ) => {
    if (!worm.alive) return;

    const points = worm.segments;

    // BODY SHADOW

    ctx.save();

    for (let i = points.length - 1; i >= 0; i--) {
      const point = points[i];

      const x = point.x - camera.x + width / 2;
      const y = point.y - camera.y + height / 2;

      const size = worm.radius * (
        0.72 + (i / points.length) * 0.28
      );

      if (
        x < -50 ||
        y < -50 ||
        x > width + 50 ||
        y > height + 50
      ) continue;

      ctx.shadowColor = worm.color;
      ctx.shadowBlur = 9;

      const gradient = ctx.createRadialGradient(
        x - size * 0.3,
        y - size * 0.4,
        1,
        x,
        y,
        size * 1.3
      );

      gradient.addColorStop(0, "#FFFFFF");
      gradient.addColorStop(0.2, worm.color);
      gradient.addColorStop(1, worm.color);

      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;

    // WORM HEAD

    const head = points[0];

    const hx = head.x - camera.x + width / 2;
    const hy = head.y - camera.y + height / 2;

    ctx.translate(hx, hy);
    ctx.rotate(worm.angle);

    const headGradient = ctx.createRadialGradient(
      -4,
      -6,
      2,
      0,
      0,
      worm.radius * 1.6
    );

    headGradient.addColorStop(0, "#FFFFFF");
    headGradient.addColorStop(0.2, worm.color);
    headGradient.addColorStop(1, worm.color);

    ctx.fillStyle = headGradient;

    ctx.beginPath();
    ctx.arc(
      0,
      0,
      worm.radius * 1.25,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // EYES

    const eyeX = worm.radius * 0.55;
    const eyeY = worm.radius * 0.55;

    ctx.fillStyle = "#FFFFFF";

    ctx.beginPath();
    ctx.arc(eyeX, -eyeY, 5, 0, Math.PI * 2);
    ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#172033";

    ctx.beginPath();
    ctx.arc(eyeX + 2, -eyeY, 2.5, 0, Math.PI * 2);
    ctx.arc(eyeX + 2, eyeY, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // NAME TAG

    if (worm.isBot) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.font = "bold 10px Arial";
      ctx.textAlign = "center";

      ctx.fillText(
        worm.name,
        hx,
        hy - worm.radius * 2.2
      );
    }
  };

  // ARENA BACKGROUND

  const drawArena = (
    ctx: CanvasRenderingContext2D,
    camera: Vector,
    width: number,
    height: number
  ) => {
    ctx.fillStyle = "#111A25";
    ctx.fillRect(0, 0, width, height);

    const gridSize = 70;

    const startX =
      -((camera.x - width / 2) % gridSize);

    const startY =
      -((camera.y - height / 2) % gridSize);

    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;

    for (
      let x = startX;
      x < width;
      x += gridSize
    ) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (
      let y = startY;
      y < height;
      y += gridSize
    ) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  // BOT AI

  const updateBot = (bot: Worm, foods: Food[]) => {
    if (!bot.alive) return;

    const target = foods.reduce<Food | null>(
      (closest, food) => {
        if (!closest) return food;

        return distance(
          { x: bot.x, y: bot.y },
          { x: food.x, y: food.y }
        ) <
        distance(
          { x: bot.x, y: bot.y },
          { x: closest.x, y: closest.y }
        )
          ? food
          : closest;
      },
      null
    );

    if (target) {
      const desiredAngle = Math.atan2(
        target.y - bot.y,
        target.x - bot.x
      );

      let difference = desiredAngle - bot.angle;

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

    bot.x += Math.cos(bot.angle) * bot.speed;
    bot.y += Math.sin(bot.angle) * bot.speed;

    if (
      bot.x < 100 ||
      bot.x > WORLD_SIZE - 100 ||
      bot.y < 100 ||
      bot.y > WORLD_SIZE - 100
    ) {
      bot.angle += Math.PI * 0.8;
    }

    bot.segments.unshift({
      x: bot.x,
      y: bot.y,
    });

    while (bot.segments.length > bot.length) {
      bot.segments.pop();
    }
  };

  // PLAYER MOVEMENT

  const updatePlayer = (player: Worm) => {
    const pointer = pointerRef.current;

    if (Math.hypot(pointer.x, pointer.y) > 8) {
      const desiredAngle = Math.atan2(
        pointer.y,
        pointer.x
      );

      let difference = desiredAngle - player.angle;

      while (difference > Math.PI) {
        difference -= Math.PI * 2;
      }

      while (difference < -Math.PI) {
        difference += Math.PI * 2;
      }

      player.angle += Math.max(
        -0.09,
        Math.min(0.09, difference)
      );
    }

    const speed = boostingRef.current
      ? player.speed * 1.65
      : player.speed;

    player.x += Math.cos(player.angle) * speed;
    player.y += Math.sin(player.angle) * speed;

    player.segments.unshift({
      x: player.x,
      y: player.y,
    });

    while (player.segments.length > player.length) {
      player.segments.pop();
    }
  };

  // GAME ANIMATION LOOP

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    let frame = 0;

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      if (
        canvas.width !== Math.round(width * dpr) ||
        canvas.height !== Math.round(height * dpr)
      ) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const game = gameRef.current;

      const player = game.player;

      if (
        game.running &&
        !game.gameOver
      ) {
        updatePlayer(player);

        game.bots.forEach((bot) => {
          updateBot(bot, game.foods);
        });

        // FOOD COLLECTION

        for (let i = game.foods.length - 1; i >= 0; i--) {
          const food = game.foods[i];

          if (
            distance(player, food) <
            player.radius + food.radius + 5
          ) {
            player.score += 1;

            player.length += 1;

            game.foods.splice(i, 1);

            if (game.foods.length < FOOD_COUNT) {
              game.foods.push(...createFood(1));
            }
          }
        }

        // BOOST COST

        if (
          boostingRef.current &&
          player.length > 18 &&
          frame % 8 === 0
        ) {
          player.length -= 1;

          game.foods.push({
            x: player.x,
            y: player.y,
            radius: 5,
            color: player.color,
            value: 1,
          });
        }

        // PLAYER COLLISION

        const hitWall =
          player.x < 50 ||
          player.y < 50 ||
          player.x > WORLD_SIZE - 50 ||
          player.y > WORLD_SIZE - 50;

        let hitWorm = false;

        game.bots.forEach((bot) => {
          if (!bot.alive) return;

          for (
            let i = 4;
            i < bot.segments.length;
            i += 3
          ) {
            if (
              distance(
                player,
                bot.segments[i]
              ) < player.radius + bot.radius
            ) {
              hitWorm = true;
              break;
            }
          }

          if (
            distance(player, bot) <
            player.radius + bot.radius
          ) {
            hitWorm = true;
          }
        });

        if (hitWall || hitWorm) {
          game.running = false;
          game.gameOver = true;

          setGameStatus("over");
        }

        // CAMERA FOLLOW

        game.camera.x +=
          (player.x - game.camera.x) * 0.12;

        game.camera.y +=
          (player.y - game.camera.y) * 0.12;

        if (frame % 5 === 0) {
          setScore(player.score);

          setPlayersAlive(
            game.bots.filter((bot) => bot.alive).length + 1
          );
        }
      }

      // DRAW ARENA

      drawArena(
        ctx,
        game.camera,
        width,
        height
      );

      // DRAW FOOD

      game.foods.forEach((food) => {
        drawFood(
          ctx,
          food,
          game.camera,
          width,
          height
        );
      });

      // DRAW BOTS

      game.bots.forEach((bot) => {
        drawWorm(
          ctx,
          bot,
          game.camera,
          width,
          height
        );
      });

      // DRAW PLAYER

      drawWorm(
        ctx,
        player,
        game.camera,
        width,
        height
      );

      frame++;

      animationRef.current =
        requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };

  }, []);
// ================= PART 3 START =================

  // START GAME
  const startGame = async () => {
    gameRef.current = createInitialGame();

    setScore(0);
    setPlayersAlive(BOT_COUNT + 1);
    setBoosting(false);

    boostingRef.current = false;

    pointerRef.current = {
      x: 1,
      y: 0
    };

    setGameStatus("playing");

    await enterFullscreen();
  };

  // RESTART GAME
  const restartGame = () => {
    gameRef.current = createInitialGame();

    setScore(0);
    setPlayersAlive(BOT_COUNT + 1);
    setBoosting(false);

    boostingRef.current = false;

    pointerRef.current = {
      x: 1,
      y: 0
    };

    setGameStatus("playing");
  };

  // POINTER CONTROL
  const handlePointerMove = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    pointerRef.current = {
      x: event.clientX - rect.left - centerX,
      y: event.clientY - rect.top - centerY
    };
  };

  // BOOST CONTROL
  const startBoost = () => {
    if (gameStatus !== "playing") return;

    boostingRef.current = true;
    setBoosting(true);
  };

  const stopBoost = () => {
    boostingRef.current = false;
    setBoosting(false);
  };

  // EXIT GAME
  const exitGame = async () => {
    boostingRef.current = false;
    setBoosting(false);

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        console.log("Could not exit fullscreen");
      }
    }

    setGameStatus("ready");
  };

  // KEYBOARD CONTROLS
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        startBoost();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        stopBoost();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameStatus]);

  // SAVE BEST SCORE
  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);

      localStorage.setItem(
        "thrones_worms_best",
        String(score)
      );
    }
  }, [score, bestScore]);

  // GAME UI
  return (
    <main className="worms-game">

      {/* GAME CANVAS */}
      <canvas
        ref={canvasRef}
        className="worms-canvas"
        onPointerMove={handlePointerMove}
        onContextMenu={(event) => event.preventDefault()}
      />

      {/* TOP HUD */}
      <div className="worms-hud">

        <div className="worms-hud-left">
          <div className="worms-brand">
            <span className="worms-brand-icon">♛</span>
            <span>THRONES</span>
          </div>

          <div className="worms-game-name">
            WORMS ARENA
          </div>
        </div>

        <div className="worms-hud-center">
          <div className="worms-stat">
            <span>SCORE</span>
            <strong>{score}</strong>
          </div>

          <div className="worms-stat">
            <span>BEST</span>
            <strong>{bestScore}</strong>
          </div>

          <div className="worms-stat">
            <span>ALIVE</span>
            <strong>{playersAlive}</strong>
          </div>
        </div>

        <div className="worms-hud-right">
          <button
            className="worms-icon-button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            aria-label="Toggle sound"
          >
            {soundEnabled ? "🔊" : "🔇"}
          </button>

          <button
            className="worms-icon-button"
            onClick={enterFullscreen}
            aria-label="Fullscreen"
          >
            ⛶
          </button>

          <button
            className="worms-icon-button worms-exit-button"
            onClick={exitGame}
            aria-label="Exit game"
          >
            ✕
          </button>
        </div>

      </div>

      {/* BOOST BUTTON */}
      {gameStatus === "playing" && (
        <button
          className={`worms-boost-button ${
            boosting ? "boost-active" : ""
          }`}
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            startBoost();
          }}
          onPointerUp={stopBoost}
          onPointerCancel={stopBoost}
          onPointerLeave={stopBoost}
        >
          <span className="boost-icon">⚡</span>
          <span>BOOST</span>
        </button>
      )}

      {/* START SCREEN */}
      {gameStatus === "ready" && (
        <div className="worms-overlay">

          <div className="worms-menu-card">

            <div className="worms-menu-logo">
              ♛ THRONES
            </div>

            <div className="worms-menu-subtitle">
              WORMS ARENA
            </div>

            <h1>
              EAT. GROW. <span>DOMINATE.</span>
            </h1>

            <p>
              Eat glowing food, grow your worm and
              survive against rival worms.
            </p>

            <div className="worms-menu-stats">
              <div>
                <strong>{BOT_COUNT + 1}</strong>
                <span>WORMS</span>
              </div>

              <div>
                <strong>{FOOD_COUNT}</strong>
                <span>FOOD</span>
              </div>

              <div>
                <strong>{bestScore}</strong>
                <span>BEST SCORE</span>
              </div>
            </div>

            <button
              className="worms-start-button"
              onClick={startGame}
            >
              PLAY NOW <span>➜</span>
            </button>

            <div className="worms-instructions">
              <span>🖱️ Move pointer to steer</span>
              <span>⚡ Hold BOOST to speed up</span>
            </div>

          </div>

        </div>
      )}

      {/* GAME OVER SCREEN */}
      {gameStatus === "over" && (
        <div className="worms-overlay">

          <div className="worms-menu-card worms-over-card">

            <div className="worms-over-icon">
              ☠
            </div>

            <div className="worms-menu-subtitle">
              GAME OVER
            </div>

            <h1>
              YOUR WORM <span>FELL!</span>
            </h1>

            <div className="worms-final-score">
              <span>YOUR SCORE</span>
              <strong>{score}</strong>
            </div>

            <div className="worms-menu-stats">
              <div>
                <strong>{bestScore}</strong>
                <span>BEST SCORE</span>
              </div>

              <div>
                <strong>{playersAlive}</strong>
                <span>WORMS ALIVE</span>
              </div>
            </div>

            <button
              className="worms-start-button"
              onClick={restartGame}
            >
              PLAY AGAIN <span>➜</span>
            </button>

            <button
              className="worms-back-button"
              onClick={exitGame}
            >
              BACK TO ARENA
            </button>

          </div>

        </div>
      )}

      {/* MOBILE CONTROL HINT */}
      {gameStatus === "playing" && (
        <div className="worms-mobile-hint">
          DRAG TO STEER
        </div>
      )}

      {/* BOTTOM NAVIGATION OUTSIDE GAMEPLAY */}
      {gameStatus !== "playing" && (
        <div className="worms-navigation">
          <BottomNavigation />
        </div>
      )}

    </main>
  );
}

