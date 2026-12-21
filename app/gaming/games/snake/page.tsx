"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import BottomNavigation from "../../../components/BottomNavigation";
import "./snake.css";

type Point = {
  x: number;
  y: number;
};

type Direction = {
  x: number;
  y: number;
};

type GameStatus = "ready" | "playing" | "paused" | "over";

const BOARD_SIZE = 21;
const CELL_SIZE = 20;

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

const INITIAL_DIRECTION: Direction = {
  x: 1,
  y: 0,
};

function createFood(snake: Point[]): Point {
  let food: Point;

  do {
    food = {
      x: Math.floor(Math.random() * BOARD_SIZE),
      y: Math.floor(Math.random() * BOARD_SIZE),
    };
  } while (
    snake.some(
      (part) => part.x === food.x && part.y === food.y
    )
  );

  return food;
}

export default function SnakeArenaPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const gameRef = useRef({
    snake: INITIAL_SNAKE,
    food: createFood(INITIAL_SNAKE),
    direction: INITIAL_DIRECTION,
    nextDirection: INITIAL_DIRECTION,
  });

  const statusRef = useRef<GameStatus>("ready");

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);

  const [food, setFood] = useState<Point>(
    gameRef.current.food
  );

  const [score, setScore] = useState(0);

  const [bestScore, setBestScore] = useState(0);

  const [status, setStatus] = useState<GameStatus>("ready");

  const [soundEnabled, setSoundEnabled] = useState(true);

  const speed = Math.max(
    65,
    150 - Math.floor(score / 50) * 10
  );

  const changeStatus = useCallback((newStatus: GameStatus) => {
    statusRef.current = newStatus;
    setStatus(newStatus);
  }, []);

  // BEST SCORE

  useEffect(() => {
    const saved = localStorage.getItem("thrones_snake_best");

    if (saved) {
      setBestScore(Number(saved));
    }
  }, []);

  // SAVE BEST SCORE

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);

      localStorage.setItem(
        "thrones_snake_best",
        String(score)
      );
    }
  }, [score, bestScore]);

  // DRAW GAME BOARD

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const width = BOARD_SIZE * CELL_SIZE;

    ctx.clearRect(0, 0, width, width);

    // Background

    ctx.fillStyle = "#0B1020";

    ctx.fillRect(0, 0, width, width);

    // Grid

    ctx.strokeStyle = "rgba(139,124,255,0.08)";
    ctx.lineWidth = 1;

    for (let i = 0; i <= BOARD_SIZE; i++) {
      ctx.beginPath();

      ctx.moveTo(i * CELL_SIZE, 0);

      ctx.lineTo(i * CELL_SIZE, width);

      ctx.stroke();

      ctx.beginPath();

      ctx.moveTo(0, i * CELL_SIZE);

      ctx.lineTo(width, i * CELL_SIZE);

      ctx.stroke();
    }

    // Food

    ctx.fillStyle = "#FF647C";

    ctx.shadowColor = "#FF647C";
    ctx.shadowBlur = 12;

    ctx.beginPath();

    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      7,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    // Snake

    snake.forEach((part, index) => {
      const padding = 2;

      ctx.fillStyle =
        index === 0 ? "#63E6BE" : "#36BFA0";

      ctx.shadowColor = "#63E6BE";
      ctx.shadowBlur = index === 0 ? 10 : 3;

      ctx.beginPath();

      ctx.roundRect(
        part.x * CELL_SIZE + padding,
        part.y * CELL_SIZE + padding,
        CELL_SIZE - padding * 2,
        CELL_SIZE - padding * 2,
        5
      );

      ctx.fill();
    });

    ctx.shadowBlur = 0;
  }, [snake, food]);

  // GAME LOOP

  useEffect(() => {
    if (status !== "playing") return;

    const timer = window.setInterval(() => {
      const game = gameRef.current;

      game.direction = game.nextDirection;

      const head = game.snake[0];

      const newHead = {
        x: head.x + game.direction.x,
        y: head.y + game.direction.y,
      };

      // WALL COLLISION

      if (
        newHead.x < 0 ||
        newHead.x >= BOARD_SIZE ||
        newHead.y < 0 ||
        newHead.y >= BOARD_SIZE
      ) {
        changeStatus("over");
        return;
      }

      const eating =
        newHead.x === game.food.x &&
        newHead.y === game.food.y;

      const body = eating
        ? game.snake
        : game.snake.slice(0, -1);

      // SELF COLLISION

      if (
        body.some(
          (part) =>
            part.x === newHead.x &&
            part.y === newHead.y
        )
      ) {
        changeStatus("over");
        return;
      }

      const newSnake = [newHead, ...game.snake];

      if (!eating) {
        newSnake.pop();
      } else {
        const newScore = score + 10;

        setScore(newScore);

        game.food = createFood(newSnake);

        setFood(game.food);
      }

      game.snake = newSnake;

      setSnake([...newSnake]);

    }, speed);

    return () => window.clearInterval(timer);

  }, [status, speed, score, changeStatus]);

  // CHANGE DIRECTION

  const move = useCallback((direction: Direction) => {
    const current = gameRef.current.direction;

    // Prevent reverse direction

    if (
      direction.x === -current.x &&
      direction.y === -current.y
    ) {
      return;
    }

    gameRef.current.nextDirection = direction;

  }, []);

  // KEYBOARD CONTROLS

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      const keys = [
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        " ",
      ];

      if (keys.includes(key)) {
        event.preventDefault();
      }

      if (key === "arrowup" || key === "w") {
        move({ x: 0, y: -1 });
      }

      if (key === "arrowdown" || key === "s") {
        move({ x: 0, y: 1 });
      }

      if (key === "arrowleft" || key === "a") {
        move({ x: -1, y: 0 });
      }

      if (key === "arrowright" || key === "d") {
        move({ x: 1, y: 0 });
      }

      if (key === " " || key === "escape") {
        if (statusRef.current === "playing") {
          changeStatus("paused");
        } else if (
          statusRef.current === "paused"
        ) {
          changeStatus("playing");
        } else if (
          statusRef.current === "ready"
        ) {
          startGame();
        }
      }
    };

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };

  }, [move, changeStatus]);

  // START GAME

  const startGame = () => {
    const newSnake = [...INITIAL_SNAKE];

    const newFood = createFood(newSnake);

    gameRef.current = {
      snake: newSnake,
      food: newFood,
      direction: INITIAL_DIRECTION,
      nextDirection: INITIAL_DIRECTION,
    };

    setSnake(newSnake);

    setFood(newFood);

    setScore(0);

    changeStatus("playing");
  };

  // PAUSE / RESUME

  const togglePause = () => {
    if (status === "playing") {
      changeStatus("paused");
    } else if (status === "paused") {
      changeStatus("playing");
    }
  };

  // TOUCH SWIPE

  const handleTouchStart = (
    event: React.TouchEvent<HTMLDivElement>
  ) => {
    const touch = event.touches[0];

    touchStart.current = {
      x: touch.clientX,
      y: touch.clientY,
    };
  };

  const handleTouchEnd = (
    event: React.TouchEvent<HTMLDivElement>
  ) => {
    if (!touchStart.current) return;

    const touch = event.changedTouches[0];

    const dx = touch.clientX - touchStart.current.x;

    const dy = touch.clientY - touchStart.current.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      move({
        x: dx > 0 ? 1 : -1,
        y: 0,
      });
    } else {
      move({
        x: 0,
        y: dy > 0 ? 1 : -1,
      });
    }

    touchStart.current = null;
  };

  return (
    <main className="snake-page">

      {/* HEADER */}

      <header className="snake-header">

        <a href="/gaming" className="snake-back">
          ← Gaming Arena
        </a>

        <div className="snake-brand">
          <span>THRONES</span>
          <small>BEYOND ENTERTAINMENT</small>
        </div>

        <div className="snake-live-badge">
          <span />
          GAME
        </div>

      </header>

      {/* GAME CONTENT */}

      <section className="snake-container">

        <div className="snake-heading">

          <div>
            <span className="snake-eyebrow">
              THRONES ORIGINAL GAME
            </span>

            <h1>Snake Arena</h1>

            <p>
              Eat. Grow. Survive. Beat your best score.
            </p>
          </div>

          <div className="snake-level">
            <span>LEVEL</span>
            <strong>
              {Math.floor(score / 50) + 1}
            </strong>
          </div>

        </div>

        {/* SCORE CARDS */}

        <div className="snake-stats">

          <div className="snake-stat-card">
            <span>YOUR SCORE</span>
            <strong>{score}</strong>
          </div>

          <div className="snake-stat-card">
            <span>BEST SCORE</span>
            <strong>{bestScore}</strong>
          </div>

          <div className="snake-stat-card">
            <span>GAME SPEED</span>
            <strong>
              {speed <= 80 ? "FAST" : speed <= 120 ? "MEDIUM" : "NORMAL"}
            </strong>
          </div>

        </div>

        {/* GAME BOARD */}

        <div className="snake-game-card">

          <div className="snake-board-top">

            <span>
              <i /> ARENA BOARD
            </span>

            <button
              className="snake-pause-btn"
              onClick={togglePause}
              disabled={
                status === "ready" || status === "over"
              }
            >
              {status === "paused" ? "▶ Resume" : "Ⅱ Pause"}
            </button>

          </div>

          <div
            className="snake-canvas-wrapper"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >

            <canvas
              ref={canvasRef}
              width={BOARD_SIZE * CELL_SIZE}
              height={BOARD_SIZE * CELL_SIZE}
              className="snake-canvas"
            />

            {status !== "playing" && (

              <div className="snake-overlay">

                {status === "ready" && (
                  <>
                    <div className="snake-overlay-icon">🐍</div>

                    <h2>Ready to Play?</h2>

                    <p>
                      Enter the arena and beat your record.
                    </p>

                    <button onClick={startGame}>
                      START GAME
                    </button>
                  </>
                )}

                {status === "paused" && (
                  <>
                    <h2>Game Paused</h2>

                    <p>Take a breath. Continue when ready.</p>

                    <button onClick={togglePause}>
                      RESUME GAME
                    </button>
                  </>
                )}

                {status === "over" && (
                  <>
                    <div className="snake-overlay-icon">🏆</div>

                    <h2>Game Over!</h2>

                    <p>
                      Your Score: <strong>{score}</strong>
                    </p>

                    <p>
                      Best Score: <strong>{bestScore}</strong>
                    </p>

                    <button onClick={startGame}>
                      PLAY AGAIN
                    </button>
                  </>
                )}

              </div>

            )}

          </div>

          <div className="snake-board-footer">
            <span>● SNAKE</span>
            <span>● FOOD</span>
            <span>GRID 21 × 21</span>
          </div>

        </div>

        {/* MOBILE CONTROLS */}

        <div className="snake-controls">

          <h3>Touch Controls</h3>

          <div className="snake-dpad">

            <button
              onClick={() => move({ x: 0, y: -1 })}
              aria-label="Move Up"
            >
              ↑
            </button>

            <div className="snake-middle-controls">

              <button
                onClick={() => move({ x: -1, y: 0 })}
                aria-label="Move Left"
              >
                ←
              </button>

              <button
                onClick={() => move({ x: 1, y: 0 })}
                aria-label="Move Right"
              >
                →
              </button>

            </div>

            <button
              onClick={() => move({ x: 0, y: 1 })}
              aria-label="Move Down"
            >
              ↓
            </button>

          </div>

        </div>

        {/* INSTRUCTIONS */}

        <div className="snake-instructions">

          <h3>How to Play</h3>

          <div className="snake-instruction-grid">

            <div>
              <span>01</span>
              <strong>Eat Food</strong>
              <p>Collect the glowing food to grow.</p>
            </div>

            <div>
              <span>02</span>
              <strong>Avoid Walls</strong>
              <p>Don't hit the arena boundaries.</p>
            </div>

            <div>
              <span>03</span>
              <strong>Avoid Yourself</strong>
              <p>Don't let the snake hit its body.</p>
            </div>

            <div>
              <span>04</span>
              <strong>Beat Your Record</strong>
              <p>Earn 10 points for every food.</p>
            </div>

          </div>

          <p className="snake-keyboard-info">
            Keyboard: Arrow Keys / WASD · Space: Pause / Resume
          </p>

        </div>

      </section>

      <BottomNavigation />

    </main>
  );
}