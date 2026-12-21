"use client";

// ============================================
// THRONES WORMS ARENA
// ULTIMATE GAMEPLAY INTERFACE
// PART 1 / 3
// ============================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  createGame,
  updateGame,
  renderGame,
  setPlayerDirection,
  setTouchDirection,
  setWormBoost,
  pauseGame,
  resumeGame,
  restartGame,
  getLocalLeaderboard,
  WormSoundManager,
  type GameState,
  type GameSettings,
} from "./engine/GameEngine";

import "./snake.css";

// ============================================
// TYPES
// ============================================

type GameStatus =
  | "menu"
  | "playing"
  | "paused"
  | "gameover";

type SkinOption = {
  id: string;
  name: string;
  color: string;
  eyeColor: string;
  trailColor: string;
};

// ============================================
// SKIN OPTIONS
// ============================================

const SKINS: SkinOption[] = [
  {
    id: "royal",
    name: "Royal Purple",
    color: "#8B7CFF",
    eyeColor: "#FFFFFF",
    trailColor: "#63E6BE",
  },
  {
    id: "emerald",
    name: "Emerald",
    color: "#63E6BE",
    eyeColor: "#FFFFFF",
    trailColor: "#8B7CFF",
  },
  {
    id: "sunset",
    name: "Sunset",
    color: "#FF6B9D",
    eyeColor: "#FFFFFF",
    trailColor: "#FFD166",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    color: "#4CC9F0",
    eyeColor: "#FFFFFF",
    trailColor: "#8B7CFF",
  },
  {
    id: "gold",
    name: "Golden",
    color: "#FFD166",
    eyeColor: "#FFFFFF",
    trailColor: "#FF914D",
  },
];

// ============================================
// MAIN COMPONENT
// ============================================

export default function WormsArenaPage() {
  // Canvas.
  const canvasRef =
    useRef<HTMLCanvasElement | null>(null);

  // Game references.
  const gameRef = useRef<GameState | null>(null);

  const animationRef =
    useRef<number | null>(null);

  const lastFrameRef = useRef(0);

  const soundRef =
    useRef<WormSoundManager | null>(null);

  const containerRef =
    useRef<HTMLDivElement | null>(null);

  // Input references.
  const joystickRef = useRef({
    active: false,
    pointerId: -1,
    x: 0,
    y: 0,
    centerX: 0,
    centerY: 0,
  });

  const [status, setStatus] =
    useState<GameStatus>("menu");

  const [score, setScore] = useState(0);

  const [highScore, setHighScore] =
    useState(0);

  const [elapsedTime, setElapsedTime] =
    useState(0);

  const [soundEnabled, setSoundEnabled] =
    useState(true);

  const [isFullscreen, setIsFullscreen] =
    useState(false);

  const [selectedSkin, setSelectedSkin] =
    useState<SkinOption>(SKINS[0]);

  const [leaderboard, setLeaderboard] =
    useState<
      ReturnType<typeof getLocalLeaderboard>
    >([]);

  const [activePowers, setActivePowers] =
    useState({
      speed: 0,
      shield: 0,
      magnet: 0,
      double: 0,
    });

  const [viewport, setViewport] = useState({
    width: 0,
    height: 0,
  });

  // ==========================================
  // GAME SETTINGS
  // ==========================================

  const gameSettings: Partial<GameSettings> = {
    foodCount: 650,
    botCount: 10,
    worldSize: 5000,
    difficulty: "normal",
    soundEnabled,
  };

  // ==========================================
  // CANVAS RESIZE
  // ==========================================

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const context = canvas.getContext("2d");

    if (context) {
      context.setTransform(
        dpr,
        0,
        0,
        dpr,
        0,
        0
      );
    }

    setViewport({
width,
height,
});
}, []);

    // ==========================================
  // FULLSCREEN
  // ==========================================

  const enterFullscreen = useCallback(async () => {
    const element = containerRef.current;

    if (!element) return;

    try {
      if (!document.fullscreenElement) {
        await element.requestFullscreen();
      }

      setIsFullscreen(
        Boolean(document.fullscreenElement)
      );

      const orientation = screen.orientation as unknown as {
        lock?: (orientation: string) => Promise<void>;
      };

      if (typeof orientation.lock === "function") {
        try {
          await orientation.lock("landscape");
        } catch {
          // Orientation locking is not supported everywhere.
        }
      }
    } catch (error) {
      console.warn("Fullscreen unavailable:", error);
    }
  }, []);

  // ==========================================
  // EXIT FULLSCREEN
  // ==========================================

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }

      setIsFullscreen(false);

      const orientation = screen.orientation as unknown as {
        unlock?: () => void;
      };

      if (typeof orientation.unlock === "function") {
        try {
          orientation.unlock();
        } catch {
          // Orientation unlock is not supported everywhere.
        }
      }
    } catch (error) {
      console.warn("Exit fullscreen unavailable:", error);
    }
  }, []);

  // ==========================================
  // APPLY SELECTED SKIN
  // ==========================================

  const applySkin = useCallback(
    (skin: SkinOption) => {
      setSelectedSkin(skin);

      const game = gameRef.current;

      if (!game) return;

      game.player.color = skin.color;
      game.player.eyeColor = skin.eyeColor;
      game.player.trailColor = skin.trailColor;
      game.player.skin = skin.id;
    },
    []
  );

  

// ==========================================
// EXIT FULLSCREEN
// ==========================================

const exitFullscreen = useCallback(async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }

    setIsFullscreen(false);

    // Unlock orientation where supported.
    const orientation = screen.orientation as unknown as {
      unlock?: () => void;
    };

    if (typeof orientation.unlock === "function") {
      try {
        orientation.unlock();
      } catch {
        // Orientation unlock is not supported everywhere.
      }
    }
  } catch (error) {
    console.warn(
      "Exit fullscreen unavailable:",
      error
    );
  }
}, []);

// ==========================================
// APPLY SELECTED SKIN
// ==========================================

const applySkin = useCallback(
  (skin: SkinOption) => {
    setSelectedSkin(skin);

    const game = gameRef.current;

    if (!game) return;

    game.player.color = skin.color;
    game.player.eyeColor = skin.eyeColor;
    game.player.trailColor = skin.trailColor;
    game.player.skin = skin.id;
  },
  []
);    

  // ==========================================
  // START GAME
  // ==========================================

  const startGame = useCallback(async () => {
    const game = createGame(
      gameSettings,
      "classic"
    );

    game.player.color = selectedSkin.color;
    game.player.eyeColor = selectedSkin.eyeColor;
    game.player.trailColor = selectedSkin.trailColor;
    game.player.skin = selectedSkin.id;

    game.running = true;
    game.paused = false;
    game.gameOver = false;

    gameRef.current = game;

    setScore(0);
    setElapsedTime(0);
    setLeaderboard([]);

    setActivePowers({
      speed: 0,
      shield: 0,
      magnet: 0,
      double: 0,
    });

    lastFrameRef.current = 0;

    setStatus("playing");

    await enterFullscreen();
  }, [
    selectedSkin,
    soundEnabled,
    enterFullscreen,
  ]);

  // ==========================================
  // SOUND INITIALIZATION
  // ==========================================

  useEffect(() => {
    soundRef.current =
      new WormSoundManager();

    soundRef.current.toggle(soundEnabled);

    return () => {
      soundRef.current?.destroy();
      soundRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundRef.current?.toggle(soundEnabled);
  }, [soundEnabled]);

  // ==========================================
  // WINDOW EVENTS
  // ==========================================

  useEffect(() => {
    resizeCanvas();

    window.addEventListener(
      "resize",
      resizeCanvas
    );

    const handleFullscreenChange = () => {
      setIsFullscreen(
        Boolean(document.fullscreenElement)
      );
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      window.removeEventListener(
        "resize",
        resizeCanvas
      );

      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, [resizeCanvas]);

  // ==========================================
  // END OF PART 1
  // ==========================================
  // ==========================================
  // GAME LOOP
  // ==========================================

  useEffect(() => {
    if (status !== "playing") return;

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    let active = true;

    const animate = (timestamp: number) => {
      if (!active) return;

      const game = gameRef.current;

      if (!game) return;

      const deltaFrames =
        lastFrameRef.current === 0
          ? 1
          : Math.min(
              (timestamp - lastFrameRef.current) / 16.667,
              3
            );

      lastFrameRef.current = timestamp;

      updateGame(game, deltaFrames, "normal");

      renderGame(
        context,
        game,
        window.innerWidth,
        window.innerHeight
      );

      setScore(Math.floor(game.player.score));

      setElapsedTime(
        Math.floor(game.elapsedTime)
      );

      setLeaderboard(
        getLocalLeaderboard(game)
      );

      setActivePowers({
        speed: game.player.speedTime,
        shield: game.player.shieldTime,
        magnet: game.player.magnetTime,
        double: game.player.doubleTime,
      });

      if (game.gameOver) {
        setHighScore((previous) =>
          Math.max(
            previous,
            Math.floor(game.player.score)
          )
        );

        setStatus("gameover");
        soundRef.current?.gameOver();

        active = false;
        return;
      }

      animationRef.current =
        requestAnimationFrame(animate);
    };

    animationRef.current =
      requestAnimationFrame(animate);

    return () => {
      active = false;

      if (animationRef.current !== null) {
        cancelAnimationFrame(
          animationRef.current
        );

        animationRef.current = null;
      }
    };
  }, [status]);

  // ==========================================
  // PAUSE / RESUME
  // ==========================================

  const handlePause = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    pauseGame(game);
    setStatus("paused");
  }, []);

  const handleResume = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    resumeGame(game);
    lastFrameRef.current = 0;

    setStatus("playing");
  }, []);

  // ==========================================
  // RESTART
  // ==========================================

  const handleRestart = useCallback(() => {
    const game = restartGame(
      gameSettings,
      "classic"
    );

    game.player.color = selectedSkin.color;
    game.player.eyeColor = selectedSkin.eyeColor;
    game.player.trailColor = selectedSkin.trailColor;
    game.player.skin = selectedSkin.id;

    game.running = true;

    gameRef.current = game;

    lastFrameRef.current = 0;

    setScore(0);
    setElapsedTime(0);
    setStatus("playing");

    setLeaderboard([]);
  }, [selectedSkin, soundEnabled]);

  // ==========================================
  // BOOST CONTROL
  // ==========================================

  const handleBoostStart = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(game.player, true);
  }, []);

  const handleBoostEnd = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(game.player, false);
  }, []);

  // ==========================================
  // JOYSTICK CONTROL
  // ==========================================

  const handleJoystickStart = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const rect =
      event.currentTarget.getBoundingClientRect();

    const joystick = joystickRef.current;

    joystick.active = true;
    joystick.pointerId = event.pointerId;
    joystick.centerX =
      rect.left + rect.width / 2;

    joystick.centerY =
      rect.top + rect.height / 2;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    event.preventDefault();
  };

  const handleJoystickMove = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const joystick = joystickRef.current;

    if (
      !joystick.active ||
      joystick.pointerId !== event.pointerId
    ) {
      return;
    }

    const dx =
      event.clientX - joystick.centerX;

    const dy =
      event.clientY - joystick.centerY;

    const maxDistance = 48;

    const length = Math.sqrt(
      dx * dx + dy * dy
    );

    const scale =
      length > maxDistance
        ? maxDistance / length
        : 1;

    joystick.x = dx * scale;
    joystick.y = dy * scale;

    const game = gameRef.current;

    if (game) {
      setTouchDirection(
        game,
        joystick.x,
        joystick.y
      );
    }

    event.preventDefault();
  };

  const handleJoystickEnd = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const joystick = joystickRef.current;

    if (joystick.pointerId !== event.pointerId) {
      return;
    }

    joystick.active = false;
    joystick.pointerId = -1;
    joystick.x = 0;
    joystick.y = 0;
  };

  // ==========================================
  // MOUSE / POINTER CONTROL
  // ==========================================

  const handleCanvasPointer = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (event.pointerType === "touch") return;

    const game = gameRef.current;

    if (!game) return;

    const rect =
      event.currentTarget.getBoundingClientRect();

    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;

    const worldX =
      game.camera.x +
      screenX -
      window.innerWidth / 2;

    const worldY =
      game.camera.y +
      screenY -
      window.innerHeight / 2;

    setPlayerDirection(
      game,
      worldX,
      worldY
    );
  };

  // ==========================================
  // KEYBOARD CONTROL
  // ==========================================

  useEffect(() => {
    if (status !== "playing") return;

    const onKeyDown = (event: KeyboardEvent) => {
      const game = gameRef.current;

      if (!game) return;

      if (
        event.key.startsWith("Arrow") ||
        event.key === " "
      ) {
        event.preventDefault();
      }

      if (event.repeat) return;

      if (event.key.toLowerCase() === "escape") {
        handlePause();
        return;
      }

      // Import-free keyboard handling.
      const directions: Record<string, number> = {
        arrowup: -Math.PI / 2,
        w: -Math.PI / 2,
        arrowdown: Math.PI / 2,
        s: Math.PI / 2,
        arrowleft: Math.PI,
        a: Math.PI,
        arrowright: 0,
        d: 0,
      };

      const key = event.key.toLowerCase();

      if (key in directions) {
        game.player.targetAngle =
          directions[key];
      }

      if (
        key === "shift" ||
        key === " "
      ) {
        handleBoostStart();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "shift" ||
        event.key === " "
      ) {
        handleBoostEnd();
      }
    };

    window.addEventListener(
      "keydown",
      onKeyDown
    );

    window.addEventListener(
      "keyup",
      onKeyUp
    );

    return () => {
      window.removeEventListener(
        "keydown",
        onKeyDown
      );

      window.removeEventListener(
        "keyup",
        onKeyUp
      );
    };
  }, [
    status,
    handlePause,
    handleBoostStart,
    handleBoostEnd,
  ]);

  // ==========================================
  // FORMAT TIME
  // ==========================================

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);

    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  // ==========================================
  // END OF PART 2
  // ==========================================
  // ==========================================
  // FINAL UI
  // ==========================================

  return (
    <div
      ref={containerRef}
      className="worms-game-root"
    >
      {/* GAME CANVAS */}

      <canvas
        ref={canvasRef}
        className="worms-game-canvas"
        onPointerDown={handleCanvasPointer}
        onPointerMove={handleCanvasPointer}
      />

      {/* MAIN MENU */}

      {status === "menu" && (
        <div className="worms-overlay">
          <div className="worms-menu-card">
            <div className="worms-brand">
              ♛ THRONES
            </div>

            <h1>WORMS ARENA</h1>

            <p>
              Grow Bigger. Become the Champion.
            </p>

            <div className="worms-menu-stats">
              <div>
                <strong>10</strong>
                <span>AI Opponents</span>
              </div>

              <div>
                <strong>5000</strong>
                <span>Arena Size</span>
              </div>

              <div>
                <strong>∞</strong>
                <span>Adventure</span>
              </div>
            </div>

            <h3>Choose Your Worm</h3>

            <div className="worms-skin-grid">
              {SKINS.map((skin) => (
                <button
                  key={skin.id}
                  className={
                    selectedSkin.id === skin.id
                      ? "worms-skin active"
                      : "worms-skin"
                  }
                  onClick={() => applySkin(skin)}
                  type="button"
                >
                  <span
                    className="worms-skin-dot"
                    style={{
                      background: skin.color,
                    }}
                  />

                  {skin.name}
                </button>
              ))}
            </div>

            <button
              className="worms-primary-button"
              onClick={startGame}
              type="button"
            >
              ▶ START GAME
            </button>

            <button
              className="worms-secondary-button"
              onClick={() =>
                setSoundEnabled(!soundEnabled)
              }
              type="button"
            >
              Sound: {soundEnabled ? "ON" : "OFF"}
            </button>

            <p className="worms-menu-note">
              THRONES — Beyond Entertainment
            </p>
          </div>
        </div>
      )}

      {/* GAME HUD */}

      {(status === "playing" ||
        status === "paused") && (
        <>
          <div className="worms-hud-top">
            <div className="worms-hud-brand">
              ♛ THRONES
            </div>

            <div className="worms-hud-score">
              <span>SCORE</span>
              <strong>{score.toLocaleString()}</strong>
            </div>

            <div className="worms-hud-time">
              {formatTime(elapsedTime)}
            </div>

            <button
              className="worms-pause-button"
              onClick={handlePause}
              type="button"
            >
              Ⅱ
            </button>
          </div>

          {/* POWER-UP INDICATORS */}

          <div className="worms-power-indicators">
            {activePowers.speed > 0 && (
              <span className="power-speed">
                ⚡ {activePowers.speed.toFixed(1)}s
              </span>
            )}

            {activePowers.shield > 0 && (
              <span className="power-shield">
                ◆ {activePowers.shield.toFixed(1)}s
              </span>
            )}

            {activePowers.magnet > 0 && (
              <span className="power-magnet">
                M {activePowers.magnet.toFixed(1)}s
              </span>
            )}

            {activePowers.double > 0 && (
              <span className="power-double">
                2X {activePowers.double.toFixed(1)}s
              </span>
            )}
          </div>

          {/* LOCAL LEADERBOARD */}

          <div className="worms-live-leaderboard">
            <h3>🏆 LEADERBOARD</h3>

            {leaderboard
              .slice(0, 5)
              .map((entry, index) => (
                <div
                  key={entry.id}
                  className={
                    entry.isPlayer
                      ? "worms-rank player-rank"
                      : "worms-rank"
                  }
                >
                  <span>{index + 1}.</span>

                  <span>{entry.name}</span>

                  <strong>{entry.score}</strong>
                </div>
              ))}
          </div>

          {/* MOBILE JOYSTICK */}

          <div
            className="worms-joystick-zone"
            onPointerDown={handleJoystickStart}
            onPointerMove={handleJoystickMove}
            onPointerUp={handleJoystickEnd}
            onPointerCancel={handleJoystickEnd}
            onLostPointerCapture={handleJoystickEnd}
          >
            <div className="worms-joystick-base">
              <div
                className="worms-joystick-knob"
                style={{
                  transform: `translate(${joystickRef.current.x}px, ${joystickRef.current.y}px)`,
                }}
              />
            </div>
          </div>

          {/* BOOST BUTTON */}

          <button
            className="worms-boost-button"
            onPointerDown={(event) => {
              event.preventDefault();
              handleBoostStart();
            }}
            onPointerUp={handleBoostEnd}
            onPointerCancel={handleBoostEnd}
            onPointerLeave={handleBoostEnd}
            type="button"
          >
            ⚡
            <span>BOOST</span>
          </button>

          {/* PAUSE OVERLAY */}

          {status === "paused" && (
            <div className="worms-overlay">
              <div className="worms-menu-card">
                <h1>GAME PAUSED</h1>

                <p>Your adventure is waiting.</p>

                <button
                  className="worms-primary-button"
                  onClick={handleResume}
                  type="button"
                >
                  ▶ RESUME
                </button>

                <button
                  className="worms-secondary-button"
                  onClick={handleRestart}
                  type="button"
                >
                  ↻ RESTART
                </button>

                <button
                  className="worms-secondary-button"
                  onClick={exitFullscreen}
                  type="button"
                >
                  EXIT FULLSCREEN
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* GAME OVER */}

      {status === "gameover" && (
        <div className="worms-overlay">
          <div className="worms-menu-card">
            <div className="worms-gameover-icon">
              ☠
            </div>

            <h1>GAME OVER</h1>

            <p>Your worm adventure has ended.</p>

            <div className="worms-result-score">
              <span>FINAL SCORE</span>

              <strong>
                {score.toLocaleString()}
              </strong>
            </div>

            <div className="worms-result-score">
              <span>BEST SCORE THIS SESSION</span>

              <strong>
                {Math.max(highScore, score).toLocaleString()}
              </strong>
            </div>

            <button
              className="worms-primary-button"
              onClick={handleRestart}
              type="button"
            >
              ↻ PLAY AGAIN
            </button>

            <button
              className="worms-secondary-button"
              onClick={exitFullscreen}
              type="button"
            >
              EXIT FULLSCREEN
            </button>

            <button
              className="worms-secondary-button"
              onClick={() => setStatus("menu")}
              type="button"
            >
              MAIN MENU
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
