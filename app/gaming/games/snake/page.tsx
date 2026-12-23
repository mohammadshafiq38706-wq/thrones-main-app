"use client";

// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER + SINGLE PLAYER
// MIDNIGHT ROYAL EDITION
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
  getLocalLeaderboard,
  WormSoundManager,
  applyWormSkin,
} from "./engine/game-engine";

import type {
  GameState,
  Worm,
} from "./engine/game-engine";

import "./snake.css";

// =====================================================
// TYPES
// =====================================================

type GameStatus =
  | "menu"
  | "playing"
  | "paused"
  | "gameover";

type GameMode =
  | "single"
  | "multiplayer";

type SkinOption = {
  id: string;
  name: string;
  color: string;
  secondaryColor: string;
  trailColor: string;
};

type Room = {
  id: string;
  room_code: string;
  host_id: string;
  game_mode: string;
  status:
    | "waiting"
    | "playing"
    | "completed"
    | "cancelled";
  min_players: number;
  max_players: number;
  ai_bots_enabled: boolean;
  created_at: string;
  started_at: string | null;
};

type RoomPlayer = {
  id: string;
  room_id: string;
  user_id: string;
  player_status:
    | "joined"
    | "ready"
    | "playing"
    | "finished"
    | "left";
  score: number;
  player_rank: number | null;
  joined_at: string;
};

type RemotePlayer = {
  id?: string;
  room_id: string;
  user_id: string;
  x: number;
  y: number;
  angle?: number;
  score?: number;
  updated_at?: string;
};

// =====================================================
// CONSTANTS
// =====================================================

const HIGH_SCORE_KEY =
  "thrones_worms_high_score";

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

  const lastUIUpdateRef =
    useRef<number>(0);

  const roomChannelRef =
    useRef<ReturnType<typeof supabase.channel> | null>(null);

  const roomRefreshRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const joystickRef = useRef({
    active: false,
    x: 0,
    y: 0,
    pointerId: -1,
  });

  const currentUserIdRef =
    useRef<string | null>(null);

  const startingRoomRef =
    useRef(false);

  const lastPositionSentRef =
    useRef(0);

  const positionSyncRef =
    useRef<ReturnType<typeof setInterval> | null>(null);

  const remotePlayersRef =
    useRef<RemotePlayer[]>([]);

  // ===================================================
  // GAME STATES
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
    useState<string[]>([]);

  const [joystickPosition, setJoystickPosition] =
    useState({
      x: 0,
      y: 0,
    });

  // ===================================================
  // MULTIPLAYER STATES
  // ===================================================

  const [gameMode, setGameMode] =
    useState<GameMode>("single");

  const [currentUserId, setCurrentUserId] =
    useState<string | null>(null);

  const [currentRoom, setCurrentRoom] =
    useState<Room | null>(null);

  const [roomPlayers, setRoomPlayers] =
    useState<RoomPlayer[]>([]);

  const [roomCodeInput, setRoomCodeInput] =
    useState("");

  const [roomLoading, setRoomLoading] =
    useState(false);

  const [roomError, setRoomError] =
    useState("");

  const [roomMessage, setRoomMessage] =
    useState("");

  const [lobbyVisible, setLobbyVisible] =
    useState(false);

  const [remotePlayers, setRemotePlayers] =
    useState<RemotePlayer[]>([]);

  // ===================================================
  // LOAD CURRENT USER
  // ===================================================

  useEffect(() => {

    let active = true;

    const loadUser = async () => {

      const {
        data,
        error,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {

        setCurrentUserId(null);

        currentUserIdRef.current = null;

        return;

      }

      setCurrentUserId(data.user.id);

      currentUserIdRef.current =
        data.user.id;

    };

    void loadUser();

    const {
      data: {
        subscription,
      },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {

        const id =
          session?.user?.id || null;

        setCurrentUserId(id);

        currentUserIdRef.current = id;

      }
    );

    return () => {

      active = false;

      subscription.unsubscribe();

    };

  }, []);

  // ===================================================
  // LOAD HIGH SCORE
  // ===================================================

  useEffect(() => {

    try {

      const saved =
        localStorage.getItem(HIGH_SCORE_KEY);

      if (saved) {

        setHighScore(
          Math.max(0, Number(saved) || 0)
        );

      }

    } catch {
      // Local storage unavailable.
    }

  }, []);
  // =========================================
  // PART 2 — ROOM SYSTEM + COMMON HELPERS
  // =========================================

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const showRoomMessage = (message: string) => {
    setRoomMessage(message);

    window.setTimeout(() => {
      setRoomMessage("");
    }, 3500);
  };

  const loadLeaderboard = () => {
    try {
      const saved = getLocalLeaderboard();
      setLeaderboard(Array.isArray(saved) ? saved : []);
    } catch (error) {
      console.error("Leaderboard load error:", error);
      setLeaderboard([]);
    }
  };

  const loadRoomPlayers = async (roomId: string) => {
    try {
      const { data, error } = await supabase
        .from("worm_room_players")
        .select("*")
        .eq("room_id", roomId)
        .neq("status", "left");

      if (error) throw error;

      setRoomPlayers(data || []);
    } catch (error) {
      console.error("Room players load error:", error);
    }
  };

  const loadRoom = async (roomId: string) => {
    try {
      const { data, error } = await supabase
        .from("worm_rooms")
        .select("*")
        .eq("id", roomId)
        .single();

      if (error) throw error;

      setCurrentRoom(data as Room);
      await loadRoomPlayers(roomId);

      return data as Room;
    } catch (error) {
      console.error("Room load error:", error);
      setRoomError(
        error instanceof Error
          ? error.message
          : "Unable to load room."
      );

      return null;
    }
  };

  const subscribeToRoom = (roomId: string) => {
    // Purana channel remove karo
    if (roomChannelRef.current) {
      supabase.removeChannel(roomChannelRef.current);
      roomChannelRef.current = null;
    }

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
        async () => {
          await loadRoomPlayers(roomId);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "worm_rooms",
          filter: `id=eq.${roomId}`,
        },
        async () => {
          await loadRoom(roomId);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("THRONES room connected:", roomId);
        }

        if (status === "CHANNEL_ERROR") {
          console.error("Room realtime connection failed.");
        }
      });

    roomChannelRef.current = channel;
  };

  // =========================================
  // CREATE MULTIPLAYER ROOM
  // =========================================

  const createMultiplayerRoom = async () => {
    if (!currentUserRef.current) {
      setRoomError("Please login before creating a room.");
      return;
    }

    try {
      setRoomLoading(true);
      setRoomError("");

      const { data, error } = await supabase.rpc(
        "worm_create_room",
        {
          p_game_mode: "classic",
          p_min_players: 2,
          p_max_players: 10,
        }
      );

      if (error) throw error;

      // RPC response can be a UUID or an object
      const roomId =
        typeof data === "string"
          ? data
          : data?.room_id || data?.id;

      if (!roomId) {
        throw new Error(
          "Room created, but room ID was not returned by the database."
        );
      }

      const room = await loadRoom(roomId);

      if (room) {
        subscribeToRoom(roomId);
        setLobbyVisible(true);
        showRoomMessage("Room created successfully!");
      }
    } catch (error) {
      console.error("Create room error:", error);

      setRoomError(
        error instanceof Error
          ? error.message
          : "Unable to create room."
      );
    } finally {
      setRoomLoading(false);
    }
  };

  // =========================================
  // JOIN MULTIPLAYER ROOM
  // =========================================

  const joinMultiplayerRoom = async (code?: string) => {
    if (!currentUserRef.current) {
      setRoomError("Please login before joining a room.");
      return;
    }

    const roomCode = (code ?? roomCodeInput).trim().toUpperCase();

    if (!roomCode) {
      setRoomError("Please enter a room code.");
      return;
    }

    try {
      setRoomLoading(true);
      setRoomError("");

      const { data, error } = await supabase.rpc(
        "worm_join_room",
        {
          p_room_code: roomCode,
        }
      );

      if (error) throw error;

      const roomId =
        typeof data === "string"
          ? data
          : data?.room_id || data?.id;

      if (!roomId) {
        throw new Error(
          "Room joined, but room ID was not returned by the database."
        );
      }

      const room = await loadRoom(roomId);

      if (room) {
        subscribeToRoom(roomId);
        setLobbyVisible(true);
        setRoomCodeInput(roomCode);
        showRoomMessage("You joined the room!");
      }
    } catch (error) {
      console.error("Join room error:", error);

      setRoomError(
        error instanceof Error
          ? error.message
          : "Unable to join room."
      );
    } finally {
      setRoomLoading(false);
    }
  };

  // =========================================
  // PLAYER READY
  // =========================================

  const setPlayerReady = async () => {
    if (!currentRoom) {
      setRoomError("No active room found.");
      return;
    }

    try {
      setRoomLoading(true);
      setRoomError("");

      const { error } = await supabase.rpc(
        "worm_set_player_ready",
        {
          p_room_id: currentRoom.id,
        }
      );

      if (error) throw error;

      await loadRoomPlayers(currentRoom.id);
      showRoomMessage("Ready status updated!");
    } catch (error) {
      console.error("Player ready error:", error);

      setRoomError(
        error instanceof Error
          ? error.message
          : "Unable to update ready status."
      );
    } finally {
      setRoomLoading(false);
    }
  };

  // =========================================
  // LEAVE MULTIPLAYER ROOM
  // =========================================

  const leaveMultiplayerRoom = async () => {
    if (!currentRoom) {
      setLobbyVisible(false);
      return;
    }

    try {
      setRoomLoading(true);

      const { error } = await supabase.rpc(
        "worm_leave_room",
        {
          p_room_id: currentRoom.id,
        }
      );

      if (error) throw error;

      if (roomChannelRef.current) {
        await supabase.removeChannel(roomChannelRef.current);
        roomChannelRef.current = null;
      }

      setCurrentRoom(null);
      setRoomPlayers([]);
      setRemotePlayers([]);
      remotePlayersRef.current = [];
      setLobbyVisible(false);

      showRoomMessage("You left the room.");
    } catch (error) {
      console.error("Leave room error:", error);

      setRoomError(
        error instanceof Error
          ? error.message
          : "Unable to leave room."
      );
    } finally {
      setRoomLoading(false);
    }
  };

  // =========================================
  // INITIAL HELPERS
  // =========================================

  useEffect(() => {
    loadLeaderboard();

    return () => {
      if (roomChannelRef.current) {
        supabase.removeChannel(roomChannelRef.current);
        roomChannelRef.current = null;
      }

      if (roomTimeoutRef.current) {
        window.clearTimeout(roomTimeoutRef.current);
      }

      if (positionSyncIntervalRef.current) {
        window.clearInterval(positionSyncIntervalRef.current);
      }
    };
  }, []);
  // =========================================
  // PART 3 — GAME INITIALIZATION
  // =========================================

  const startGame = async (mode: GameMode = "classic") => {
    try {
      setRoomError("");
      setStatus("playing");
      setScore(0);
      setElapsed(0);
      setActivePowers([]);

      const canvas = canvasRef.current;

      if (!canvas) {
        throw new Error("Game canvas not found.");
      }

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("Unable to initialize game canvas.");
      }

      // Previous game cleanup
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      // Load AI bot setting
      let botsEnabled = true;

      const { data: settings, error: settingsError } =
        await supabase
          .from("worm_game_settings")
          .select("ai_bots_enabled")
          .eq("setting_key", "snake_arena")
          .maybeSingle();

      if (settingsError) {
        console.warn("Game settings unavailable:", settingsError);
      } else if (settings) {
        botsEnabled = settings.ai_bots_enabled !== false;
      }

      // Create engine game
      const game = createGame(mode);

      // Respect admin AI bot setting
      if (!botsEnabled) {
        game.bots = [];
        game.worms = [game.player];
      }

      gameRef.current = game;

      // Reset game timing
      lastFrameRef.current = 0;
      uiUpdateRef.current = 0;

      // Initialize sound manager
      if (!soundRef.current) {
        soundRef.current = new WormSoundManager();
      }

      soundRef.current.setEnabled(soundEnabled);

      // Load local leaderboard
      loadLeaderboard();

      // Start timer
      setElapsed(0);

      showRoomMessage("Game started!");

      // Start animation
      const animate = (timestamp: number) => {
        const activeGame = gameRef.current;
        const activeCanvas = canvasRef.current;

        if (!activeGame || !activeCanvas) {
          animationRef.current = null;
          return;
        }

        if (statusRef.current !== "playing") {
          animationRef.current = null;
          return;
        }

        const context = activeCanvas.getContext("2d");

        if (!context) {
          animationRef.current = null;
          return;
        }

        // Update game engine
        updateGame(activeGame);

        // Render game
        renderGame(context, activeGame);

        // Update score and powers periodically
        if (timestamp - uiUpdateRef.current >= 100) {
          uiUpdateRef.current = timestamp;

          const currentScore = activeGame.score || 0;

          setScore(currentScore);

          setActivePowers(
            Array.isArray(activeGame.activePowers)
              ? [...activeGame.activePowers]
              : []
          );
        }

        // Continue animation
        animationRef.current = requestAnimationFrame(animate);
      };

      statusRef.current = "playing";
      animationRef.current = requestAnimationFrame(animate);

    } catch (error) {
      console.error("Start game error:", error);

      setStatus("menu");
      statusRef.current = "menu";

      setRoomError(
        error instanceof Error
          ? error.message
          : "Unable to start game."
      );
    }
  };

  // =========================================
  // GAME TIMER
  // =========================================

  useEffect(() => {
    if (status !== "playing") return;

    const timer = window.setInterval(() => {
      setElapsed((previous) => previous + 1);
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [status]);

  // =========================================
  // KEEP STATUS REF UPDATED
  // =========================================

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // =========================================
  // HIGH SCORE UPDATE
  // =========================================

  useEffect(() => {
    if (score <= highScore) return;

    setHighScore(score);

    try {
      localStorage.setItem(
        HIGH_SCORE_KEY,
        String(score)
      );
    } catch (error) {
      console.warn("Unable to save high score:", error);
    }
  }, [score, highScore]);
  // =========================================
  // PART 4 — GAME CONTROLS
  // =========================================

  const pauseCurrentGame = () => {
    const game = gameRef.current;

    if (!game || statusRef.current !== "playing") return;

    pauseGame(game);

    statusRef.current = "paused";
    setStatus("paused");
  };

  const resumeCurrentGame = () => {
    const game = gameRef.current;

    if (!game || statusRef.current !== "paused") return;

    resumeGame(game);

    statusRef.current = "playing";
    setStatus("playing");

    lastFrameRef.current = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    const animate = (timestamp: number) => {
      const activeGame = gameRef.current;
      const activeCanvas = canvasRef.current;

      if (!activeGame || !activeCanvas) return;

      if (statusRef.current !== "playing") {
        animationRef.current = null;
        return;
      }

      const context = activeCanvas.getContext("2d");

      if (!context) return;

      updateGame(activeGame);
      renderGame(context, activeGame);

      if (timestamp - uiUpdateRef.current >= 100) {
        uiUpdateRef.current = timestamp;

        setScore(activeGame.score || 0);

        setActivePowers(
          Array.isArray(activeGame.activePowers)
            ? [...activeGame.activePowers]
            : []
        );
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  const togglePause = () => {
    if (statusRef.current === "playing") {
      pauseCurrentGame();
    } else if (statusRef.current === "paused") {
      resumeCurrentGame();
    }
  };

  // =========================================
  // BOOST CONTROL
  // =========================================

  const handleBoostStart = () => {
    const game = gameRef.current;

    if (!game || statusRef.current !== "playing") return;

    setWormBoost(game, true);
  };

  const handleBoostEnd = () => {
    const game = gameRef.current;

    if (!game) return;

    setWormBoost(game, false);
  };

  // =========================================
  // JOYSTICK / TOUCH MOVEMENT
  // =========================================

  const moveWormToPointer = (
    event: PointerEvent<HTMLElement>
  ) => {
    const game = gameRef.current;

    if (!game || statusRef.current !== "playing") return;

    const player = game.player;

    if (!player) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const deltaX = pointerX - centerX;
    const deltaY = pointerY - centerY;

    if (Math.abs(deltaX) < 2 && Math.abs(deltaY) < 2) {
      return;
    }

    const angle = Math.atan2(deltaY, deltaX);

    const targetX =
      player.x + Math.cos(angle) * 300;

    const targetY =
      player.y + Math.sin(angle) * 300;

    setTouchDirection(
      game,
      targetX,
      targetY
    );

    setJoystick({
      x: Math.max(0, Math.min(100, (pointerX / rect.width) * 100)),
      y: Math.max(0, Math.min(100, (pointerY / rect.height) * 100)),
    });
  };

  const handleJoystickPointerDown = (
    event: PointerEvent<HTMLElement>
  ) => {
    if (statusRef.current !== "playing") return;

    event.currentTarget.setPointerCapture(event.pointerId);
    moveWormToPointer(event);
  };

  const handleJoystickPointerMove = (
    event: PointerEvent<HTMLElement>
  ) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }

    moveWormToPointer(event);
  };

  const handleJoystickPointerUp = (
    event: PointerEvent<HTMLElement>
  ) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    setJoystick({ x: 50, y: 50 });
  };

  // =========================================
  // KEYBOARD CONTROLS
  // =========================================

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const game = gameRef.current;

      if (!game || statusRef.current !== "playing") {
        if (event.code === "Escape" && statusRef.current === "playing") {
          pauseCurrentGame();
        }
        return;
      }

      const player = game.player;

      if (!player) return;

      let angle: number | null = null;

      switch (event.key.toLowerCase()) {
        case "arrowup":
        case "w":
          angle = -Math.PI / 2;
          break;

        case "arrowdown":
        case "s":
          angle = Math.PI / 2;
          break;

        case "arrowleft":
        case "a":
          angle = Math.PI;
          break;

        case "arrowright":
        case "d":
          angle = 0;
          break;

        case " ":
          event.preventDefault();
          setWormBoost(game, true);
          return;

        case "escape":
          pauseCurrentGame();
          return;

        default:
          return;
      }

      event.preventDefault();

      if (angle !== null) {
        setTouchDirection(
          game,
          player.x + Math.cos(angle) * 300,
          player.y + Math.sin(angle) * 300
        );
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        handleBoostEnd();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // =========================================
  // SOUND SETTINGS
  // =========================================

  const toggleSound = () => {
    setSoundEnabled((previous) => {
      const next = !previous;

      soundRef.current?.setEnabled(next);

      return next;
    });
  };

  // =========================================
  // FULLSCREEN
  // =========================================

  const toggleFullscreen = async () => {
    const container = gameContainerRef.current;

    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();

        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (orientation: string) => Promise<void>;
        };

        try {
          await orientation.lock?.("landscape");
        } catch {
          // Orientation lock is not supported on every device.
        }

        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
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
