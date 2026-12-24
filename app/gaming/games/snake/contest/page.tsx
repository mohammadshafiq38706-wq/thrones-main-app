"use client";

import { useCallback, useEffect, useState } from "react";
import "./page.css";

export default function WormsArenaPage() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const enterFullscreen = useCallback(async () => {
    try {
      const element = document.documentElement as HTMLElement & {
        requestFullscreen?: () => Promise<void>;
        webkitRequestFullscreen?: () => Promise<void>;
      };

      if (!document.fullscreenElement) {
        if (element.requestFullscreen) {
          await element.requestFullscreen();
        } else if (element.webkitRequestFullscreen) {
          await element.webkitRequestFullscreen();
        }
      }

      // Request landscape where supported.
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (value: string) => Promise<void>;
      };

      try {
        await orientation.lock?.("landscape");
      } catch {
        // Orientation lock is not supported in every browser.
      }
    } catch (error) {
      console.error("Fullscreen request failed:", error);
    }
  }, []);

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", updateFullscreen);

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        updateFullscreen
      );
    };
  }, []);

  const startGame = async () => {
    await enterFullscreen();
    setIsPlaying(true);
    setIsPaused(false);
  };

  const exitGame = async () => {
    setIsPlaying(false);
    setIsPaused(false);

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore browser fullscreen exit errors.
      }
    }
  };

  return (
    <main className="worms-arena">

      {/* GAME ARENA */}

      <div className="worms-arena-background" />

      {/* TOP HUD */}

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
            aria-label="Enter fullscreen"
          >
            {isFullscreen ? "⛶" : "⛶"}
          </button>

          <button
            className="worms-icon-button"
            onClick={() => setIsPaused(true)}
            aria-label="Pause game"
          >
            Ⅱ
          </button>
        </div>
      </header>

      {/* GAME HUD */}

      <section className="worms-score-panel">
        <div>
          <small>SCORE</small>
          <strong>0</strong>
        </div>

        <div>
          <small>RANK</small>
          <strong>#1</strong>
        </div>

        <div>
          <small>LENGTH</small>
          <strong>10</strong>
        </div>
      </section>

      {/* ARENA CONTENT */}

      <section className="worms-game-area">

        {!isPlaying && (
          <div className="worms-start-screen">
            <div className="worms-logo">🐍</div>

            <h1>WORMS ARENA</h1>

            <p>
              EAT · GROW · SURVIVE · DOMINATE
            </p>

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

        {isPlaying && (
          <div className="worms-engine-placeholder">
            <div className="worms-loading-ring" />
            <h2>ARENA READY</h2>
            <p>Game Engine integration is next.</p>
          </div>
        )}

      </section>

      {/* MOBILE CONTROLS */}

      {isPlaying && (
        <div className="worms-mobile-controls">

          <div className="worms-joystick">
            <div className="worms-joystick-knob" />
          </div>

          <button className="worms-boost-button">
            BOOST
          </button>

        </div>
      )}

      {/* PAUSE MENU */}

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

      {/* BOTTOM BRAND */}

      <footer className="worms-bottom-brand">
        THRONES · CREATE YOUR WORLD
      </footer>

    </main>
  );
}