"use client";

// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER + SINGLE PLAYER
// MIDNIGHT ROYAL EDITION
// =====================================================

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  PointerEvent as ReactPointerEvent,
} from "react";

import { supabase } from "../../../lib/supabase";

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
} from "./engine/game-engine";

import type {
  GameState,
  Worm,
} from "./engine/game-engine";


// =====================================================
// TYPES
// =====================================================

type GameMode = "single" | "multiplayer";

type GameStatus =
  | "menu"
  | "playing"
  | "paused"
  | "gameover";

type Room = {
  id: string;
  room_code?: string;
  host_id?: string;
  status?: string;
  max_players?: number;
  [key: string]: any;
};

type RoomPlayer = {
  id?: string;
  user_id: string;
  username?: string;
  is_ready?: boolean;
  [key: string]: any;
};


// =====================================================
// SKINS
// =====================================================

const SKINS = [
  {
    id: "royal",
    name: "Royal Purple",
    color: "#8B7CFF",
    eyeColor: "#FFFFFF",
    trailColor: "#6252D9",
  },
  {
    id: "emerald",
    name: "Emerald",
    color: "#63E6BE",
    eyeColor: "#FFFFFF",
    trailColor: "#20B889",
  },
  {
    id: "sunset",
    name: "Sunset",
    color: "#FF8A65",
    eyeColor: "#FFFFFF",
    trailColor: "#E85D3F",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    color: "#45B7FF",
    eyeColor: "#FFFFFF",
    trailColor: "#2478D4",
  },
  {
    id: "gold",
    name: "Royal Gold",
    color: "#FFD166",
    eyeColor: "#FFFFFF",
    trailColor: "#D99B21",
  },
];


// =====================================================
// MAIN COMPONENT
// =====================================================

export default function WormsArenaPage() {

  // ===================================================
  // REFERENCES
  // ===================================================

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const gameContainerRef =
    useRef<HTMLElement | null>(null);

  const gameRef = useRef<GameState | null>(null);

  const soundManagerRef =
    useRef<WormSoundManager | null>(null);

  const lastPositionSentRef = useRef<number>(0);

  const positionSyncRef =
    useRef<ReturnType<typeof setInterval> | null>(null);

  const remotePlayersRef = useRef<any[]>([]);


  // ===================================================
  // GAME STATES
  // ===================================================

  const [status, setStatus] =
    useState<GameStatus>("menu");

  const [gameMode, setGameMode] =
    useState<GameMode>("single");

  const [gameTime, setGameTime] =
    useState(0);

  const [score, setScore] =
    useState(0);

  const [highScore, setHighScore] =
    useState(0);

  const [selectedSkin, setSelectedSkin] =
    useState("royal");

  const [soundEnabled, setSoundEnabled] =
    useState(true);

  const [isFullscreen, setIsFullscreen] =
    useState(false);


  // ===================================================
  // MULTIPLAYER STATES
  // ===================================================

  const [currentUserId, setCurrentUserId] =
    useState<string | null>(null);

  const [currentRoom, setCurrentRoom] =
    useState<Room | null>(null);

  const [roomPlayers, setRoomPlayers] =
    useState<RoomPlayer[]>([]);

  const [remotePlayers, setRemotePlayers] =
    useState<any[]>([]);

  const [roomCodeInput, setRoomCodeInput] =
    useState("");

  const [isReady, setIsReady] =
    useState(false);

  const [roomLoading, setRoomLoading] =
    useState(false);

  const [roomError, setRoomError] =
    useState<string | null>(null);


  // ===================================================
  // AUTHENTICATION
  // ===================================================

  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      if (error) {
        console.error("User loading error:", error);
        return;
      }

      setCurrentUserId(user?.id ?? null);
    };

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) {
          setCurrentUserId(
            session?.user?.id ?? null
          );
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);


  // ===================================================
  // LOAD HIGH SCORE
  // ===================================================

  useEffect(() => {
    try {
      const savedScore = localStorage.getItem(
        "thrones_worms_high_score"
      );

      if (savedScore) {
        setHighScore(Number(savedScore));
      }
    } catch (error) {
      console.error("High score load error:", error);
    }
  }, []);


  // ===================================================
  // APPLY SKIN
  // ===================================================

  const applySkin = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    const skin = SKINS.find(
      (item) => item.id === selectedSkin
    );

    if (!skin) return;

    const player = (game as any).player as
      | Worm
      | undefined;

    if (!player) return;

    (player as any).color = skin.color;
    (player as any).eyeColor = skin.eyeColor;
    (player as any).trailColor = skin.trailColor;
  }, [selectedSkin]);


  // ===================================================
  // CANVAS RESIZE
  // ===================================================

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;

      if (!parent) return;

      const rect = parent.getBoundingClientRect();

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      canvas.width = Math.floor(
        rect.width * dpr
      );

      canvas.height = Math.floor(
        rect.height * dpr
      );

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
    };

    resizeCanvas();

    window.addEventListener(
      "resize",
      resizeCanvas
    );

    return () => {
      window.removeEventListener(
        "resize",
        resizeCanvas
      );
    };
  }, []);


  // ===================================================
  // FULLSCREEN
  // ===================================================

  const toggleFullscreen = useCallback(async () => {
    const container = gameContainerRef.current;

    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();

        setIsFullscreen(true);

        try {
          await (screen.orientation as any)?.lock?.("landscape");
        } catch {
          // Orientation lock is not supported everywhere.
        }
      } else {
        await document.exitFullscreen();

        setIsFullscreen(false);

        try {
          screen.orientation?.unlock();
        } catch {
          // Ignore unsupported orientation unlock.
        }
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }, []);


  useEffect(() => {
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
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);


  // ===================================================
  // SOUND
  // ===================================================

  const toggleSound = useCallback(() => {
    setSoundEnabled((previous) => !previous);
  }, []);


  // ===================================================
  // RESET GAME
  // ===================================================

  const resetGame = useCallback(() => {
    setGameTime(0);
    setScore(0);
  }, []);


  // ===================================================
  // START GAME
  // ===================================================

  const startGame = useCallback(async () => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    resetGame();

    try {
      const { data: settings } = await supabase
        .from("worm_game_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      const game = createGame(canvas);

      gameRef.current = game;

      applySkin();

      if (
        settings &&
        settings.ai_bots_enabled === false
      ) {
        const gameWithBots = game as any;

        if (Array.isArray(gameWithBots.bots)) {
          gameWithBots.bots = [];
        }
      }

      setStatus("playing");
    } catch (error) {
      console.error("Game start error:", error);
    }
  }, [applySkin, resetGame]);


  // ===================================================
  // LOAD ROOM PLAYERS
  // ===================================================

  const loadRoomPlayers = useCallback(
    async (roomId: string) => {
      const { data, error } = await supabase
        .from("worm_room_players")
        .select("*")
        .eq("room_id", roomId);

      if (error) {
        console.error("Room players error:", error);
        return;
      }

      setRoomPlayers(data || []);
    },
    []
  );


  // ===================================================
  // LOAD ROOM
  // ===================================================

  const loadRoom = useCallback(
    async (roomId: string) => {
      const { data, error } = await supabase
        .from("worm_rooms")
        .select("*")
        .eq("id", roomId)
        .maybeSingle();

      if (error || !data) {
        console.error("Room load error:", error);
        setRoomError("Room could not be loaded.");
        return;
      }

      setCurrentRoom(data as Room);

      await loadRoomPlayers(roomId);

      if (data.status === "playing") {
        setGameMode("multiplayer");
        await startGame();
      }
    },
    [loadRoomPlayers, startGame]
  );


  // ===================================================
  // ROOM SUBSCRIPTION
  // ===================================================

  useEffect(() => {
    if (!currentRoom?.id) return;

    const roomId = currentRoom.id;

    const channel = supabase
      .channel(`worm-room-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "worm_room_players",
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          loadRoomPlayers(roomId);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "worm_rooms",
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          const updatedRoom = payload.new as Room;

          setCurrentRoom(updatedRoom);

          if (updatedRoom.status === "playing") {
            setGameMode("multiplayer");
            startGame();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    currentRoom?.id,
    loadRoomPlayers,
    startGame,
  ]);


  // ===================================================
  // CREATE ROOM
  // ===================================================

  const createRoom = useCallback(async () => {
    if (!currentUserId) {
      setRoomError("Please login before creating a room.");
      return;
    }

    setRoomLoading(true);
    setRoomError(null);

    try {
      const { data, error } = await supabase.rpc(
        "worm_create_room"
      );

      if (error) throw error;

      const roomId =
        typeof data === "string"
          ? data
          : data?.room_id || data?.id;

      if (!roomId) {
        throw new Error("Room ID was not returned.");
      }

      await loadRoom(roomId);

      setGameMode("multiplayer");
    } catch (error: any) {
      console.error("Create room error:", error);

      setRoomError(
        error?.message || "Could not create room."
      );
    } finally {
      setRoomLoading(false);
    }
  }, [currentUserId, loadRoom]);


  // ===================================================
  // JOIN ROOM
  // ===================================================

  const joinRoom = useCallback(
    async (roomId?: string) => {
      if (!currentUserId) {
        setRoomError("Please login before joining a room.");
        return;
      }

      const code = (
        roomId || roomCodeInput
      ).trim().toUpperCase();

      if (!code) {
        setRoomError("Please enter a room code.");
        return;
      }

      setRoomLoading(true);
      setRoomError(null);

      try {
        const { data, error } = await supabase.rpc(
          "worm_join_room",
          {
            p_room_code: code,
          }
        );

        if (error) throw error;

        const joinedRoomId =
          typeof data === "string"
            ? data
            : data?.room_id || data?.id;

        if (!joinedRoomId) {
          throw new Error("Joined room ID was not returned.");
        }

        await loadRoom(joinedRoomId);

        setGameMode("multiplayer");
      } catch (error: any) {
        console.error("Join room error:", error);

        setRoomError(
          error?.message || "Could not join room."
        );
      } finally {
        setRoomLoading(false);
      }
    },
    [currentUserId, roomCodeInput, loadRoom]
  );


  // ===================================================
  // PLAYER READY
  // ===================================================

  const handleReady = useCallback(async () => {
    if (!currentRoom || !currentUserId) return;

    try {
      const nextReadyState = !isReady;

      const { error } = await supabase.rpc(
        "worm_set_player_ready",
        {
          p_room_id: currentRoom.id,
          p_is_ready: nextReadyState,
        }
      );

      if (error) throw error;

      setIsReady(nextReadyState);

      await loadRoomPlayers(currentRoom.id);
    } catch (error) {
      console.error("Ready status error:", error);
    }
  }, [
    currentRoom,
    currentUserId,
    isReady,
    loadRoomPlayers,
  ]);


  // ===================================================
  // LEAVE ROOM
  // ===================================================

  const leaveRoom = useCallback(async () => {
    if (!currentRoom || !currentUserId) return;

    try {
      const { error } = await supabase.rpc(
        "worm_leave_room",
        {
          p_room_id: currentRoom.id,
        }
      );

      if (error) throw error;

      setCurrentRoom(null);
      setRoomPlayers([]);
      setRemotePlayers([]);
      setRoomCodeInput("");
      setIsReady(false);
      setRoomError(null);
      setStatus("menu");
    } catch (error) {
      console.error("Leave room error:", error);
    }
  }, [currentRoom, currentUserId]);
  // =====================================================
  // LIVE MULTIPLAYER POSITION SYNC
  // =====================================================

  useEffect(() => {
    if (!currentRoom || !currentUserId) return;

    const roomId = currentRoom.id;
    let active = true;

    const loadRemotePlayers = async () => {
      const { data, error } = await supabase
        .from("worm_room_player_states")
        .select("*")
        .eq("room_id", roomId);

      if (error) {
        console.error("Remote players load error:", error);
        return;
      }

      if (active && data) {
        setRemotePlayers(
          data.filter(
            (player: any) => player.user_id !== currentUserId
          )
        );
      }
    };

    loadRemotePlayers();

    const channel = supabase
      .channel(`worm-live-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "worm_room_player_states",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (!active) return;

          if (
            payload.eventType === "DELETE"
          ) {
            const deleted = payload.old as any;

            setRemotePlayers((previous) =>
              previous.filter(
                (player: any) =>
                  player.user_id !== deleted.user_id
              )
            );

            return;
          }

          const updated = payload.new as any;

          if (updated.user_id === currentUserId) return;

          setRemotePlayers((previous) => {
            const exists = previous.some(
              (player: any) =>
                player.user_id === updated.user_id
            );

            if (exists) {
              return previous.map((player: any) =>
                player.user_id === updated.user_id
                  ? updated
                  : player
              );
            }

            return [...previous, updated];
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentRoom, currentUserId]);


  // =====================================================
  // GAME LOOP
  // =====================================================

  useEffect(() => {
    if (status !== "playing") return;

    let animationFrame = 0;
    let lastTime = 0;

    const gameLoop = (time: number) => {
      const game = gameRef.current;
      const canvas = canvasRef.current;

      if (!game || !canvas) {
        animationFrame = requestAnimationFrame(gameLoop);
        return;
      }

      const deltaTime = lastTime
        ? Math.min(time - lastTime, 40)
        : 16;

      lastTime = time;

      updateGame(game, deltaTime);

      const context = canvas.getContext("2d");

      if (context) {
        renderGame(game, context);
      }

      if (game.gameOver) {
        setStatus("gameover");
        return;
      }

      animationFrame = requestAnimationFrame(gameLoop);
    };

    animationFrame = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [status]);


  // =====================================================
  // PAUSE / RESUME
  // =====================================================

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
    setStatus("playing");
  }, []);


  // =====================================================
  // RESTART GAME
  // =====================================================

  const handleRestart = useCallback(() => {
    const game = gameRef.current;

    if (game) {
      restartGame(game);
    }

    startGame();
  }, [startGame]);


  // =====================================================
  // MAIN MENU
  // =====================================================

  const handleMainMenu = useCallback(() => {
    const game = gameRef.current;

    if (game) {
      pauseGame(game);
    }

    setStatus("menu");
    setCurrentRoom(null);
    setRoomPlayers([]);
    setRemotePlayers([]);
  }, []);


  // =====================================================
  // WORM BOOST
  // =====================================================

  const handleBoostStart = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(game, true);
  }, []);

  const handleBoostEnd = useCallback(() => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(game, false);
  }, []);


  // =====================================================
  // JOYSTICK MOVEMENT
  // =====================================================

  const handleJoystickMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const game = gameRef.current;

      if (!game || status !== "playing") return;

      const rect =
        event.currentTarget.getBoundingClientRect();

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const deltaX = event.clientX - centerX;
      const deltaY = event.clientY - centerY;

      const distance = Math.sqrt(
        deltaX * deltaX + deltaY * deltaY
      );

      if (distance < 5) return;

      const angle = Math.atan2(deltaY, deltaX);

      setTouchDirection(game, angle);
    },
    [status]
  );


  // =====================================================
  // KEYBOARD CONTROLS
  // =====================================================

  useEffect(() => {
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
        ].includes(key)
      ) {
        event.preventDefault();
      }

      if (
        key === "arrowup" ||
        key === "w"
      ) {
        setPlayerDirection(game, "up");
      }

      if (
        key === "arrowdown" ||
        key === "s"
      ) {
        setPlayerDirection(game, "down");
      }

      if (
        key === "arrowleft" ||
        key === "a"
      ) {
        setPlayerDirection(game, "left");
      }

      if (
        key === "arrowright" ||
        key === "d"
      ) {
        setPlayerDirection(game, "right");
      }

      if (key === " ") {
        setWormBoost(game, true);
      }

      if (key === "escape") {
        if (status === "playing") {
          handlePause();
        } else if (status === "paused") {
          handleResume();
        }
      }
    };

    const handleKeyUp = (
      event: KeyboardEvent
    ) => {
      if (event.key === " ") {
        const game = gameRef.current;

        if (game) {
          setWormBoost(game, false);
        }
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
  }, [status, handlePause, handleResume]);


  // =====================================================
  // GAME TIMER
  // =====================================================

  useEffect(() => {
    if (status !== "playing") return;

    const interval = window.setInterval(() => {
      setGameTime((previous) => previous + 1);
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [status]);


  // =====================================================
  // FORMAT TIME
  // =====================================================

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };
  // =====================================================
  // MAIN RENDER
  // =====================================================

  return (
    <main
      ref={gameContainerRef}
      className="worms-game-root"
      style={{
        minHeight: "100dvh",
        width: "100%",
        background: "#090D18",
        color: "#F4F7FF",
        overflow: "hidden",
        position: "relative",
      }}
    >

      {/* =================================================
          HEADER
      ================================================= */}

      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 18px",
          background: "#151F31",
          borderBottom: "1px solid rgba(139,124,255,0.2)",
        }}
      >
        <button
          onClick={handleMainMenu}
          style={{
            background: "transparent",
            border: "none",
            color: "#F4F7FF",
            fontSize: 20,
            cursor: "pointer",
          }}
        >
          ←
        </button>

        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: 19,
              fontWeight: 900,
              letterSpacing: 2,
              color: "#8B7CFF",
            }}
          >
            THRONES
          </div>

          <div
            style={{
              fontSize: 10,
              color: "#98A5BC",
              letterSpacing: 2,
            }}
          >
            WORMS ARENA
          </div>
        </div>

        <div
          style={{
            fontSize: 12,
            color: "#63E6BE",
            fontWeight: 700,
          }}
        >
          {gameMode === "single" ? "SINGLE PLAYER" : "MULTIPLAYER"}
        </div>
      </header>


      {/* =================================================
          MAIN MENU
      ================================================= */}

      {status === "menu" && (
        <section
          style={{
            maxWidth: 650,
            margin: "auto",
            padding: "35px 20px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: 42,
              fontWeight: 1000,
              color: "#8B7CFF",
              marginBottom: 8,
            }}
          >
            WORMS ARENA
          </div>

          <p
            style={{
              color: "#98A5BC",
              marginBottom: 30,
            }}
          >
            Enter the arena. Grow your worm. Become the champion.
          </p>

          <div
            style={{
              display: "grid",
              gap: 14,
              maxWidth: 360,
              margin: "auto",
            }}
          >
            <button
              onClick={() => {
                setGameMode("single");
                startGame();
              }}
              style={primaryButtonStyle}
            >
              🎮 PLAY SOLO
            </button>

            <button
              onClick={() => {
                setGameMode("multiplayer");
              }}
              style={secondaryButtonStyle}
            >
              🌐 MULTIPLAYER
            </button>

            <button
              onClick={() => {
                setGameMode("single");
              }}
              style={secondaryButtonStyle}
            >
              🏆 ARENA
            </button>
          </div>
        </section>
      )}


      {/* =================================================
          MULTIPLAYER LOBBY
      ================================================= */}

      {status === "menu" &&
        gameMode === "multiplayer" && (
          <section
            style={{
              maxWidth: 500,
              margin: "20px auto",
              padding: 20,
              background: "#151F31",
              border: "1px solid rgba(139,124,255,0.3)",
              borderRadius: 18,
            }}
          >
            <h2
              style={{
                textAlign: "center",
                color: "#8B7CFF",
                marginBottom: 20,
              }}
            >
              MULTIPLAYER LOBBY
            </h2>

            <button
              onClick={createRoom}
              style={primaryButtonStyle}
            >
              ＋ CREATE ROOM
            </button>

            <div
              style={{
                textAlign: "center",
                color: "#98A5BC",
                margin: "18px 0",
              }}
            >
              OR JOIN EXISTING ROOM
            </div>

            <input
              value={roomCodeInput}
              onChange={(event) =>
                setRoomCodeInput(event.target.value.toUpperCase())
              }
              placeholder="ENTER ROOM CODE"
              maxLength={12}
              style={{
                width: "100%",
                padding: 14,
                borderRadius: 10,
                border: "1px solid #8B7CFF",
                background: "#090D18",
                color: "#F4F7FF",
                outline: "none",
                marginBottom: 12,
                boxSizing: "border-box",
                textAlign: "center",
                letterSpacing: 3,
              }}
            />

            <button
              onClick={() => joinRoom()}
              style={secondaryButtonStyle}
            >
              JOIN ROOM
            </button>

            {currentRoom && (
              <div
                style={{
                  marginTop: 20,
                  padding: 15,
                  background: "#090D18",
                  borderRadius: 12,
                }}
              >
                <p style={{ color: "#63E6BE" }}>
                  Room: {currentRoom.id}
                </p>

                <p style={{ color: "#98A5BC" }}>
                  Players: {roomPlayers.length}
                </p>

                {roomPlayers.map((player: any, index: number) => (
                  <div
                    key={player.user_id || index}
                    style={{
                      padding: 8,
                      borderBottom: "1px solid #26334A",
                    }}
                  >
                    {player.username || player.user_id || "Player"}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}


      {/* =================================================
          GAME SCREEN
      ================================================= */}

      {(status === "playing" ||
        status === "paused" ||
        status === "gameover") && (
        <section
          style={{
            width: "100%",
            maxWidth: 1100,
            margin: "auto",
            padding: 12,
            boxSizing: "border-box",
          }}
        >

          {/* GAME HUD */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: 12,
              background: "#151F31",
              borderRadius: 12,
              marginBottom: 10,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 10,
                  color: "#98A5BC",
                }}
              >
                GAME TIME
              </div>

              <strong style={{ color: "#63E6BE" }}>
                {formatTime(gameTime)}
              </strong>
            </div>

            <div
              style={{
                fontWeight: 900,
                color: "#8B7CFF",
              }}
            >
              THRONES ARENA
            </div>

            <button
              onClick={
                status === "playing"
                  ? handlePause
                  : handleResume
              }
              style={{
                background: "#8B7CFF",
                border: "none",
                borderRadius: 8,
                padding: "9px 14px",
                color: "#fff",
                fontWeight: 800,
              }}
            >
              {status === "playing" ? "Ⅱ PAUSE" : "▶ RESUME"}
            </button>
          </div>


          {/* GAME CANVAS */}

          <div
            style={{
              position: "relative",
              width: "100%",
              overflow: "hidden",
              borderRadius: 16,
              border: "1px solid rgba(139,124,255,0.4)",
              background: "#090D18",
            }}
          >
            <canvas
              ref={canvasRef}
              style={{
                display: "block",
                width: "100%",
                height: "min(65vh, 650px)",
                touchAction: "none",
              }}
            />

            {/* REMOTE PLAYER COUNT */}

            {currentRoom && (
              <div
                style={{
                  position: "absolute",
                  top: 12,
                  left: 12,
                  padding: "7px 12px",
                  borderRadius: 20,
                  background: "rgba(9,13,24,0.8)",
                  color: "#63E6BE",
                  fontSize: 12,
                }}
              >
                🌐 {remotePlayers.length + 1} Players
              </div>
            )}
          </div>


          {/* PAUSED OVERLAY */}

          {status === "paused" && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 50,
                background: "rgba(0,0,0,0.82)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
              }}
            >
              <div
                style={{
                  width: "100%",
                  maxWidth: 350,
                  background: "#151F31",
                  border: "1px solid #8B7CFF",
                  borderRadius: 20,
                  padding: 25,
                  textAlign: "center",
                }}
              >
                <h2 style={{ color: "#8B7CFF" }}>
                  GAME PAUSED
                </h2>

                <button
                  onClick={handleResume}
                  style={primaryButtonStyle}
                >
                  ▶ RESUME GAME
                </button>

                <button
                  onClick={handleRestart}
                  style={secondaryButtonStyle}
                >
                  ↻ RESTART
                </button>

                <button
                  onClick={handleMainMenu}
                  style={secondaryButtonStyle}
                >
                  MAIN MENU
                </button>
              </div>
            </div>
          )}


          {/* GAME OVER OVERLAY */}

          {status === "gameover" && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 60,
                background: "rgba(0,0,0,0.88)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
              }}
            >
              <div
                style={{
                  width: "100%",
                  maxWidth: 350,
                  background: "#151F31",
                  border: "1px solid #63E6BE",
                  borderRadius: 20,
                  padding: 25,
                  textAlign: "center",
                }}
              >
                <h1
                  style={{
                    color: "#63E6BE",
                    fontSize: 30,
                  }}
                >
                  GAME OVER
                </h1>

                <p style={{ color: "#98A5BC" }}>
                  Your match has ended.
                </p>

                <p style={{ color: "#F4F7FF" }}>
                  Time: {formatTime(gameTime)}
                </p>

                <button
                  onClick={handleRestart}
                  style={primaryButtonStyle}
                >
                  ↻ PLAY AGAIN
                </button>

                <button
                  onClick={handleMainMenu}
                  style={secondaryButtonStyle}
                >
                  MAIN MENU
                </button>
              </div>
            </div>
          )}


          {/* MOBILE CONTROLS */}

          {status === "playing" && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "18px 10px",
                gap: 20,
              }}
            >
              {/* JOYSTICK */}

              <div
                onPointerMove={handleJoystickMove}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(
                    event.pointerId
                  );
                  handleJoystickMove(event);
                }}
                style={{
                  width: 115,
                  height: 115,
                  borderRadius: "50%",
                  background: "rgba(139,124,255,0.16)",
                  border: "2px solid #8B7CFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  touchAction: "none",
                  userSelect: "none",
                }}
              >
                <div
                  style={{
                    width: 45,
                    height: 45,
                    borderRadius: "50%",
                    background: "#8B7CFF",
                    boxShadow: "0 0 20px rgba(139,124,255,0.6)",
                  }}
                />
              </div>


              {/* BOOST BUTTON */}

              <button
                onPointerDown={(event) => {
                  event.preventDefault();
                  handleBoostStart();
                }}
                onPointerUp={handleBoostEnd}
                onPointerLeave={handleBoostEnd}
                onContextMenu={(event) =>
                  event.preventDefault()
                }
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: "50%",
                  border: "3px solid #63E6BE",
                  background: "rgba(99,230,190,0.15)",
                  color: "#63E6BE",
                  fontWeight: 900,
                  fontSize: 15,
                  touchAction: "none",
                  userSelect: "none",
                }}
              >
                BOOST
              </button>
            </div>
          )}
        </section>
      )}


      {/* =================================================
          FOOTER
      ================================================= */}

      <footer
        style={{
          textAlign: "center",
          padding: 20,
          color: "#98A5BC",
          fontSize: 11,
        }}
      >
        <div style={{ color: "#8B7CFF", fontWeight: 900 }}>
          THRONES — CREATE YOUR WORLD
        </div>

        <div style={{ marginTop: 5 }}>
          WORMS ARENA
        </div>
      </footer>

    </main>
  );
}


// =====================================================
// BUTTON STYLES
// =====================================================

const primaryButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "15px 18px",
  borderRadius: 12,
  border: "none",
  background: "linear-gradient(135deg, #8B7CFF, #6252D9)",
  color: "#FFFFFF",
  fontWeight: 900,
  fontSize: 14,
  cursor: "pointer",
  marginBottom: 10,
};

const secondaryButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "14px 18px",
  borderRadius: 12,
  border: "1px solid rgba(139,124,255,0.5)",
  background: "#151F31",
  color: "#F4F7FF",
  fontWeight: 800,
  fontSize: 13,
  cursor: "pointer",
  marginBottom: 10,
};
