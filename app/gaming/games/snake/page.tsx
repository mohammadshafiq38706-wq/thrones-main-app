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
  restartGame,
  getLocalLeaderboard,
  WormSoundManager,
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
  status: "waiting" | "playing" | "completed" | "cancelled";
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

  // ===================================================
  // LOAD CURRENT USER
  // ===================================================

  useEffect(() => {

    let active = true;

    const loadUser = async () => {

      const { data, error } =
        await supabase.auth.getUser();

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

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {

        const id = session?.user?.id || null;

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

  // ===================================================
  // APPLY SKIN
  // ===================================================

  const applySkin = useCallback(
    (game: GameState, skinId: string) => {

      const skin =
        SKINS.find(item => item.id === skinId) ||
        SKINS[0];

      game.player.color = skin.color;

      game.player.eyeColor =
        skin.secondaryColor;

      game.player.trailColor =
        skin.trailColor;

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

    canvas.width =
      Math.floor(width * dpr);

    canvas.height =
      Math.floor(height * dpr);

    canvas.style.width =
      `${width}px`;

    canvas.style.height =
      `${height}px`;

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
            // Device may not support orientation lock.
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

    sound.setEnabled(soundEnabled);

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

    soundRef.current?.setEnabled(
      soundEnabled
    );

  }, [soundEnabled]);

  // ===================================================
  // WINDOW EVENTS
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
  // RESET GAME UI
  // ===================================================

  const resetGameUI = useCallback(() => {

    setScore(0);

    setElapsed(0);

    setLeaderboard([]);

    setActivePowers({
      speed: 0,
      shield: false,
      magnet: 0,
      double: 0,
    });

    setJoystickPosition({
      x: 0,
      y: 0,
    });

    joystickRef.current = {
      active: false,
      x: 0,
      y: 0,
      pointerId: -1,
    };

    lastFrameRef.current = 0;

    lastUIUpdateRef.current = 0;

  }, []);

  // ===================================================
  // START GAME
  // ===================================================

  const startGame = useCallback(
    async (roomBotsEnabled?: boolean) => {

      try {

        let botsEnabled = roomBotsEnabled;

        // For single-player, read the latest owner setting.
        if (botsEnabled === undefined) {

          const {
            data: botSettings,
            error: settingsError,
          } = await supabase
            .from("worm_game_settings")
            .select("ai_bots_enabled")
            .eq("setting_key", "snake_arena")
            .single();

          if (settingsError) {
            throw new Error(
              "Unable to load game settings."
            );
          }

          botsEnabled =
            botSettings.ai_bots_enabled;
        }

        const game = createGame("classic");

        applySkin(game, selectedSkin);

        
        if (botsEnabled === false) {
  game.bots = [];
  game.worms = [game.player];
}

        

        game.paused = false;

        game.gameOver = false;

        gameRef.current = game;

        resetGameUI();

        setStatus("playing");

        await enterFullscreen();

      } catch (error) {

        console.error(
          "Snake game start error:",
          error
        );

        alert(
          error instanceof Error
            ? error.message
            : "Unable to start game."
        );

      }

    },
    [
      applySkin,
      selectedSkin,
      soundEnabled,
      resetGameUI,
      enterFullscreen,
    ]
  );

  // ===================================================
  // LOAD ROOM PLAYERS
  // ===================================================

  const loadRoomPlayers = useCallback(
    async (roomId: string) => {

      const { data, error } =
        await supabase
          .from("worm_room_players")
          .select("*")
          .eq("room_id", roomId)
          .neq("player_status", "left")
          .order("joined_at", {
            ascending: true,
          });

      if (error) {

        console.error(
          "Room players error:",
          error
        );

        return;
      }

      setRoomPlayers(
        (data || []) as RoomPlayer[]
      );

    },
    []
  );

  // ===================================================
  // LOAD ROOM
  // ===================================================

  const loadRoom = useCallback(
    async (roomId: string) => {

      const { data, error } =
        await supabase
          .from("worm_rooms")
          .select("*")
          .eq("id", roomId)
          .single();

      if (error || !data) {

        console.error(
          "Room load error:",
          error
        );

        return;
      }

      const room = data as Room;

      setCurrentRoom(room);

      await loadRoomPlayers(roomId);

      if (
        room.status === "playing" &&
        !startingRoomRef.current
      ) {

        startingRoomRef.current = true;

        setGameMode("multiplayer");

        setLobbyVisible(false);

        setRoomMessage(
          "Multiplayer match started!"
        );

        await startGame(
          room.ai_bots_enabled
        );

      }

      if (
        room.status === "cancelled" ||
        room.status === "completed"
      ) {

        setRoomMessage(
          "This room is no longer active."
        );

      }

    },
    [loadRoomPlayers, startGame]
  );

  // ===================================================
  // REALTIME ROOM SUBSCRIPTION
  // ===================================================

  const subscribeToRoom = useCallback(
    (roomId: string) => {

      if (roomChannelRef.current) {

        supabase.removeChannel(
          roomChannelRef.current
        );

        roomChannelRef.current = null;

      }

      const channel = supabase
        .channel(`thrones-room-${roomId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "worm_rooms",
            filter: `id=eq.${roomId}`,
          },
          () => {

            if (roomRefreshRef.current) {
              clearTimeout(roomRefreshRef.current);
            }

            roomRefreshRef.current =
              setTimeout(() => {
                loadRoom(roomId);
              }, 150);

          }
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "worm_room_players",
            filter: `room_id=eq.${roomId}`,
          },
          () => {

            if (roomRefreshRef.current) {
              clearTimeout(roomRefreshRef.current);
            }

            roomRefreshRef.current =
              setTimeout(() => {
                loadRoomPlayers(roomId);
              }, 150);

          }
        )
        .subscribe();

      roomChannelRef.current = channel;

    },
    [loadRoom, loadRoomPlayers]
  );

  // ===================================================
  // CREATE MULTIPLAYER ROOM
  // ===================================================

  const createMultiplayerRoom = useCallback(
    async () => {

      if (!currentUserId) {

        setRoomError(
          "Please login before creating a room."
        );

        return;

      }

      setRoomLoading(true);

      setRoomError("");

      setRoomMessage("");

      try {

        const { data, error } =
          await supabase.rpc(
            "worm_create_room",
            {
              p_game_mode: "classic",
              p_min_players: 2,
              p_max_players: 10,
            }
          );

        if (error) throw error;

        if (!data?.success || !data.room_id) {

          throw new Error(
            "Room creation failed."
          );

        }

        setGameMode("multiplayer");

        setCurrentRoom(null);

        setLobbyVisible(true);

        setRoomMessage(
          `Room created: ${data.room_code}`
        );

        await loadRoom(data.room_id);

        subscribeToRoom(data.room_id);

      } catch (error) {

        console.error(
          "Create room error:",
          error
        );

        setRoomError(
          error instanceof Error
            ? error.message
            : "Unable to create room."
        );

      } finally {

        setRoomLoading(false);

      }

    },
    [
      currentUserId,
      loadRoom,
      subscribeToRoom,
    ]
  );

  // ===================================================
  // JOIN MULTIPLAYER ROOM
  // ===================================================

  const joinMultiplayerRoom = useCallback(async (roomId?: string) => {

      if (!currentUserId) {

        setRoomError(
          "Please login before joining a room."
        );

        return;

      }

      const code =
        roomCodeInput.trim().toUpperCase();

      if (!/^[A-F0-9]{6}$/.test(code)) {

        setRoomError(
          "Enter a valid 6-character room code."
        );

        return;

      }

      setRoomLoading(true);

      setRoomError("");

      setRoomMessage("");

      try {

        const { data, error } =
          await supabase.rpc(
            "worm_join_room",
            {
              p_room_code: code,
            }
          );

        if (error) throw error;

        if (!data?.success || !data.room_id) {

          throw new Error(
            "Unable to join this room."
          );

        }

        setGameMode("multiplayer");

        setLobbyVisible(true);

        setRoomMessage(
          `Joined room ${data.room_code}`
        );

        await loadRoom(data.room_id);

        subscribeToRoom(data.room_id);

        setRoomCodeInput("");

      } catch (error) {

        console.error(
          "Join room error:",
          error
        );

        setRoomError(
          error instanceof Error
            ? error.message
            : "Unable to join room."
        );

      } finally {

        setRoomLoading(false);

      }

    },
    [
      currentUserId,
      roomCodeInput,
      loadRoom,
      subscribeToRoom,
    ]
  );

  // ===================================================
  // PLAYER READY
  // ===================================================

  const handlePlayerReady = useCallback(
    async () => {

      if (!currentRoom) return;

      setRoomLoading(true);

      setRoomError("");

      try {

        const { error } =
          await supabase.rpc(
            "worm_set_player_ready",
            {
                            p_room_id: currentRoom.id,
            }
          );

        if (error) throw error;

        await loadRoom(currentRoom.id);

      } catch (error) {

        console.error(
          "Player ready error:",
          error
        );

        setRoomError(
          error instanceof Error
            ? error.message
            : "Unable to set ready status."
        );

      } finally {

        setRoomLoading(false);

      }

    },
    [currentRoom, loadRoom]
  );

  // ===================================================
  // LEAVE MULTIPLAYER ROOM
  // ===================================================

  const leaveMultiplayerRoom = useCallback(
    async () => {

      if (!currentRoom) return;

      setRoomLoading(true);

      try {

        const { error } =
          await supabase.rpc(
            "worm_leave_room",
            {
              p_room_id: currentRoom.id,
            }
          );

        if (error) throw error;

        if (roomChannelRef.current) {

          await supabase.removeChannel(
            roomChannelRef.current
          );

          roomChannelRef.current = null;

        }

        setCurrentRoom(null);

        setRoomPlayers([]);

        setLobbyVisible(false);

        setGameMode("single");

        setRoomMessage(
          "You left the multiplayer room."
        );

        startingRoomRef.current = false;

      } catch (error) {

        console.error(
          "Leave room error:",
          error
        );

        setRoomError(
          error instanceof Error
            ? error.message
            : "Unable to leave room."
        );

      } finally {

        setRoomLoading(false);

      }

    },
    [currentRoom]
  );

  // ===================================================
  // ROOM SUBSCRIPTION CLEANUP
  // ===================================================

  useEffect(() => {

    return () => {

      if (roomChannelRef.current) {

        supabase.removeChannel(
          roomChannelRef.current
        );

      }

      if (roomRefreshRef.current) {

        clearTimeout(
          roomRefreshRef.current
        );

      }

    };

  }, []);
  // ===================================================
  // GAME LOOP
  // ===================================================

  const gameLoop = useCallback(() => {

    const game = gameRef.current;

    const canvas = canvasRef.current;

    if (!game || !canvas) return;

    if (game.gameOver || game.paused) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    updateGame(game);

    renderGame(ctx, game);

    setScore(game.score);

    const powers = game.activePowers || [];

setActivePowers({
  speed: powers.includes("speed") ? 1 : 0,
  shield: powers.includes("shield"),
  magnet: powers.includes("magnet") ? 1 : 0,
  double: powers.includes("double") ? 1 : 0,
});

    if (game.score > highScore) {

      setHighScore(game.score);

      localStorage.setItem(
        HIGH_SCORE_KEY,
        String(game.score)
      );

    }

    if (game.gameOver) {

      setStatus("gameover");

      setLeaderboard(
        getLocalLeaderboard()
      );

      return;

    }

    animationRef.current =
      requestAnimationFrame(gameLoop);

  }, [highScore]);


  // ===================================================
  // START GAME LOOP
  // ===================================================

  const beginGameLoop = useCallback(() => {

    if (animationRef.current) {

      cancelAnimationFrame(
        animationRef.current
      );

    }

    animationRef.current =
      requestAnimationFrame(gameLoop);

  }, [gameLoop]);


  // ===================================================
  // PAUSE GAME
  // ===================================================

  const handlePause = useCallback(() => {

    const game = gameRef.current;

    if (!game || status !== "playing") return;

    pauseGame(game);

    setStatus("paused");

    if (animationRef.current) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }

  }, [status]);


  // ===================================================
  // RESUME GAME
  // ===================================================

  const handleResume = useCallback(() => {

    const game = gameRef.current;

    if (!game || status !== "paused") return;

    resumeGame(game);

    setStatus("playing");

    beginGameLoop();

  }, [status, beginGameLoop]);


  // ===================================================
  // RESTART GAME
  // ===================================================

  const handleRestart = useCallback(async () => {

    if (animationRef.current) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }

    if (boostIntervalRef.current) {

      clearInterval(
        boostIntervalRef.current
      );

      boostIntervalRef.current = null;

    }

    setActivePowers({
  speed: 0,
  shield: false,
  magnet: 0,
  double: 0,
});

    setScore(0);

    setElapsed(0);

    await startGame();

    beginGameLoop();

  }, [startGame, beginGameLoop]);


  // ===================================================
  // RETURN TO MENU
  // ===================================================

  const handleMainMenu = useCallback(() => {

    if (animationRef.current) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }

    if (boostIntervalRef.current) {

      clearInterval(
        boostIntervalRef.current
      );

      boostIntervalRef.current = null;

    }

    gameRef.current = null;

    setStatus("menu");

    setScore(0);

    setElapsed(0);

    setActivePowers({
  speed: 0,
  shield: false,
  magnet: 0,
  double: 0,
});

    exitFullscreen();

  }, [exitFullscreen]);


  // ===================================================
  // BOOST START
  // ===================================================
const boostIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const handleBoostStart = useCallback(() => {

    const game = gameRef.current;

    if (!game || status !== "playing") return;

    setWormBoost(game, true);

  }, [status]);


  // ===================================================
  // BOOST END
  // ===================================================

  const handleBoostEnd = useCallback(() => {

    const game = gameRef.current;

    if (!game) return;

    setWormBoost(game, false);

  }, []);


  // ===================================================
  // JOYSTICK CONTROL
  // ================================================== 
  const handleJoystickMove = useCallback((
    event: React.PointerEvent<HTMLDivElement>
  ) => {

    const rect =
      event.currentTarget.getBoundingClientRect();

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const x =
      event.clientX - rect.left - centerX;

    const y =
      event.clientY - rect.top - centerY;

    const distance =
      Math.sqrt(x * x + y * y);

    const maxDistance = 42;

    const limitedDistance =
      Math.min(distance, maxDistance);

    const angle = Math.atan2(y, x);

    const position = {
      x: Math.cos(angle) * limitedDistance,
      y: Math.sin(angle) * limitedDistance,
    };

    setJoystickPosition(position);

    const game = gameRef.current;

    if (game) {
      setTouchDirection(
        game,
        event.clientX,
        event.clientY
      );
    }

  }, []);


  const handleJoystickEnd = useCallback(() => {

    setJoystickPosition({
      x: 0,
      y: 0,
    });

  }, []);


  const updateActivePowers = useCallback(() => {

    const game = gameRef.current;

    if (!game) return;

    const powers: string[] = game.activePowers || [];

    setActivePowers({
      speed: powers.includes("speed") ? 1 : 0,
      shield: powers.includes("shield"),
      magnet: powers.includes("magnet") ? 1 : 0,
      double: powers.includes("double") ? 1 : 0,
    });

  }, []);


  
 
  // GAME CLEANUP
  // ===================================================

  useEffect(() => {

    return () => {

      if (animationRef.current) {
        cancelAnimationFrame(
          animationRef.current
        );
      }

      if (boostIntervalRef.current) {
        clearInterval(
          boostIntervalRef.current
        );
      }

    };

  }, []);


  // ===================================================
  // KEYBOARD CONTROLS
  // ===================================================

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

      // UP
      if (
        key === "arrowup" ||
        key === "w"
      ) {
        setPlayerDirection(
          game,
          game.player.x,
          game.player.y - 100
        );
      }

      // DOWN
      else if (
        key === "arrowdown" ||
        key === "s"
      ) {
        setPlayerDirection(
          game,
          game.player.x,
          game.player.y + 100
        );
      }

      // LEFT
      else if (
        key === "arrowleft" ||
        key === "a"
      ) {
        setPlayerDirection(
          game,
          game.player.x - 100,
          game.player.y
        );
      }

      // RIGHT
      else if (
        key === "arrowright" ||
        key === "d"
      ) {
        setPlayerDirection(
          game,
          game.player.x + 100,
          game.player.y
        );
      }

      // SPACE
      if (key === " ") {

        if (status === "playing") {
          handlePause();
        } else if (status === "paused") {
          handleResume();
        }

      }

      // ESCAPE
      if (
        key === "escape" &&
        status === "playing"
      ) {
        handlePause();
      }

    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );

    };

  }, [
    status,
    handlePause,
    handleResume,
  ]);


  // ===================================================
  // GAME TIMER
  // ===================================================

  useEffect(() => {

    if (status !== "playing") return;

    const timer = window.setInterval(() => {

      setElapsed(
        previous => previous + 1
      );

    }, 1000);

    return () => {
      window.clearInterval(timer);
    };

  }, [status]);

    
      
 
  // TIME FORMAT
  // ===================================================

  const formatTime = (seconds: number) => {

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return (
      `${String(minutes).padStart(2, "0")}:` +
      `${String(remainingSeconds).padStart(2, "0")}`
    );

  };
  // ===================================================
  // PART 3: MAIN UI
  // ===================================================

  return (

    <main className="min-h-screen bg-[#090D18] text-[#F4F7FF]">

      {/* =========================================
          TOP HEADER
      ========================================= */}

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#090D18]/95 px-4 py-3 backdrop-blur-xl">

        <button
          onClick={handleMainMenu}
          className="text-xl font-black tracking-wider text-[#63E6BE]"
        >
          THRONES
        </button>

        <div className="text-xs font-bold tracking-widest text-[#98A5BC]">
          SNAKE ARENA
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
        >
          {soundEnabled ? "🔊" : "🔇"}
        </button>

      </header>


      {/* =========================================
          ERROR AND MESSAGE
      ========================================= */}

      {roomError && (

        <div className="mx-4 mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">

          {roomError}

          <button
            onClick={() => setRoomError("")}
            className="float-right"
          >
            ✕
          </button>

        </div>

      )}

      {roomMessage && (

        <div className="mx-4 mt-4 rounded-xl border border-[#63E6BE]/20 bg-[#63E6BE]/10 p-3 text-sm text-[#63E6BE]">

          {roomMessage}

        </div>

      )}


      {/* =========================================
          GAME MENU
      ========================================= */}

      {status === "menu" && (

        <section className="mx-auto max-w-3xl space-y-6 px-4 py-8">

          <div className="rounded-3xl border border-[#8B7CFF]/30 bg-gradient-to-br from-[#151F31] to-[#090D18] p-7 text-center shadow-2xl">

            <div className="mb-3 text-6xl">
              🐍
            </div>

            <h1 className="text-4xl font-black tracking-wider">
              SNAKE
              <span className="text-[#63E6BE]"> ARENA</span>
            </h1>

            <p className="mt-3 text-sm text-[#98A5BC]">
              Play. Survive. Grow. Become the Champion.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">

              <div className="rounded-2xl bg-black/30 p-4">
                <p className="text-xs text-[#98A5BC]">
                  HIGH SCORE
                </p>

                <p className="mt-2 text-2xl font-black text-[#63E6BE]">
                  {highScore}
                </p>
              </div>

              <div className="rounded-2xl bg-black/30 p-4">
                <p className="text-xs text-[#98A5BC]">
                  BEST TIME
                </p>

                <p className="mt-2 text-2xl font-black text-[#8B7CFF]">
                  🏆
                </p>
              </div>

            </div>

          </div>


          {/* SKIN SELECTION */}

          <div className="rounded-2xl border border-white/10 bg-[#151F31] p-5">

            <h2 className="mb-4 text-lg font-bold">
              🎨 Choose Your Snake
            </h2>

            <div className="flex flex-wrap gap-3">

              {[
                "emerald",
                "purple",
                "blue",
                "gold",
                "red",
              ].map((skin) => (

                <button
                  key={skin}
                  onClick={() => setSelectedSkin(skin)}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold capitalize ${
                    selectedSkin === skin
                      ? "border-[#63E6BE] bg-[#63E6BE]/20 text-[#63E6BE]"
                      : "border-white/10 bg-black/20"
                  }`}
                >
                  {skin}
                </button>

              ))}

            </div>

          </div>


          {/* SINGLE PLAYER */}

          <button
            onClick={async () => {

              setGameMode("single");

              setLobbyVisible(false);

              await startGame();

              beginGameLoop();

            }}
            className="w-full rounded-2xl bg-[#63E6BE] p-5 text-lg font-black text-[#090D18] shadow-lg"
          >
            ▶ PLAY NOW
          </button>


          {/* MULTIPLAYER */}

          <div className="rounded-2xl border border-[#8B7CFF]/30 bg-[#151F31] p-5">

            <h2 className="text-xl font-black">
              🌐 MULTIPLAYER ARENA
            </h2>

            <p className="mt-2 text-sm text-[#98A5BC]">
              Create a room or join your friend's room.
            </p>

            <button
              onClick={() => {

                setGameMode("multiplayer");

                setLobbyVisible(true);

                setRoomError("");

              }}
              className="mt-5 w-full rounded-xl bg-[#8B7CFF] p-4 font-black text-white"
            >
              ENTER MULTIPLAYER LOBBY
            </button>

          </div>


          {/* LOCAL LEADERBOARD */}

          <div className="rounded-2xl border border-white/10 bg-[#151F31] p-5">

            <h2 className="mb-4 text-lg font-bold">
              🏆 LOCAL LEADERBOARD
            </h2>

            {leaderboard.length === 0 ? (

              <p className="text-sm text-[#98A5BC]">
                No scores yet. Play your first game!
              </p>

            ) : (

              leaderboard.map((item: any, index: number) => (

                <div
                  key={index}
                  className="flex items-center justify-between border-b border-white/5 py-3"
                >

                  <span>
                    #{index + 1}
                  </span>

                  <span>
                    {item.name || "Player"}
                  </span>

                  <span className="font-bold text-[#63E6BE]">
                    {item.score}
                  </span>

                </div>

              ))

            )}

          </div>

        </section>

      )}


      {/* =========================================
          MULTIPLAYER LOBBY
      ========================================= */}

      {lobbyVisible && (

        <section className="mx-auto max-w-2xl space-y-5 px-4 py-8">

          <div className="rounded-3xl border border-[#8B7CFF]/30 bg-[#151F31] p-6">

            <h1 className="text-2xl font-black">
              🌐 MULTIPLAYER LOBBY
            </h1>

            <p className="mt-2 text-sm text-[#98A5BC]">
              Play with other THRONES players.
            </p>


            {!currentRoom && (

              <div className="mt-6 space-y-4">

                <button
                  disabled={roomLoading}
                  onClick={createMultiplayerRoom}
                  className="w-full rounded-xl bg-[#63E6BE] p-4 font-black text-[#090D18] disabled:opacity-50"
                >
                  {roomLoading
                    ? "CREATING ROOM..."
                    : "＋ CREATE NEW ROOM"}
                </button>


                <div className="text-center text-xs text-[#98A5BC]">
                  OR JOIN WITH ROOM CODE
                </div>


                <input
                  id="worm-room-code"
                  type="text"
                  maxLength={6}
                  placeholder="ENTER 6-DIGIT CODE"
                  className="w-full rounded-xl border border-white/10 bg-black/30 p-4 text-center text-xl font-black uppercase tracking-[0.4em] outline-none focus:border-[#63E6BE]"
                  onChange={(event) => {
                    event.currentTarget.value =
                      event.currentTarget.value
                        .toUpperCase()
                        .replace(/[^A-F0-9]/g, "");
                  }}
                />


                <button
                  disabled={roomLoading}
                  onClick={() => {

                    const input =
                      document.getElementById(
                        "worm-room-code"
                      ) as HTMLInputElement | null;

                    if (!input?.value) {

                      setRoomError(
                        "Please enter a room code."
                      );

                      return;

                    }

                    joinMultiplayerRoom(input.value);

                  }}
                  className="w-full rounded-xl bg-[#8B7CFF] p-4 font-black text-white disabled:opacity-50"
                >
                  {roomLoading
                    ? "JOINING..."
                    : "JOIN ROOM"}
                </button>

              </div>

            )}


            {currentRoom && (

              <div className="mt-6 space-y-5">

                <div className="rounded-2xl border border-[#63E6BE]/30 bg-black/30 p-5 text-center">

                  <p className="text-xs text-[#98A5BC]">
                    YOUR ROOM CODE
                  </p>

                  <p className="mt-3 text-4xl font-black tracking-[0.3em] text-[#63E6BE]">
                    {currentRoom.room_code}
                  </p>

                  <p className="mt-3 text-xs text-[#98A5BC]">
                    Share this code with your friends.
                  </p>

                </div>


                <div className="flex items-center justify-between">

                  <h2 className="font-bold">
                    Players
                  </h2>

                  <span className="text-sm text-[#63E6BE]">
                    {roomPlayers.length} / {currentRoom.max_players}
                  </span>

                </div>


                {roomPlayers.map((player: any, index: number) => (

                  <div
                    key={player.id || index}
                    className="flex items-center justify-between rounded-xl bg-black/30 p-4"
                  >

                    <span className="text-sm">
                      Player {index + 1}
                    </span>

                    <span className="text-xs font-bold text-[#63E6BE]">
                      {player.player_status?.toUpperCase()}
                    </span>

                  </div>

                ))}


                <div className="rounded-xl bg-black/20 p-4 text-sm text-[#98A5BC]">

                  Room Status:

                  <span className="ml-2 font-bold text-[#63E6BE]">
                    {currentRoom.status.toUpperCase()}
                  </span>

                </div>


                {currentRoom.status === "waiting" && (

                  <button
                    disabled={roomLoading}
                    onClick={handlePlayerReady}
                    className="w-full rounded-xl bg-[#63E6BE] p-4 font-black text-[#090D18] disabled:opacity-50"
                  >
                    {roomLoading
                      ? "PLEASE WAIT..."
                      : "✓ I'M READY"}
                  </button>

                )}


                {currentRoom.status === "playing" && (

                  <div className="rounded-xl border border-[#63E6BE]/30 bg-[#63E6BE]/10 p-4 text-center font-bold text-[#63E6BE]">
                    MATCH STARTED
                  </div>

                )}


                <button
                  disabled={roomLoading}
                  onClick={leaveMultiplayerRoom}
                  className="w-full rounded-xl border border-red-500/30 bg-red-500/10 p-4 font-bold text-red-300"
                >
                  LEAVE ROOM
                </button>

              </div>

            )}

          </div>


          <button
            onClick={() => {

              setLobbyVisible(false);

              setGameMode("single");

            }}
            className="w-full rounded-xl border border-white/10 p-4 font-bold"
          >
            ← BACK TO GAME MENU
          </button>

        </section>

      )}


      {/* =========================================
          GAME SCREEN
      ========================================= */}

      {(status === "playing" ||
        status === "paused" ||
        status === "gameover") && (

        <section className="mx-auto max-w-5xl px-3 py-5">

          {/* GAME HUD */}

          <div className="mb-4 grid grid-cols-3 gap-2">

            <div className="rounded-xl bg-[#151F31] p-3 text-center">

              <p className="text-xs text-[#98A5BC]">
                SCORE
              </p>

              <p className="text-xl font-black text-[#63E6BE]">
                {score}
              </p>

            </div>


            <div className="rounded-xl bg-[#151F31] p-3 text-center">

              <p className="text-xs text-[#98A5BC]">
                BEST
              </p>

              <p className="text-xl font-black text-[#8B7CFF]">
                {highScore}
              </p>

            </div>


            <div className="rounded-xl bg-[#151F31] p-3 text-center">

              <p className="text-xs text-[#98A5BC]">
                TIME
              </p>

              <p className="text-xl font-black">
                {formatTime(elapsed)}
              </p>

            </div>

          </div>


          

          
            {/* CANVAS */}

          <div
            ref={containerRef}
            className="relative overflow-hidden rounded-2xl border border-[#63E6BE]/30 bg-black shadow-2xl"
          >
            <canvas
              ref={canvasRef}
              className="block h-auto w-full touch-none"
            />

            {/* GAME OVER / MAIN MENU */}
            {status === "gameover" && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-black/80 p-6">
                <h2 className="text-3xl font-black text-white">
                  GAME OVER
                </h2>

                <button
                  type="button"
                  onClick={() => {
                    setStatus("menu");
                  }}
                  className="rounded-xl bg-[#8B7CFF] px-6 py-3 font-bold text-white transition hover:opacity-90"
                >
                  MAIN MENU
                </button>
              </div>
            )}
          </div>


          


          {/* MOBILE CONTROLS */}

          {status === "playing" && (

            <div className="mt-6 flex items-center justify-between gap-5">
ref={containerRef}
            className="relative overflow-hidden rounded-2xl border border-[#63E6BE]/30 bg-black shadow-2xl"
          >

            <canvas
              ref={canvasRef}
              className="block h-auto w-full touch-none"
            />


            {/* PAUSE BUTTON */}

            {status === "playing" && (

              <button
                onClick={handlePause}
                className="absolute right-3 top-3 rounded-xl bg-black/60 px-4 py-2 font-bold text-white backdrop-blur"
              >
                Ⅱ
              </button>

            )}


            {/* PAUSED OVERLAY */}

            {status === "paused" && (

              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090D18]/90 p-5 text-center backdrop-blur">

                <h2 className="text-4xl font-black text-[#63E6BE]">
                  PAUSED
                </h2>

                <button
                  onClick={handleResume}
                  className="mt-6 w-full max-w-xs rounded-xl bg-[#63E6BE] p-4 font-black text-[#090D18]"
                >
                  ▶ RESUME
                </button>

                <button
                  onClick={handleRestart}
                  className="mt-3 w-full max-w-xs rounded-xl bg-[#8B7CFF] p-4 font-bold text-white"
                >
                  ↻ RESTART
                </button>

                <button
                  onClick={handleMainMenu}
                  className="mt-3 w-full max-w-xs rounded-xl border border-white/20 p-4 font-bold"
                >
                  MAIN MENU
                </button>

              </div>

            )}


            {/* GAME OVER OVERLAY */}

            {status === "gameover" && (

              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090D18]/95 p-5 text-center backdrop-blur">

                <div className="text-5xl">
                  🏆
                </div>

                <h2 className="mt-3 text-4xl font-black text-[#63E6BE]">
                  GAME OVER
                </h2>

                <p className="mt-4 text-sm text-[#98A5BC]">
                  YOUR SCORE
                </p>

                <p className="text-5xl font-black">
                  {score}
                </p>

                <button
                  onClick={handleRestart}
                  className="mt-6 w-full max-w-xs rounded-xl bg-[#63E6BE] p-4 font-black text-[#090D18]"
                >
                  ↻ PLAY AGAIN
                </button>

                <button
                  onClick={handleMainMenu}
                  className="mt-3 w-full max-w-xs rounded-xl border border-white/20 p-4 font-bold"
                >

              {/* JOYSTICK */}

              <div
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(
                    event.pointerId
                  );

                  handleJoystickMove(event);
                }}
                onPointerMove={handleJoystickMove}
                onPointerUp={handleJoystickEnd}
                onPointerCancel={handleJoystickEnd}
                className="relative h-32 w-32 shrink-0 touch-none rounded-full border-2 border-[#8B7CFF]/50 bg-[#151F31]"
              >

                <div
                  className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-[#8B7CFF] shadow-lg"
                  style={{
                    transform: `translate(calc(-50% + ${joystickPosition.x}px), calc(-50% + ${joystickPosition.y}px))`,
                  }}
                />

              </div>


              {/* BOOST */}

              <button
                onPointerDown={(event) => {
                  event.preventDefault();
                  handleBoostStart();
                }}
                onPointerUp={handleBoostEnd}
                onPointerLeave={handleBoostEnd}
                onPointerCancel={handleBoostEnd}
                className="h-24 w-24 touch-none rounded-full border-4 border-[#63E6BE]/50 bg-[#63E6BE] text-lg font-black text-[#090D18] shadow-xl"
              >
                BOOST
              </button>

            </div>

          )}

        </section>

      )}


      {/* =========================================
          FOOTER
      ========================================= */}

      <footer className="px-4 py-8 text-center text-xs text-[#98A5BC]">

        THRONES — BEYOND ENTERTAINMENT

        <p className="mt-2">
          CREATE YOUR WORLD
        </p>

      </footer>

    </main>

  );
}

// ============================================
// LIVE MULTIPLAYER SYNC
// ============================================
// ============================================
// CURRENT MULTIPLAYER ROOM
// ============================================

const [currentRoom, setCurrentRoom] = useState<{
  id: string;
} | null>(null);
const [remotePlayers, setRemotePlayers] =
  useState<any[]>([]);

const lastPositionSentRef = useRef(0);

const positionSyncRef = useRef<any>(null);

const remotePlayersRef = useRef<any[]>([]);
// ============================================
// MULTIPLAYER LIVE POSITION SYNC
// ============================================

useEffect(() => {

  if (!currentRoom || !user) return;

  const roomId = currentRoom.id;

  let active = true;

  const loadRemotePlayers = async () => {

    const { data, error } = await supabase
      .from("worm_room_player_states")
      .select("*")
      .eq("room_id", roomId);

    if (error) {
      console.error("Player state load:", error);
      return;
    }

    if (active) {
      setRemotePlayers(data || []);
      remotePlayersRef.current = data || [];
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

        setRemotePlayers((previous) => {

          const incoming =
            payload.new as any;

          const deleted =
            payload.old as any;

          let updated = [...previous];

          if (payload.eventType === "DELETE") {

            updated = updated.filter(
              (player) =>
                player.user_id !== deleted.user_id
            );

          } else {

            const index = updated.findIndex(
              (player) =>
              player.user_id === incoming.user_id
            );

            if (index >= 0) {
              updated[index] = incoming;
            } else {
              updated.push(incoming);
            }

          }

          remotePlayersRef.current = updated;

          return updated;

        });

      }
    )

    .subscribe();

  return () => {

    active = false;

    supabase.removeChannel(channel);

  };

}, [currentRoom, user]);
