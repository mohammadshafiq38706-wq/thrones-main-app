"use client";

// =====================================================
// THRONES WORMS ARENA
// COMPLETE GAME INTERFACE
// CORRECTED VERSION
// PART 1 OF 3
// =====================================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  PointerEvent as ReactPointerEvent,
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
} from "./engine/GameEngine";

import type {
  GameState,
  Worm,
} from "./engine/GameEngine";

import "./snake.css";

// =====================================================
// TYPES
// =====================================================

type GameStatus =
  | "menu"
  | "playing"
  | "paused"
  | "gameover";

type SkinOption = {
  id: string;
  name: string;
  color: string;
  secondaryColor: string;
  trailColor: string;
};

// =====================================================
// SKIN OPTIONS
// =====================================================

const SKINS: SkinOption[] = [
  {
    id: "royal",
    name: "Royal Purple",
    color: "#8B7CFF",
    secondaryColor: "#C4B5FD",
    trailColor: "#A78BFA",
  },
  {
    id: "emerald",
    name: "Emerald",
    color: "#63E6BE",
    secondaryColor: "#B7F7DF",
    trailColor: "#34D399",
  },
  {
    id: "sunset",
    name: "Sunset",
    color: "#FF4D6D",
    secondaryColor: "#FFB4C2",
    trailColor: "#FB7185",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    color: "#4CC9F0",
    secondaryColor: "#BAE6FD",
    trailColor: "#38BDF8",
  },
  {
    id: "gold",
    name: "Golden",
    color: "#FFD166",
    secondaryColor: "#FFF0B3",
    trailColor: "#F59E0B",
  },
];

// =====================================================
// COMPONENT
// =====================================================

export default function WormsArenaPage() {
  // ===================================================
  // REFERENCES
  // ===================================================

  const canvasRef =
    useRef<HTMLCanvasElement | null>(null);

  const containerRef =
    useRef<HTMLDivElement | null>(null);

  const gameRef =
    useRef<GameState | null>(null);

  const animationRef =
    useRef<number | null>(null);

  const soundRef =
    useRef<WormSoundManager | null>(null);

  const lastFrameRef =
    useRef<number>(0);

  const joystickRef = useRef({
    active: false,
    x: 0,
    y: 0,
    pointerId: -1,
  });

  // ===================================================
  // STATES
  // ===================================================

  const [status, setStatus] =
    useState<GameStatus>("menu");

  const [score, setScore] =
    useState(0);

  const [highScore, setHighScore] =
    useState(0);

  const [elapsed, setElapsed] =
    useState(0);

  const [soundEnabled, setSoundEnabled] =
    useState(true);

  const [isFullscreen, setIsFullscreen] =
    useState(false);

  const [selectedSkin, setSelectedSkin] =
    useState("royal");

  const [leaderboard, setLeaderboard] =
    useState<Worm[]>([]);

  const [activePowers, setActivePowers] =
    useState({
      speed: 0,
      shield: false,
      magnet: 0,
      double: 0,
    });

  const [joystickPosition, setJoystickPosition] =
    useState({
      x: 0,
      y: 0,
    });

  // ===================================================
  // SKIN HELPER
  // ===================================================

  const applySkin = useCallback(
    (game: GameState, skinId: string) => {
      const skin =
        SKINS.find(item => item.id === skinId) ||
        SKINS[0];

      game.player.color = skin.color;
      game.player.secondaryColor =
        skin.secondaryColor;
    },
    []
  );

  // ===================================================
  // CANVAS RESIZE
  // ===================================================

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    ctx.setTransform(
      dpr,
      0,
      0,
      dpr,
      0,
      0
    );
  }, []);

  // ===================================================
  // FULLSCREEN
  // ===================================================

  const enterFullscreen = useCallback(
    async () => {
      const element = containerRef.current;

      if (!element) return;

      try {
        if (!document.fullscreenElement) {
          await element.requestFullscreen();
        }

        const orientation =
          screen.orientation as unknown as {
            lock?: (
              value: string
            ) => Promise<void>;
          };

        if (
          orientation &&
          typeof orientation.lock === "function"
        ) {
          try {
            await orientation.lock("landscape");
          } catch {
            // Orientation lock is not supported
            // on every browser/device.
          }
        }

        setIsFullscreen(
          Boolean(document.fullscreenElement)
        );
      } catch (error) {
        console.warn(
          "Fullscreen unavailable:",
          error
        );
      }
    },
    []
  );

  // ===================================================
  // EXIT FULLSCREEN
  // ===================================================

  const exitFullscreen = useCallback(
    async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }

        const orientation =
          screen.orientation as unknown as {
            unlock?: () => void;
          };

        if (
          orientation &&
          typeof orientation.unlock === "function"
        ) {
          orientation.unlock();
        }

        setIsFullscreen(false);
      } catch (error) {
        console.warn(
          "Exit fullscreen unavailable:",
          error
        );
      }
    },
    []
  );

  // ===================================================
  // SOUND MANAGER
  // ===================================================

  useEffect(() => {
    const sound = new WormSoundManager();

    sound.enabled = soundEnabled;

    soundRef.current = sound;

    return () => {
      sound.dispose();

      soundRef.current = null;
    };
  }, []);

  // ===================================================
  // SOUND TOGGLE
  // ===================================================

  useEffect(() => {
    if (soundRef.current) {
      soundRef.current.enabled = soundEnabled;
    }
  }, [soundEnabled]);

  // ===================================================
  // WINDOW AND FULLSCREEN EVENTS
  // ===================================================

  useEffect(() => {
    const handleResize = () => {
      resizeCanvas();
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(
        Boolean(document.fullscreenElement)
      );

      resizeCanvas();
    };

    window.addEventListener(
      "resize",
      handleResize
    );

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    resizeCanvas();

    return () => {
      window.removeEventListener(
        "resize",
        handleResize
      );

      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, [resizeCanvas]);

  // ===================================================
  // START GAME
  // ===================================================

  const startGame = useCallback(
    async () => {
      const game = createGame("classic");

      applySkin(game, selectedSkin);

      game.settings.sound = soundEnabled;

      game.running = true;
      game.paused = false;
      game.gameOver = false;

      gameRef.current = game;

      setScore(0);
      setElapsed(0);
      setLeaderboard([]);

      setActivePowers({
        speed: 0,
        shield: false,
        magnet: 0,
        double: 0,
      });

      lastFrameRef.current = 0;

      setStatus("playing");

      await enterFullscreen();
    },
    [
      applySkin,
      selectedSkin,
      soundEnabled,
      enterFullscreen,
    ]
  );

  // ===================================================
  // END OF PART 1
  // ===================================================

  // ===================================================
  // GAME LOOP
  // ===================================================

  useEffect(() => {
    if (status !== "playing") return;

    const canvas = canvasRef.current;
    const game = gameRef.current;

    if (!canvas || !game) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    let active = true;

    const gameLoop = (timestamp: number) => {
      if (!active) return;

      const currentGame = gameRef.current;

      if (!currentGame) return;

      if (!currentGame.running) {
        if (currentGame.gameOver) {
          setStatus("gameover");
        }

        return;
      }

      if (lastFrameRef.current === 0) {
        lastFrameRef.current = timestamp;
      }

      const delta = Math.min(
        (timestamp - lastFrameRef.current) / 16.667,
        2
      );

      lastFrameRef.current = timestamp;

      // Update game.
      updateGame(
        currentGame,
        delta,
        soundRef.current || undefined
      );

      // Render game.
      const width = window.innerWidth;
      const height = window.innerHeight;

      renderGame(
        ctx,
        currentGame,
        width,
        height,
        timestamp
      );

      // Update score.
      const currentScore = Math.floor(
        currentGame.player.score
      );

      setScore(currentScore);

      setHighScore(previous =>
        Math.max(previous, currentScore)
      );

      // Update elapsed time.
      setElapsed(
        currentGame.elapsedTime
      );

      // Update leaderboard.
      setLeaderboard(
        getLocalLeaderboard(currentGame)
      );

      // Update active powers.
      setActivePowers({
        speed: currentGame.player.speedTime,
        shield: currentGame.player.shield,
        magnet: currentGame.player.magnetTime,
        double: currentGame.player.doubleTime,
      });

      // Game over.
      if (currentGame.gameOver) {
        setStatus("gameover");

        soundRef.current?.gameOver();

        return;
      }

      animationRef.current =
        requestAnimationFrame(gameLoop);
    };

    animationRef.current =
      requestAnimationFrame(gameLoop);

    return () => {
      active = false;

      if (animationRef.current !== null) {
        cancelAnimationFrame(
          animationRef.current
        );

        animationRef.current = null;
      }

      lastFrameRef.current = 0;
    };
  }, [status]);

  // ===================================================
  // PAUSE GAME
  // ===================================================

  const handlePause = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    pauseGame(game);

    setStatus("paused");
  }, []);

  // ===================================================
  // RESUME GAME
  // ===================================================

  const handleResume = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    resumeGame(game);

    lastFrameRef.current = 0;

    setStatus("playing");
  }, []);

  // ===================================================
  // RESTART GAME
  // ===================================================

  const handleRestart = useCallback(
    async () => {
      const game = restartGame("classic");

      applySkin(game, selectedSkin);

      game.settings.sound = soundEnabled;

      game.running = true;
      game.paused = false;
      game.gameOver = false;

      gameRef.current = game;

      setScore(0);
      setElapsed(0);
      setLeaderboard([]);

      setActivePowers({
        speed: 0,
        shield: false,
        magnet: 0,
        double: 0,
      });

      lastFrameRef.current = 0;

      setStatus("playing");

      if (!document.fullscreenElement) {
        await enterFullscreen();
      }
    },
    [
      applySkin,
      selectedSkin,
      soundEnabled,
      enterFullscreen,
    ]
  );

  // ===================================================
  // BOOST START
  // ===================================================

  const handleBoostStart = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(
      game.player,
      true
    );

    soundRef.current?.boost();
  }, []);

  // ===================================================
  // BOOST END
  // ===================================================

  const handleBoostEnd = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(
      game.player,
      false
    );
  }, []);

  // ===================================================
  // JOYSTICK POINTER DOWN
  // ===================================================

  const handleJoystickDown = useCallback(
    (
      event: ReactPointerEvent<HTMLDivElement>
    ) => {
      event.preventDefault();

      joystickRef.current.active = true;
      joystickRef.current.pointerId =
        event.pointerId;

      event.currentTarget.setPointerCapture(
        event.pointerId
      );
    },
    []
  );

  // ===================================================
  // JOYSTICK POINTER MOVE
  // ===================================================

  const handleJoystickMove = useCallback(
    (
      event: ReactPointerEvent<HTMLDivElement>
    ) => {
      if (!joystickRef.current.active) return;

      if (
        joystickRef.current.pointerId !==
        event.pointerId
      ) {
        return;
      }

      event.preventDefault();

      const rect =
        event.currentTarget.getBoundingClientRect();

      const centerX =
        rect.left + rect.width / 2;

      const centerY =
        rect.top + rect.height / 2;

      let x = event.clientX - centerX;
      let y = event.clientY - centerY;

      const maxDistance = 42;

      const length = Math.hypot(x, y);

      if (length > maxDistance) {
        x = (x / length) * maxDistance;
        y = (y / length) * maxDistance;
      }

      joystickRef.current.x = x;
      joystickRef.current.y = y;

      setJoystickPosition({ x, y });

      const game = gameRef.current;

      if (!game) return;

      const head = game.player.segments[0];

      setPlayerDirection(
        game,
        head.x + x,
        head.y + y
      );
    },
    []
  );

  // ===================================================
  // JOYSTICK POINTER UP
  // ===================================================

  const handleJoystickUp = useCallback(
    (
      event: ReactPointerEvent<HTMLDivElement>
    ) => {
      if (
        joystickRef.current.pointerId !==
        event.pointerId
      ) {
        return;
      }

      joystickRef.current.active = false;
      joystickRef.current.pointerId = -1;

      joystickRef.current.x = 0;
      joystickRef.current.y = 0;

      setJoystickPosition({
        x: 0,
        y: 0,
      });
    },
    []
  );

  // ===================================================
  // CANVAS TOUCH CONTROL
  // ===================================================

  const handleCanvasPointer = useCallback(
    (
      event: ReactPointerEvent<HTMLCanvasElement>
    ) => {
      if (status !== "playing") return;

      const game = gameRef.current;
      const canvas = canvasRef.current;

      if (!game || !canvas) return;

      const rect = canvas.getBoundingClientRect();

      const touchX =
        event.clientX - rect.left;

      const touchY =
        event.clientY - rect.top;

      setTouchDirection(
        game,
        touchX,
        touchY,
        rect.width,
        rect.height
      );
    },
    [status]
  );

  // ===================================================
  // KEYBOARD CONTROLS
  // =================================================
    useEffect(() => {
  if (status !== "playing") return;

  const handleKeyDown = (
    event: KeyboardEvent
  ) => {
    const game = gameRef.current;

    if (!game) return;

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

    if (key === "escape") {
      event.preventDefault();
      handlePause();
      return;
    }

    const head = game.player.segments[0];

    if (!head) return;

    switch (key) {
      case "arrowup":
      case "w":
        setPlayerDirection(
          game,
          head.x,
          head.y - 100
        );
        break;

      case "arrowdown":
      case "s":
        setPlayerDirection(
          game,
          head.x,
          head.y + 100
        );
        break;

      case "arrowleft":
      case "a":
        setPlayerDirection(
          game,
          head.x - 100,
          head.y
        );
        break;

      case "arrowright":
      case "d":
        setPlayerDirection(
          game,
          head.x + 100,
          head.y
        );
        break;

      case " ":
        handleBoostStart();
        break;
    }
  };

  const handleKeyUp = (
    event: KeyboardEvent
  ) => {
    if (event.key === " ") {
      handleBoostEnd();
    }
  };

  window.addEventListener(
    "keydown",
    handleKeyDown
  );

  window.addEventListener(
    "keyup",
    handleKeyUp
  );

  return () => {
    window.removeEventListener(
      "keydown",
      handleKeyDown
    );

    window.removeEventListener(
      "keyup",
      handleKeyUp
    );
  };
}, [
  status,
  handlePause,
  handleBoostStart,
  handleBoostEnd,
]);
  
  case "arrowup":
case "w":
  setPlayerDirection(
    game,
    game.player.segments[0].x,
    game.player.segments[0].y - 100
  );
  break;

case "arrowdown":
case "s":
  setPlayerDirection(
    game,
    game.player.segments[0].x,
    game.player.segments[0].y + 100
  );
  break;

case "arrowleft":
case "a":
  setPlayerDirection(
    game,
    game.player.segments[0].x - 100,
    game.player.segments[0].y
  );
  break;

case "arrowright":
case "d":
  setPlayerDirection(
    game,
    game.player.segments[0].x + 100,
    game.player.segments[0].y
  );
  break;

    

    const handleKeyUp = (
      event: KeyboardEvent
    ) => {
      if (event.key === " ") {
        handleBoostEnd();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    window.addEventListener(
      "keyup",
      handleKeyUp
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );

      window.removeEventListener(
        "keyup",
        handleKeyUp
      );
    };
  }, [
    status,
    handlePause,
    handleBoostStart,
    handleBoostEnd,
  ]);

  // ===================================================
  // FORMAT TIME
  // ===================================================

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(
      seconds / 60
    );

    const remainingSeconds = Math.floor(
      seconds % 60
    );

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // ===================================================
  // END OF PART 2
  // ===================================================

  // ===================================================
  // MAIN RENDER
  // ===================================================

  return (
    <main
      ref={containerRef}
      className="worms-game-root"
    >
      {/* GAME CANVAS */}

      <canvas
        ref={canvasRef}
        className="worms-game-canvas"
        onPointerDown={handleCanvasPointer}
      />

      {/* ============================================= */}
      {/* MAIN MENU */}
      {/* ============================================= */}

      {status === "menu" && (
        <div className="worms-overlay">
          <div className="worms-menu-card">

            <div className="worms-brand">
              <span>THRONES</span>
              <small>WORMS ARENA</small>
            </div>

            <h1>Worms Arena</h1>

            <p>
              Eat • Grow • Boost • Survive
            </p>

            <div className="worms-menu-stats">
              <div>
                <strong>10</strong>
                <span>AI WORMS</span>
              </div>

              <div>
                <strong>650</strong>
                <span>FOOD ITEMS</span>
              </div>

              <div>
                <strong>{highScore}</strong>
                <span>BEST SCORE</span>
              </div>
            </div>

            {/* SKINS */}

            <h3>Choose Your Worm</h3>

            <div className="worms-skin-grid">
              {SKINS.map(skin => (
                <button
                  key={skin.id}
                  type="button"
                  className={
                    selectedSkin === skin.id
                      ? "worms-skin active"
                      : "worms-skin"
                  }
                  onClick={() =>
                    setSelectedSkin(skin.id)
                  }
                  title={skin.name}
                >
                  <span
                    className="worms-skin-dot"
                    style={{
                      background: skin.color,
                    }}
                  />

                  <small>{skin.name}</small>
                </button>
              ))}
            </div>

            {/* SOUND */}

            <button
              type="button"
              className="worms-secondary-button"
              onClick={() =>
                setSoundEnabled(value => !value)
              }
            >
              {soundEnabled
                ? "🔊 Sound ON"
                : "🔇 Sound OFF"}
            </button>

            {/* START */}

            <button
              type="button"
              className="worms-primary-button"
              onClick={startGame}
            >
              PLAY NOW
            </button>

            <div className="worms-menu-note">
              THRONES — Beyond Entertainment
            </div>

          </div>
        </div>
      )}

      {/* ============================================= */}
      {/* GAME HUD */}
      {/* ============================================= */}

      {status === "playing" && (
        <>
          <div className="worms-hud-top">

            <div className="worms-hud-brand">
              <strong>THRONES</strong>
              <small>WORMS ARENA</small>
            </div>

            <div className="worms-hud-score">
              <small>SCORE</small>
              <strong>{score}</strong>
            </div>

            <div className="worms-hud-time">
              <small>TIME</small>
              <strong>{formatTime(elapsed)}</strong>
            </div>

            <button
              type="button"
              className="worms-pause-button"
              onClick={handlePause}
            >
              ⏸
            </button>

          </div>

          {/* ACTIVE POWERS */}

          <div className="worms-power-indicators">

            {activePowers.speed > 0 && (
              <span className="power-speed">
                ⚡ SPEED{" "}
                {activePowers.speed.toFixed(0)}s
              </span>
            )}

            {activePowers.shield && (
              <span className="power-shield">
                ◆ SHIELD
              </span>
            )}

            {activePowers.magnet > 0 && (
              <span className="power-magnet">
                🧲 MAGNET{" "}
                {activePowers.magnet.toFixed(0)}s
              </span>
            )}

            {activePowers.double > 0 && (
              <span className="power-double">
                2X SCORE{" "}
                {activePowers.double.toFixed(0)}s
              </span>
            )}

          </div>

          {/* LEADERBOARD */}

          <div className="worms-live-leaderboard">
            <strong>🏆 LEADERBOARD</strong>

            {leaderboard.slice(0, 5).map(
              (worm, index) => (
                <div
                  key={worm.id}
                  className={
                    worm.id === "player"
                      ? "worms-rank player-rank"
                      : "worms-rank"
                  }
                >
                  <span>
                    {index + 1}. {worm.name}
                  </span>

                  <strong>
                    {Math.floor(worm.score)}
                  </strong>
                </div>
              )
            )}
          </div>

          {/* MOBILE JOYSTICK */}

          <div
            className="worms-joystick-zone"
            onPointerDown={handleJoystickDown}
            onPointerMove={handleJoystickMove}
            onPointerUp={handleJoystickUp}
            onPointerCancel={handleJoystickUp}
          >
            <div className="worms-joystick-base">
              <div
                className="worms-joystick-knob"
                style={{
                  transform: `translate(
                    calc(-50% + ${joystickPosition.x}px),
                    calc(-50% + ${joystickPosition.y}px)
                  )`,
                }}
              />
            </div>
          </div>

          {/* BOOST BUTTON */}

          <button
            type="button"
            className="worms-boost-button"
            onPointerDown={event => {
              event.preventDefault();
              handleBoostStart();
            }}
            onPointerUp={handleBoostEnd}
            onPointerLeave={handleBoostEnd}
            onPointerCancel={handleBoostEnd}
          >
            ⚡
            <span>BOOST</span>
          </button>
        </>
      )}

      {/* ============================================= */}
      {/* PAUSE SCREEN */}
      {/* ============================================= */}

      {status === "paused" && (
        <div className="worms-overlay">
          <div className="worms-menu-card">

            <div className="worms-brand">
              <span>THRONES</span>
              <small>WORMS ARENA</small>
            </div>

            <h1>Game Paused</h1>

            <div className="worms-result-score">
              {score}
              <small>YOUR SCORE</small>
            </div>

            <button
              type="button"
              className="worms-primary-button"
              onClick={handleResume}
            >
              RESUME GAME
            </button>

            <button
              type="button"
              className="worms-secondary-button"
              onClick={handleRestart}
            >
              RESTART GAME
            </button>

            <button
              type="button"
              className="worms-secondary-button"
              onClick={() => {
                void exitFullscreen();
                setStatus("menu");
              }}
            >
              MAIN MENU
            </button>

          </div>
        </div>
      )}

      {/* ============================================= */}
      {/* GAME OVER SCREEN */}
      {/* ============================================= */}

      {status === "gameover" && (
        <div className="worms-overlay">
          <div className="worms-menu-card">

            <div className="worms-gameover-icon">
              💀
            </div>

            <div className="worms-brand">
              <span>THRONES</span>
              <small>WORMS ARENA</small>
            </div>

            <h1>GAME OVER</h1>

            <div className="worms-result-score">
              {score}
              <small>YOUR SCORE</small>
            </div>

            <div className="worms-menu-stats">
              <div>
                <strong>{highScore}</strong>
                <span>BEST SCORE</span>
              </div>

              <div>
                <strong>{formatTime(elapsed)}</strong>
                <span>SURVIVAL TIME</span>
              </div>
            </div>

            <button
              type="button"
              className="worms-primary-button"
              onClick={handleRestart}
            >
              PLAY AGAIN
            </button>

            <button
              type="button"
              className="worms-secondary-button"
              onClick={() => {
                void exitFullscreen();
                setStatus("menu");
              }}
            >
              MAIN MENU
            </button>

          </div>
        </div>
      )}

    </main>
  );
}
