"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import "./page.css";

import GameCanvas from "./components/GameCanvas";
import GameHUD from "./components/GameHUD";
import MobileJoystick from "./components/MobileJoystick";
import BoostButton from "./components/BoostButton";
import FullscreenButton from "./components/FullscreenButton";
import GameMenu from "./components/GameMenu";
import PauseMenu from "./components/PauseMenu";
import GameOver from "./components/GameOver";

type GameStatus =
  | "menu"
  | "playing"
  | "paused"
  | "gameover";

export default function SnakeArenaPage() {
  const [status, setStatus] = useState<GameStatus>("menu");

  const [score, setScore] = useState(0);
  const [length, setLength] = useState(18);

  const [boosting, setBoosting] = useState(false);
  const [direction, setDirection] = useState<number | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const startGame = useCallback(() => {
    setScore(0);
    setLength(18);
    setBoosting(false);
    setDirection(null);
    setStatus("playing");
  }, []);

  const restartGame = useCallback(() => {
    startGame();
  }, [startGame]);

  const togglePause = useCallback(() => {
    setStatus((current) => {
      if (current === "playing") return "paused";
      if (current === "paused") return "playing";
      return current;
    });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();

        try {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (value: string) => Promise<void>;
          };

          await orientation.lock?.("landscape");
        } catch {
          // Browser may not support orientation locking.
        }
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }, []);

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener(
      "fullscreenchange",
      updateFullscreen
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        updateFullscreen
      );
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.repeat) return;

      if (e.code === "Escape" && status === "playing") {
        togglePause();
      }

      if (e.code === "Space" && status === "playing") {
        e.preventDefault();
        setBoosting(true);
      }

      if (e.code === "Enter" && status === "menu") {
        startGame();
      }
    }

    function handleKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") {
        setBoosting(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [status, togglePause, startGame]);

  const handleScoreChange = useCallback(
    (newScore: number, newLength: number) => {
      setScore(newScore);
      setLength(newLength);
    },
    []
  );

  const handleGameOver = useCallback(() => {
    setStatus("gameover");
  }, []);

  return (
    <main className="worm-game-page">
      <GameCanvas
        running={status === "playing"}
        direction={direction}
        boosting={boosting}
        onGameOver={handleGameOver}
        onScoreChange={handleScoreChange}
      />

      <FullscreenButton
        onFullscreen={toggleFullscreen}
      />

      {status === "playing" && (
        <>
          <GameHUD
            score={score}
            length={length}
            level={1}
          />

          <button
            className="worm-pause-button"
            onClick={togglePause}
          >
            Ⅱ
          </button>

          <div className="worm-mobile-controls">
            <MobileJoystick
              onMove={setDirection}
            />

            <BoostButton
              boosting={boosting}
              onBoostChange={setBoosting}
            />
          </div>

          <div className="worm-desktop-hint">
            MOVE: MOUSE
            <span>BOOST: SPACE</span>
            <span>PAUSE: ESC</span>
          </div>
        </>
      )}

      {status === "menu" && (
        <GameMenu onStart={startGame} />
      )}

      {status === "paused" && (
        <PauseMenu
          onResume={togglePause}
          onRestart={restartGame}
        />
      )}

      {status === "gameover" && (
        <GameOver
          score={score}
          onRestart={restartGame}
          onExit={() => setStatus("menu")}
        />
      )}
    </main>
  );
}