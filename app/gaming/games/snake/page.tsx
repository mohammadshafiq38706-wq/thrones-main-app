"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import "./page.css";

import GameCanvas from "./components/GameCanvas";

type Point = {
  x: number;
  y: number;
};

export default function WormsArenaPage() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [score, setScore] = useState(0);
  const [length, setLength] = useState(12);

  const [direction, setDirection] = useState<Point>({
    x: 0,
    y: 0,
  });

  const [boost, setBoost] = useState(false);

  const [gameOver, setGameOver] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  const enterFullscreen = useCallback(async () => {
    try {
      const element = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };

      if (!document.fullscreenElement) {
        if (element.requestFullscreen) {
          await element.requestFullscreen();
        } else {
          await element.webkitRequestFullscreen?.();
        }
      }

      try {
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (value: string) => Promise<void>;
        };

        await orientation.lock?.("landscape");
      } catch {
        // Not supported on all devices.
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }, []);

  useEffect(() => {
    const update = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", update);

    return () => {
      document.removeEventListener("fullscreenchange", update);
    };
  }, []);

  const startGame = async () => {
    await enterFullscreen();

    setScore(0);
    setLength(12);
    setDirection({ x: 0, y: 0 });
    setBoost(false);

    setGameOver(false);
    setFinalScore(0);

    setIsPaused(false);
    setIsPlaying(true);
  };

  const exitGame = async () => {
    setIsPlaying(false);
    setIsPaused(false);
    setBoost(false);
    setGameOver(false);

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore.
      }
    }
  };

  const handleJoystick = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const dx =
      event.clientX - (rect.left + rect.width / 2);

    const dy =
      event.clientY - (rect.top + rect.height / 2);

    const maxDistance = rect.width / 2;

    const distance = Math.sqrt(dx * dx + dy * dy);

    const scale =
      distance > maxDistance
        ? maxDistance / distance
        : 1;

    const x = (dx * scale) / maxDistance;
    const y = (dy * scale) / maxDistance;

    setDirection({ x, y });
  };

  const stopJoystick = () => {
    setDirection({ x: 0, y: 0 });
  };

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (!isPlaying || isPaused || gameOver) return;

      const key = event.key.toLowerCase();

      if (
        [
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          " ",
          "w",
          "a",
          "s",
          "d",
        ].includes(key)
      ) {
        event.preventDefault();
      }

      if (key === " " || key === "shift") {
        setBoost(true);
      }

      const x =
        key === "arrowright" || key === "d" ? 1 :
        key === "arrowleft" || key === "a" ? -1 : 0;

      const y =
        key === "arrowdown" || key === "s" ? 1 :
        key === "arrowup" || key === "w" ? -1 : 0;

      if (x || y) {
        const magnitude = Math.sqrt(x * x + y * y);

        setDirection({
          x: x / magnitude,
          y: y / magnitude,
        });
      }
    };

    const keyUp = (event: KeyboardEvent) => {
      if (
        event.key === " " ||
        event.key === "Shift"
      ) {
        setBoost(false);
      }

      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "w",
          "a",
          "s",
          "d",
        ].includes(event.key)
      ) {
        setDirection({ x: 0, y: 0 });
      }
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);

    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, [isPlaying, isPaused, gameOver]);

  return (
    <main className="worms-arena">

      <div className="worms-arena-background" />

      <header className="worms-top-hud">
        <div className="worms-brand">
          <span className="worms-brand-icon">🐍</span>

          <div>
            <strong>THRONES</strong>
            <small>WORMS ARENA</small>
          </div>
        </div>

        <div className="worms-top-actions">
          <button
            className="worms-icon-button"
            onClick={enterFullscreen}
            aria-label="Fullscreen"
          >
            ⛶
          </button>

          {isPlaying && !gameOver && (
            <button
              className="worms-icon-button"
              onClick={() => setIsPaused(true)}
              aria-label="Pause"
            >
              Ⅱ
            </button>
          )}
        </div>
      </header>

      <section className="worms-score-panel">
        <div>
          <small>SCORE</small>
          <strong>{score}</strong>
        </div>

        <div>
          <small>RANK</small>
          <strong>#1</strong>
        </div>

        <div>
          <small>LENGTH</small>
          <strong>{length}</strong>
        </div>
      </section>

      <section className="worms-game-area">

        {isPlaying && (
          <GameCanvas
            paused={isPaused}
            boost={boost}
            direction={direction}
            onScore={(newScore, newLength) => {
              setScore(newScore);
              setLength(newLength);
            }}
            onGameOver={(final) => {
              setFinalScore(final);
              setGameOver(true);
              setBoost(false);
            }}
          />
        )}

        {!isPlaying && (
          <div className="worms-start-screen">
            <div className="worms-logo">🐍</div>

            <h1>WORMS ARENA</h1>

            <p>EAT · GROW · SURVIVE · DOMINATE</p>

            <button
              className="worms-play-button"
              onClick={startGame}
            >
              PLAY NOW
            </button>

            <span className="worms-start-note">
              ENTER YOUR WORLD
            </span>
          </div>
        )}

      </section>

      {isPlaying && !isPaused && !gameOver && (
        <div className="worms-mobile-controls">

          <div
            className="worms-joystick"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              handleJoystick(event);
            }}
            onPointerMove={(event) => {
              if (event.buttons) handleJoystick(event);
            }}
            onPointerUp={stopJoystick}
            onPointerCancel={stopJoystick}
          >
            <div
              className="worms-joystick-knob"
              style={{
                transform: `translate(${direction.x * 27}px, ${direction.y * 27}px)`,
              }}
            />
          </div>

          <button
            className="worms-boost-button"
            onPointerDown={(event) => {
              event.preventDefault();
              setBoost(true);
            }}
            onPointerUp={() => setBoost(false)}
            onPointerLeave={() => setBoost(false)}
            onPointerCancel={() => setBoost(false)}
          >
            BOOST
          </button>

        </div>
      )}

      {isPaused && (
        <div className="worms-overlay">
          <div className="worms-modal">
            <h2>GAME PAUSED</h2>

            <button
              className="worms-play-button"
              onClick={() => setIsPaused(false)}
            >
              RESUME
            </button>

            <button
              className="worms-secondary-button"
              onClick={exitGame}
            >
              EXIT GAME
            </button>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="worms-overlay">
          <div className="worms-modal">
            <h2>GAME OVER</h2>

            <p>YOUR SCORE</p>

            <h1 style={{ color: "#63E6BE" }}>
              {finalScore}
            </h1>

            <button
              className="worms-play-button"
              onClick={startGame}
            >
              PLAY AGAIN
            </button>

            <button
              className="worms-secondary-button"
              onClick={exitGame}
            >
              EXIT ARENA
            </button>
          </div>
        </div>
      )}

      <footer className="worms-bottom-brand">
        THRONES · CREATE YOUR WORLD
      </footer>

    </main>
  );
}