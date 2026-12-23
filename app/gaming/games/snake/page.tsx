"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  PointerEvent as ReactPointerEvent,
} from "react";


import { supabase } from "../../../../lib/supabase.ts";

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
  saveLocalLeaderboard,
  applyWormSkin,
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
  | "classic"
  | "survival"
  | "multiplayer";

type SkinOption = {
  id: string;
  name: string;
  color: string;
  eyeColor: string;
  trailColor: string;
};

type Room = {
  id: string;
  room_code: string;
  host_user_id?: string;
  status?: string;
  max_players?: number;
};

type RoomPlayer = {
  room_id: string;
  user_id: string;
  status?: string;
  is_ready?: boolean;
  score?: number;
};

type RemotePlayer = {
  room_id: string;
  user_id: string;
  x: number;
  y: number;
  direction_x: number;
  direction_y: number;
  alive: boolean;
  updated_at: string;
};


// =====================================================
// CONSTANTS
// =====================================================

const HIGH_SCORE_KEY =
  "thrones_snake_high_score";

const SKINS: SkinOption[] = [
  {
    id: "royal",
    name: "Royal Purple",
    color: "#8B7CFF",
    eyeColor: "#FFFFFF",
    trailColor: "#B6A9FF",
  },
  {
    id: "emerald",
    name: "Emerald",
    color: "#63E6BE",
    eyeColor: "#FFFFFF",
    trailColor: "#A7F3D0",
  },
  {
    id: "sunset",
    name: "Sunset",
    color: "#FF8A65",
    eyeColor: "#FFFFFF",
    trailColor: "#FFC09F",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    color: "#38BDF8",
    eyeColor: "#FFFFFF",
    trailColor: "#7DD3FC",
  },
  {
    id: "gold",
    name: "Royal Gold",
    color: "#FACC15",
    eyeColor: "#FFFFFF",
    trailColor: "#FDE68A",
  },
];


// =====================================================
// MAIN COMPONENT
// =====================================================

export default function SnakeArenaPage() {

  // ===================================================
  // GAME REFS
  // ===================================================

  const canvasRef =
    useRef<HTMLCanvasElement | null>(null);

  const gameContainerRef =
    useRef<HTMLDivElement | null>(null);

  const gameRef =
    useRef<GameState | null>(null);

  const animationRef =
    useRef<number | null>(null);

  const lastFrameRef =
    useRef<number>(0);

  const uiUpdateRef =
    useRef<number>(0);

  const soundRef =
    useRef<WormSoundManager | null>(null);

  const statusRef =
    useRef<GameStatus>("menu");

  const currentUserRef =
    useRef<string | null>(null);

  const roomChannelRef =
    useRef<any>(null);

  const roomTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const positionSyncIntervalRef =
    useRef<ReturnType<typeof setInterval> | null>(null);

  const lastPositionSentRef =
    useRef<number>(0);

  const remotePlayersRef =
    useRef<RemotePlayer[]>([]);

  const joystickRef =
    useRef<HTMLDivElement | null>(null);

  const startingRoomRef =
    useRef<boolean>(false);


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

  const [fullscreen, setFullscreen] =
    useState(false);

  const [selectedSkin, setSelectedSkin] =
    useState("royal");

  const [leaderboard, setLeaderboard] =
    useState<any[]>([]);

  const [activePowers, setActivePowers] =
    useState<string[]>([]);


  // ===================================================
  // JOYSTICK STATE
  // ===================================================

  const [joystick, setJoystick] =
    useState({
      x: 50,
      y: 50,
      active: false,
    });


  // ===================================================
  // MULTIPLAYER STATES
  // ===================================================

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
  // AUTHENTICATION
  // ===================================================

  useEffect(() => {

    let mounted = true;

    const loadUser = async () => {

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!mounted) return;

      currentUserRef.current =
        user?.id ?? null;

    };

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {

        currentUserRef.current =
          session?.user?.id ?? null;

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

      const saved =
        localStorage.getItem(HIGH_SCORE_KEY);

      if (saved) {
        setHighScore(Number(saved) || 0);
      }

    } catch (error) {

      console.error(
        "High score load error:",
        error
      );

    }

  }, []);


  // ===================================================
  // KEEP STATUS REF UPDATED
  // ===================================================

  useEffect(() => {

    statusRef.current = status;

  }, [status]);


  // ===================================================
  // LOAD LOCAL LEADERBOARD
  // ===================================================

  useEffect(() => {

    try {

      setLeaderboard(
        getLocalLeaderboard() || []
      );

    } catch (error) {

      console.error(
        "Leaderboard load error:",
        error
      );

    }

  }, []);
  // =====================================================
  // FORMAT GAME TIME
  // =====================================================

  const formatTime = useCallback((seconds: number) => {

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return (
      `${String(minutes).padStart(2, "0")}:` +
      `${String(remainingSeconds).padStart(2, "0")}`
    );

  }, []);


  // =====================================================
  // ROOM MESSAGE
  // =====================================================

  const showRoomMessage = useCallback(
    (message: string) => {

      setRoomMessage(message);

      if (roomTimeoutRef.current) {
        clearTimeout(roomTimeoutRef.current);
      }

      roomTimeoutRef.current = setTimeout(() => {
        setRoomMessage("");
      }, 4000);

    },
    []
  );


  // =====================================================
  // LOAD LEADERBOARD
  // =====================================================

  const loadLeaderboard = useCallback(() => {

    try {

      const data = getLocalLeaderboard() || [];

      setLeaderboard(data);

    } catch (error) {

      console.error(
        "Leaderboard refresh error:",
        error
      );

    }

  }, []);


  // =====================================================
  // LOAD ROOM PLAYERS
  // =====================================================

  const loadRoomPlayers = useCallback(
    async (roomId: string) => {

      try {

        const { data, error } = await supabase
          .from("worm_room_players")
          .select("*")
          .eq("room_id", roomId)
          .neq("status", "left");

        if (error) throw error;

        setRoomPlayers(
          (data || []) as RoomPlayer[]
        );

      } catch (error) {

        console.error(
          "Room players load error:",
          error
        );

      }

    },
    []
  );


  // =====================================================
  // LOAD ROOM DETAILS
  // =====================================================

  const loadRoom = useCallback(
    async (roomId: string) => {

      try {

        const { data, error } = await supabase
          .from("worm_rooms")
          .select("*")
          .eq("id", roomId)
          .single();

        if (error) throw error;

        setCurrentRoom(data as Room);

        await loadRoomPlayers(roomId);

      } catch (error) {

        console.error(
          "Room load error:",
          error
        );

        setRoomError(
          error instanceof Error
            ? error.message
            : "Unable to load room."
        );

      }

    },
    [loadRoomPlayers]
  );


  // =====================================================
  // SUBSCRIBE TO ROOM CHANGES
  // =====================================================

  const subscribeToRoom = useCallback(
    (roomId: string) => {

      if (roomChannelRef.current) {

        void supabase.removeChannel(
          roomChannelRef.current
        );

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

        .subscribe((state) => {

          if (state === "SUBSCRIBED") {

            showRoomMessage(
              "Connected to multiplayer room."
            );

          }

        });

      roomChannelRef.current = channel;

    },
    [
      loadRoom,
      loadRoomPlayers,
      showRoomMessage,
    ]
  );


  // =====================================================
  // CREATE MULTIPLAYER ROOM
  // =====================================================

  const createMultiplayerRoom = useCallback(
    async () => {

      if (!currentUserRef.current) {

        setRoomError(
          "Please login before creating a room."
        );

        return;

      }

      setRoomLoading(true);
      setRoomError("");

      try {

        const { data, error } = await supabase
          .rpc("worm_create_room", {
            p_game_mode: "classic",
            p_min_players: 2,
            p_max_players: 10,
          });

        if (error) throw error;

        const result = Array.isArray(data)
          ? data[0]
          : data;

        const roomId =
          result?.room_id ||
          result?.id;

        if (!roomId) {

          throw new Error(
            "Room created but room ID was not returned."
          );

        }

        await loadRoom(roomId);

        subscribeToRoom(roomId);

        setLobbyVisible(true);

        showRoomMessage(
          `Room created successfully.`
        );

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
      loadRoom,
      subscribeToRoom,
      showRoomMessage,
    ]
  );


  // =====================================================
  // JOIN MULTIPLAYER ROOM
  // =====================================================

  const joinMultiplayerRoom = useCallback(
    async (code?: string) => {

      if (!currentUserRef.current) {

        setRoomError(
          "Please login before joining a room."
        );

        return;

      }

      const roomCode = (
        code ?? roomCodeInput
      ).trim().toUpperCase();

      if (!roomCode) {

        setRoomError(
          "Enter a valid room code."
        );

        return;

      }

      setRoomLoading(true);
      setRoomError("");

      try {

        const { data, error } = await supabase
          .rpc("worm_join_room", {
            p_room_code: roomCode,
          });

        if (error) throw error;

        const result = Array.isArray(data)
          ? data[0]
          : data;

        const roomId =
          result?.room_id ||
          result?.id;

        if (!roomId) {

          throw new Error(
            "Joined room but room ID was not returned."
          );

        }

        await loadRoom(roomId);

        subscribeToRoom(roomId);

        setLobbyVisible(true);

        setRoomCodeInput("");

        showRoomMessage(
          "Successfully joined room."
        );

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
      roomCodeInput,
      loadRoom,
      subscribeToRoom,
      showRoomMessage,
    ]
  );


  // =====================================================
  // PLAYER READY
  // =====================================================

  const setPlayerReady = useCallback(
    async () => {

      if (!currentRoom) {

        setRoomError(
          "Join a room first."
        );

        return;

      }

      setRoomLoading(true);
      setRoomError("");

      try {

        const { error } = await supabase
          .rpc("worm_set_player_ready", {
            p_room_id: currentRoom.id,
          });

        if (error) throw error;

        await loadRoomPlayers(currentRoom.id);

        showRoomMessage(
          "Your ready status has been updated."
        );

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
    [
      currentRoom,
      loadRoomPlayers,
      showRoomMessage,
    ]
  );


  // =====================================================
  // LEAVE MULTIPLAYER ROOM
  // =====================================================

  const leaveMultiplayerRoom = useCallback(
    async () => {

      if (!currentRoom) return;

      setRoomLoading(true);

      try {

        const { error } = await supabase
          .rpc("worm_leave_room", {
            p_room_id: currentRoom.id,
          });

        if (error) throw error;

        if (roomChannelRef.current) {

          await supabase.removeChannel(
            roomChannelRef.current
          );

          roomChannelRef.current = null;

        }

        setCurrentRoom(null);
        setRoomPlayers([]);
        setRemotePlayers([]);

        remotePlayersRef.current = [];

        setLobbyVisible(false);

        showRoomMessage(
          "You left the room."
        );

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
    [
      currentRoom,
      showRoomMessage,
    ]
  );


  // =====================================================
  // ROOM CLEANUP
  // =====================================================

  useEffect(() => {

    return () => {

      if (roomChannelRef.current) {

        void supabase.removeChannel(
          roomChannelRef.current
        );

      }

      if (roomTimeoutRef.current) {

        clearTimeout(
          roomTimeoutRef.current
        );

      }

      if (positionSyncIntervalRef.current) {

        clearInterval(
          positionSyncIntervalRef.current
        );

      }

    };

  }, []);
  // =====================================================
  // START GAME
  // =====================================================

  const startGame = useCallback(
    async (mode: GameMode = "classic") => {

      if (statusRef.current === "playing") {
        return;
      }

      if (animationRef.current !== null) {

        cancelAnimationFrame(
          animationRef.current
        );

        animationRef.current = null;

      }

      setRoomError("");

      try {

        // -----------------------------------------------
        // MOUNT GAME CANVAS BEFORE ACCESSING IT
        // -----------------------------------------------

        setStatus("playing");
        statusRef.current = "playing";

        await new Promise<void>((resolve) => {

          requestAnimationFrame(() => {
            resolve();
          });

        });

        const canvas = canvasRef.current;

        if (!canvas) {

          throw new Error(
            "Game canvas not found. Please try again."
          );

        }

        const context = canvas.getContext("2d");

        if (!context) {

          throw new Error(
            "Unable to initialize game canvas."
          );

        }


        // -----------------------------------------------
        // LOAD AI BOT SETTING
        // -----------------------------------------------

        let aiBotsEnabled = true;

        try {

          const { data, error } = await supabase
            .from("worm_game_settings")
            .select("ai_bots_enabled")
            .eq("setting_key", "snake_arena")
            .maybeSingle();

          if (!error && data) {

            aiBotsEnabled =
              data.ai_bots_enabled !== false;

          }

        } catch (error) {

          console.warn(
            "AI settings unavailable. Using default bots.",
            error
          );

        }


        // -----------------------------------------------
        // CREATE GAME
        // -----------------------------------------------

        const game = createGame(mode);

        if (!aiBotsEnabled) {

          game.bots = [];

          game.worms = [
            game.player,
          ];

        }

        gameRef.current = game;


        // -----------------------------------------------
        // APPLY SELECTED SKIN
        // -----------------------------------------------

        const skin = SKINS.find(
          (item) => item.id === selectedSkin
        ) || SKINS[0];

        applyWormSkin(
          game.player,
          {
            color: skin.color,
            eyeColor: skin.eyeColor,
            trailColor: skin.trailColor,
          }
        );


        // -----------------------------------------------
        // INITIALIZE SOUND
        // -----------------------------------------------

        if (soundRef.current) {

          soundRef.current.dispose();

          soundRef.current = null;

        }

        soundRef.current =
          new WormSoundManager();

        soundRef.current.setEnabled(
          soundEnabled
        );


        // -----------------------------------------------
        // RESET GAME UI
        // -----------------------------------------------

        setScore(0);

        setElapsed(0);

        setActivePowers([]);

        setRemotePlayers([]);

        remotePlayersRef.current = [];

        lastFrameRef.current = 0;

        uiUpdateRef.current = 0;


        // -----------------------------------------------
        // INITIAL CANVAS SIZE
        // -----------------------------------------------

        const resizeCanvas = () => {

          const activeCanvas = canvasRef.current;

          const container =
            gameContainerRef.current;

          if (!activeCanvas || !container) {
            return;
          }

          const rect =
            container.getBoundingClientRect();

          const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
          );

          activeCanvas.width =
            Math.max(1, Math.floor(rect.width * dpr));

          activeCanvas.height =
            Math.max(1, Math.floor(rect.height * dpr));

          activeCanvas.style.width =
            `${rect.width}px`;

          activeCanvas.style.height =
            `${rect.height}px`;

          const activeContext =
            activeCanvas.getContext("2d");

          if (activeContext) {

            activeContext.setTransform(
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


        // -----------------------------------------------
        // RESIZE OBSERVER
        // -----------------------------------------------

        const resizeObserver =
          new ResizeObserver(() => {

            resizeCanvas();

          });

        if (gameContainerRef.current) {

          resizeObserver.observe(
            gameContainerRef.current
          );

        }


        // -----------------------------------------------
        // MAIN GAME LOOP
        // -----------------------------------------------

        let running = true;

        const gameLoop = (timestamp: number) => {

          if (!running) return;

          if (
            statusRef.current !== "playing"
          ) {

            running = false;

            return;

          }

          const activeGame = gameRef.current;

          const activeCanvas = canvasRef.current;

          if (!activeGame || !activeCanvas) {

            running = false;

            return;

          }

          const ctx =
            activeCanvas.getContext("2d");

          if (!ctx) {

            running = false;

            return;

          }


          // ---------------------------------------------
          // UPDATE GAME WORLD
          // ---------------------------------------------

          updateGame(activeGame);


          // ---------------------------------------------
          // RENDER GAME WORLD
          // ---------------------------------------------

          renderGame(
            ctx,
            activeGame
          );


          // ---------------------------------------------
          // RENDER MULTIPLAYER PLAYERS
          // ---------------------------------------------

          renderRemotePlayers(
            ctx,
            activeGame
          );


          // ---------------------------------------------
          // UPDATE SCORE AND POWERS
          // ---------------------------------------------

          if (
            timestamp - uiUpdateRef.current > 100
          ) {

            uiUpdateRef.current = timestamp;

            setScore(
              activeGame.score
            );

            setActivePowers(
              [...activeGame.activePowers]
            );

          }


          // ---------------------------------------------
          // NEXT FRAME
          // ---------------------------------------------

          lastFrameRef.current = timestamp;

          animationRef.current =
            requestAnimationFrame(gameLoop);

        };


        animationRef.current =
          requestAnimationFrame(gameLoop);


        // -----------------------------------------------
        // STORE RESIZE CLEANUP
        // -----------------------------------------------

        const cleanupResize = () => {

          resizeObserver.disconnect();

        };

        // Store cleanup on the component's window event.
        // The observer is also disconnected on unmount.

        window.addEventListener(
          "beforeunload",
          cleanupResize,
          { once: true }
        );


      } catch (error) {

        console.error(
          "Start game error:",
          error
        );

        setStatus("menu");

        statusRef.current = "menu";

        if (animationRef.current !== null) {

          cancelAnimationFrame(
            animationRef.current
          );

          animationRef.current = null;

        }

        setRoomError(
          error instanceof Error
            ? error.message
            : "Unable to start game."
        );

      }

    },
    [
      selectedSkin,
      soundEnabled,
    ]
  );


  // =====================================================
  // GAME TIMER
  // =====================================================

  useEffect(() => {

    if (status !== "playing") {
      return;
    }

    const timer = setInterval(() => {

      setElapsed((previous) => previous + 1);

    }, 1000);

    return () => {

      clearInterval(timer);

    };

  }, [status]);


  // =====================================================
  // HIGH SCORE TRACKING
  // =====================================================

  useEffect(() => {

    if (score <= highScore) {
      return;
    }

    setHighScore(score);

    try {

      localStorage.setItem(
        HIGH_SCORE_KEY,
        String(score)
      );

    } catch (error) {

      console.error(
        "High score save error:",
        error
      );

    }

  }, [score, highScore]);
  // =====================================================
  // PAUSE GAME
  // =====================================================

  const pauseCurrentGame = useCallback(() => {

    const game = gameRef.current;

    if (!game || statusRef.current !== "playing") {
      return;
    }

    pauseGame(game);

    setStatus("paused");
    statusRef.current = "paused";

    if (animationRef.current !== null) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }

  }, []);


  // =====================================================
  // RESUME GAME
  // =====================================================

  const resumeCurrentGame = useCallback(() => {

    const game = gameRef.current;

    if (!game || statusRef.current !== "paused") {
      return;
    }

    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    resumeGame(game);

    setStatus("playing");
    statusRef.current = "playing";

    let running = true;

    const gameLoop = (timestamp: number) => {

      if (!running) return;

      if (statusRef.current !== "playing") {

        running = false;

        return;

      }

      const activeGame = gameRef.current;

      const activeCanvas = canvasRef.current;

      if (!activeGame || !activeCanvas) {

        running = false;

        return;

      }

      const context =
        activeCanvas.getContext("2d");

      if (!context) {

        running = false;

        return;

      }

      updateGame(activeGame);

      renderGame(
        context,
        activeGame
      );

      renderRemotePlayers(
        context,
        activeGame
      );

      if (
        timestamp - uiUpdateRef.current > 100
      ) {

        uiUpdateRef.current = timestamp;

        setScore(activeGame.score);

        setActivePowers(
          [...activeGame.activePowers]
        );

      }

      animationRef.current =
        requestAnimationFrame(gameLoop);

    };

    animationRef.current =
      requestAnimationFrame(gameLoop);

  }, []);


  // =====================================================
  // TOGGLE PAUSE
  // =====================================================

  const togglePause = useCallback(() => {

    if (statusRef.current === "playing") {

      pauseCurrentGame();

      return;

    }

    if (statusRef.current === "paused") {

      resumeCurrentGame();

    }

  }, [
    pauseCurrentGame,
    resumeCurrentGame,
  ]);


  // =====================================================
  // BOOST ON
  // =====================================================

  const startBoost = useCallback(() => {

    const game = gameRef.current;

    if (
      !game ||
      statusRef.current !== "playing"
    ) {
      return;
    }

    setWormBoost(
      game,
      true
    );

    soundRef.current?.boost();

  }, []);


  // =====================================================
  // BOOST OFF
  // =====================================================

  const stopBoost = useCallback(() => {

    const game = gameRef.current;

    if (!game) return;

    setWormBoost(
      game,
      false
    );

  }, []);


  // =====================================================
  // JOYSTICK MOVEMENT
  // =====================================================

  const moveJoystick = useCallback(
    (
      clientX: number,
      clientY: number
    ) => {

      const game = gameRef.current;

      const joystickElement =
        joystickRef.current;

      if (
        !game ||
        !joystickElement ||
        statusRef.current !== "playing"
      ) {
        return;
      }

      const rect =
        joystickElement.getBoundingClientRect();

      const centerX =
        rect.left + rect.width / 2;

      const centerY =
        rect.top + rect.height / 2;

      let dx = clientX - centerX;

      let dy = clientY - centerY;

      const distance =
        Math.sqrt(dx * dx + dy * dy);

      const maxDistance =
        rect.width * 0.35;

      if (distance > maxDistance) {

        const scale =
          maxDistance / distance;

        dx *= scale;

        dy *= scale;

      }

      const angle =
        Math.atan2(dy, dx);

      const player = game.player;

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
        x: 50 + (dx / maxDistance) * 35,
        y: 50 + (dy / maxDistance) * 35,
        active: true,
      });

    },
    []
  );


  // =====================================================
  // JOYSTICK POINTER DOWN
  // =====================================================

  const handleJoystickPointerDown =
    useCallback(
      (event: ReactPointerEvent<HTMLDivElement>) => {

        event.preventDefault();

        event.currentTarget.setPointerCapture(
          event.pointerId
        );

        moveJoystick(
          event.clientX,
          event.clientY
        );

      },
      [moveJoystick]
    );


  // =====================================================
  // JOYSTICK POINTER MOVE
  // =====================================================

  const handleJoystickPointerMove =
    useCallback(
      (event: ReactPointerEvent<HTMLDivElement>) => {

        if (!event.buttons) return;

        event.preventDefault();

        moveJoystick(
          event.clientX,
          event.clientY
        );

      },
      [moveJoystick]
    );


  // =====================================================
  // JOYSTICK POINTER UP
  // =====================================================

  const handleJoystickPointerUp =
    useCallback(() => {

      setJoystick({
        x: 50,
        y: 50,
        active: false,
      });

    }, []);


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

      // Avoid controlling the game while typing.
      const target = event.target as HTMLElement | null;

      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (
        key === "escape" &&
        statusRef.current === "playing"
      ) {

        event.preventDefault();

        pauseCurrentGame();

        return;

      }

      if (
        key === " " &&
        (
          statusRef.current === "playing" ||
          statusRef.current === "paused"
        )
      ) {

        event.preventDefault();

        togglePause();

        return;

      }

      if (statusRef.current !== "playing") {
        return;
      }

      const player = game.player;

      const distance = 300;

      let targetX = player.x;

      let targetY = player.y;

      switch (key) {

        case "arrowup":
        case "w":

          event.preventDefault();

          targetY -= distance;

          break;

        case "arrowdown":
        case "s":

          event.preventDefault();

          targetY += distance;

          break;

        case "arrowleft":
        case "a":

          event.preventDefault();

          targetX -= distance;

          break;

        case "arrowright":
        case "d":

          event.preventDefault();

          targetX += distance;

          break;

        case "shift":

          startBoost();

          return;

        default:

          return;

      }

      setPlayerDirection(
        game,
        targetX,
        targetY
      );

    };


    const handleKeyUp = (
      event: KeyboardEvent
    ) => {

      if (
        event.key.toLowerCase() === "shift"
      ) {

        stopBoost();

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
    pauseCurrentGame,
    togglePause,
    startBoost,
    stopBoost,
  ]);


  // =====================================================
  // SOUND TOGGLE
  // =====================================================

  const toggleSound = useCallback(() => {

    setSoundEnabled((previous) => {

      const next = !previous;

      soundRef.current?.setEnabled(next);

      return next;

    });

  }, []);


  // =====================================================
  // FULLSCREEN
  // =====================================================

  const toggleFullscreen = useCallback(
    async () => {

      const container =
        gameContainerRef.current;

      if (!container) return;

      try {

        if (!document.fullscreenElement) {

          await container.requestFullscreen();

          setFullscreen(true);

          try {

            const orientation =
              screen.orientation as ScreenOrientation & {
                lock?: (
                  orientation: string
                ) => Promise<void>;
              };

            await orientation.lock?.("landscape");

          } catch {
            // Orientation locking is not supported
            // on every browser or device.
          }

        } else {

          await document.exitFullscreen();

          setFullscreen(false);

          try {

            screen.orientation.unlock();

          } catch {
            // Ignore unsupported orientation unlock.
          }

        }

      } catch (error) {

        console.error(
          "Fullscreen error:",
          error
        );

      }

    },
    []
  );


  // =====================================================
  // TRACK FULLSCREEN CHANGES
  // =====================================================

  useEffect(() => {

    const handleFullscreenChange = () => {

      setFullscreen(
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
  // =====================================================
  // APPLY SELECTED WORM SKIN
  // =====================================================

  const applySelectedSkin = useCallback(() => {

    const game = gameRef.current;

    if (!game) return;

    const skin =
      SKINS.find(
        (item) => item.id === selectedSkin
      ) || SKINS[0];

    applyWormSkin(
      game.player,
      {
        color: skin.color,
        eyeColor: skin.eyeColor,
        trailColor: skin.trailColor,
      }
    );

  }, [selectedSkin]);


  // =====================================================
  // SELECT WORM SKIN
  // =====================================================

  const selectWormSkin = useCallback(
    (skinId: string) => {

      const skin = SKINS.find(
        (item) => item.id === skinId
      );

      if (!skin) return;

      setSelectedSkin(skinId);

      const game = gameRef.current;

      if (game) {

        applyWormSkin(
          game.player,
          {
            color: skin.color,
            eyeColor: skin.eyeColor,
            trailColor: skin.trailColor,
          }
        );

      }

    },
    []
  );


  // =====================================================
  // FINISH GAME
  // =====================================================

  const finishGame = useCallback(() => {

    const game = gameRef.current;

    if (!game) return;

    if (
      statusRef.current === "gameover"
    ) {
      return;
    }

    if (!game.gameOver) return;

    // Stop animation.
    if (animationRef.current !== null) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }

    // Stop boost.
    setWormBoost(
      game,
      false
    );

    // Play game-over sound.
    soundRef.current?.gameOver();

    // Save local leaderboard.
    try {

      saveLocalLeaderboard(
        game.score
      );

    } catch (error) {

      console.error(
        "Leaderboard save error:",
        error
      );

    }

    // Update score.
    setScore(game.score);

    // Update high score.
    setHighScore((previous) => {

      const next = Math.max(
        previous,
        game.score
      );

      try {

        localStorage.setItem(
          HIGH_SCORE_KEY,
          String(next)
        );

      } catch (error) {

        console.error(
          "High score save error:",
          error
        );

      }

      return next;

    });

    // Update status.
    setStatus("gameover");

    statusRef.current = "gameover";

    // Refresh leaderboard.
    loadLeaderboard();

  }, [loadLeaderboard]);


  // =====================================================
  // WATCH GAME OVER
  // =====================================================

  useEffect(() => {

    const checker = setInterval(() => {

      const game = gameRef.current;

      if (
        game &&
        game.gameOver &&
        statusRef.current === "playing"
      ) {

        finishGame();

      }

    }, 100);

    return () => {

      clearInterval(checker);

    };

  }, [finishGame]);


  // =====================================================
  // RESTART GAME
  // =====================================================

  const handleRestartGame = useCallback(() => {

    const game = gameRef.current;

    if (!game) return;

    const canvas = canvasRef.current;

    if (!canvas) {

      setRoomError(
        "Game canvas not found."
      );

      return;

    }

    const ctx = canvas.getContext("2d");

    if (!ctx) return;


    // Stop previous animation.
    if (animationRef.current !== null) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }


    // Restart existing engine state.
    restartGame(game);


    // Reapply selected skin.
    const skin =
      SKINS.find(
        (item) => item.id === selectedSkin
      ) || SKINS[0];

    applyWormSkin(
      game.player,
      {
        color: skin.color,
        eyeColor: skin.eyeColor,
        trailColor: skin.trailColor,
      }
    );


    // Reset UI.
    setScore(0);

    setElapsed(0);

    setActivePowers([]);

    setRemotePlayers([]);

    remotePlayersRef.current = [];

    setStatus("playing");

    statusRef.current = "playing";


    // Restart sound.
    soundRef.current?.setEnabled(
      soundEnabled
    );


    // Start animation again.
    const gameLoop = (timestamp: number) => {

      if (
        statusRef.current !== "playing"
      ) {
        return;
      }

      const activeGame = gameRef.current;

      const activeCanvas = canvasRef.current;

      if (!activeGame || !activeCanvas) {
        return;
      }

      const context =
        activeCanvas.getContext("2d");

      if (!context) return;

      updateGame(activeGame);

      renderGame(
        context,
        activeGame
      );

      renderRemotePlayers(
        context,
        activeGame
      );

      if (
        timestamp - uiUpdateRef.current > 100
      ) {

        uiUpdateRef.current = timestamp;

        setScore(activeGame.score);

        setActivePowers(
          [...activeGame.activePowers]
        );

      }

      animationRef.current =
        requestAnimationFrame(gameLoop);

    };

    animationRef.current =
      requestAnimationFrame(gameLoop);

  }, [
    selectedSkin,
    soundEnabled,
  ]);


  // =====================================================
  // RETURN TO MAIN MENU
  // =====================================================

  const returnToGameMenu = useCallback(() => {

    if (animationRef.current !== null) {

      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;

    }

    const game = gameRef.current;

    if (game) {

      setWormBoost(
        game,
        false
      );

    }

    setStatus("menu");

    statusRef.current = "menu";

    setScore(0);

    setElapsed(0);

    setActivePowers([]);

    setJoystick({
      x: 50,
      y: 50,
      active: false,
    });

  }, []);


  // =====================================================
  // REFRESH LEADERBOARD
  // =====================================================

  const refreshLeaderboard = useCallback(() => {

    loadLeaderboard();

  }, [loadLeaderboard]);


  // =====================================================
  // SOUND MANAGER CLEANUP
  // =====================================================

  useEffect(() => {

    return () => {

      if (soundRef.current) {

        soundRef.current.dispose();

        soundRef.current = null;

      }

      if (animationRef.current !== null) {

        cancelAnimationFrame(
          animationRef.current
        );

        animationRef.current = null;

      }

    };

  }, []);
  // =====================================================
  // PUBLISH MY PLAYER POSITION
  // =====================================================

  const publishMyPosition = useCallback(
    async (roomId: string) => {

      const game = gameRef.current;

      const userId = currentUserRef.current;

      if (
        !game ||
        !userId ||
        !game.player
      ) {
        return;
      }

      const now = Date.now();

      // Prevent excessive database writes.
      if (
        now - lastPositionSentRef.current < 250
      ) {
        return;
      }

      lastPositionSentRef.current = now;

      const player = game.player;

      const payload = {
        x: player.x,
        y: player.y,

        direction_x: Math.cos(player.angle),
        direction_y: Math.sin(player.angle),

        alive: player.alive,

        updated_at: new Date().toISOString(),
      };

      try {

        // Check whether this player already has
        // a position record in this room.

        const { data: existing, error: selectError } =
          await supabase
            .from("worm_room_player_states")
            .select("user_id")
            .eq("room_id", roomId)
            .eq("user_id", userId)
            .maybeSingle();

        if (selectError) {
          throw selectError;
        }

        if (existing) {

          // Update existing position.

          const { error } = await supabase
            .from("worm_room_player_states")
            .update(payload)
            .eq("room_id", roomId)
            .eq("user_id", userId);

          if (error) throw error;

        } else {

          // Insert first position record.

          const { error } = await supabase
            .from("worm_room_player_states")
            .insert({
              room_id: roomId,
              user_id: userId,
              ...payload,
            });

          if (error) throw error;

        }

      } catch (error) {

        console.error(
          "Publish player position error:",
          error
        );

      }

    },
    []
  );


  // =====================================================
  // FETCH REMOTE PLAYERS
  // =====================================================

  const fetchRemotePlayers = useCallback(
    async (roomId: string) => {

      const userId = currentUserRef.current;

      if (!userId) return;

      try {

        const { data, error } = await supabase
          .from("worm_room_player_states")
          .select(
            "room_id,user_id,x,y,direction_x,direction_y,alive,updated_at"
          )
          .eq("room_id", roomId)
          .eq("alive", true)
          .neq("user_id", userId);

        if (error) throw error;

        const players =
          (data || []) as RemotePlayer[];

        remotePlayersRef.current = players;

        setRemotePlayers(players);

      } catch (error) {

        console.error(
          "Fetch remote players error:",
          error
        );

      }

    },
    []
  );


  // =====================================================
  // RENDER REMOTE PLAYERS
  // =====================================================

  const renderRemotePlayers = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      game: GameState
    ) => {

      const players =
        remotePlayersRef.current;

      if (!players.length) return;

      const canvas = ctx.canvas;

      const width = game.width || canvas.clientWidth;

      const height = game.height || canvas.clientHeight;

      // Convert world coordinates into screen coordinates.
      // cameraX and cameraY represent the current camera position.

      const cameraX = game.cameraX || 0;

      const cameraY = game.cameraY || 0;

      ctx.save();

      players.forEach((remote) => {

        if (!remote.alive) return;

        const screenX =
          remote.x - cameraX + width / 2;

        const screenY =
          remote.y - cameraY + height / 2;

        // Skip players outside the visible canvas.

        if (
          screenX < -100 ||
          screenX > width + 100 ||
          screenY < -100 ||
          screenY > height + 100
        ) {
          return;
        }

        const angle = Math.atan2(
          remote.direction_y,
          remote.direction_x
        );

        const radius = 10;

        // Worm body.

        ctx.fillStyle = "#8B7CFF";

        ctx.beginPath();

        ctx.arc(
          screenX,
          screenY,
          radius,
          0,
          Math.PI * 2
        );

        ctx.fill();


        // Worm outline.

        ctx.strokeStyle = "#D6D0FF";

        ctx.lineWidth = 2;

        ctx.stroke();


        // Eyes.

        const eyeDistance = 5;

        const eyeOffsetX =
          Math.cos(angle + Math.PI / 2) * 4;

        const eyeOffsetY =
          Math.sin(angle + Math.PI / 2) * 4;

        const frontX =
          screenX + Math.cos(angle) * eyeDistance;

        const frontY =
          screenY + Math.sin(angle) * eyeDistance;

        ctx.fillStyle = "#FFFFFF";

        ctx.beginPath();

        ctx.arc(
          frontX + eyeOffsetX,
          frontY + eyeOffsetY,
          2,
          0,
          Math.PI * 2
        );

        ctx.arc(
          frontX - eyeOffsetX,
          frontY - eyeOffsetY,
          2,
          0,
          Math.PI * 2
        );

        ctx.fill();


        // Player name.

        ctx.font = "bold 11px Arial";

        ctx.textAlign = "center";

        ctx.textBaseline = "bottom";

        ctx.fillStyle = "#FFFFFF";

        ctx.shadowColor = "#090D18";

        ctx.shadowBlur = 5;

        ctx.fillText(
          `PLAYER ${remote.user_id.slice(0, 5)}`,
          screenX,
          screenY - 16
        );

        ctx.shadowBlur = 0;

      });

      ctx.restore();

    },
    []
  );


  // =====================================================
  // MULTIPLAYER POSITION SYNC
  // =====================================================

  useEffect(() => {

    if (!currentRoom) {

      if (positionSyncIntervalRef.current) {

        clearInterval(
          positionSyncIntervalRef.current
        );

        positionSyncIntervalRef.current = null;

      }

      remotePlayersRef.current = [];

      setRemotePlayers([]);

      return;

    }

    const roomId = currentRoom.id;

    lastPositionSentRef.current = 0;

    const syncPlayers = async () => {

      if (
        statusRef.current === "playing"
      ) {

        await publishMyPosition(roomId);

      }

      await fetchRemotePlayers(roomId);

    };

    void syncPlayers();

    positionSyncIntervalRef.current =
      setInterval(() => {

        void syncPlayers();

      }, 300);

    return () => {

      if (positionSyncIntervalRef.current) {

        clearInterval(
          positionSyncIntervalRef.current
        );

        positionSyncIntervalRef.current = null;

      }

    };

  }, [
    currentRoom,
    status,
    publishMyPosition,
    fetchRemotePlayers,
  ]);


  // =====================================================
  // CLEAR REMOTE PLAYERS
  // =====================================================

  const clearRemotePlayers = useCallback(() => {

    remotePlayersRef.current = [];

    setRemotePlayers([]);

  }, []);
  // =====================================================
  // FINAL USER INTERFACE
  // =====================================================

  return (

    <main
      ref={gameContainerRef}
      className="snake-arena"
    >

      {/* ============================================= */}
      {/* HEADER */}
      {/* ============================================= */}

      <header className="snake-header">

        <div className="snake-brand">

          <div className="snake-brand-icon">
            🐍
          </div>

          <div>
            <h1>THRONES</h1>
            <span>SNAKE ARENA</span>
          </div>

        </div>

        <div className="snake-header-actions">

          <button
            type="button"
            className="snake-icon-button"
            onClick={toggleSound}
            aria-label="Toggle sound"
          >
            {soundEnabled ? "🔊" : "🔇"}
          </button>

          <button
            type="button"
            className="snake-icon-button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
          >
            ⛶
          </button>

        </div>

      </header>


      {/* ============================================= */}
      {/* NOTIFICATIONS */}
      {/* ============================================= */}

      {roomMessage && (

        <div className="snake-message">
          {roomMessage}
        </div>

      )}

      {roomError && (

        <div className="snake-error">

          <span>{roomError}</span>

          <button
            type="button"
            onClick={() => setRoomError("")}
          >
            ×
          </button>

        </div>

      )}


      {/* ============================================= */}
      {/* MAIN MENU */}
      {/* ============================================= */}

      {status === "menu" && (

        <section className="snake-menu">

          <div className="snake-menu-hero">

            <span className="snake-eyebrow">
              THRONES GAMING ARENA
            </span>

            <h2>
              SNAKE <span>ARENA</span>
            </h2>

            <p>
              Eat. Grow. Survive. Become the champion.
            </p>

          </div>


          {/* HIGH SCORE */}

          <div className="snake-stat-card">

            <span>YOUR BEST SCORE</span>

            <strong>
              {highScore.toLocaleString()}
            </strong>

          </div>


          {/* GAME MODES */}

          <div className="snake-menu-actions">

            <button
              type="button"
              className="snake-primary-button"
              onClick={() => startGame("classic")}
            >
              PLAY CLASSIC
            </button>

            <button
              type="button"
              className="snake-secondary-button"
              onClick={() => startGame("survival")}
            >
              SURVIVAL MODE
            </button>

            <button
              type="button"
              className="snake-secondary-button"
              onClick={() => setLobbyVisible((previous) => !previous)}
            >
              {lobbyVisible
                ? "CLOSE MULTIPLAYER"
                : "MULTIPLAYER LOBBY"}
            </button>

          </div>


          {/* ========================================= */}
          {/* SKIN SELECTION */}
          {/* ========================================= */}

          <div className="snake-section">

            <h3>CHOOSE YOUR WORM</h3>

            <div className="snake-skins">

              {SKINS.map((skin) => (

                <button
                  type="button"
                  key={skin.id}
                  className={
                    selectedSkin === skin.id
                      ? "snake-skin active"
                      : "snake-skin"
                  }
                  onClick={() => selectWormSkin(skin.id)}
                >

                  <span
                    className="snake-skin-preview"
                    style={{
                      backgroundColor: skin.color,
                      boxShadow: `0 0 18px ${skin.trailColor}`,
                    }}
                  />

                  <span>{skin.name}</span>

                </button>

              ))}

            </div>

          </div>


          {/* ========================================= */}
          {/* LOCAL LEADERBOARD */}
          {/* ========================================= */}

          <div className="snake-section">

            <div className="snake-section-heading">

              <h3>LOCAL LEADERBOARD</h3>

              <button
                type="button"
                onClick={refreshLeaderboard}
              >
                REFRESH
              </button>

            </div>

            <div className="snake-leaderboard">

              {leaderboard.length === 0 && (

                <p className="snake-empty">
                  No scores yet. Start playing!
                </p>

              )}

              {leaderboard
                .slice(0, 10)
                .map((entry: any, index: number) => (

                  <div
                    className="snake-leaderboard-row"
                    key={`${index}-${entry.score}`}
                  >

                    <span>#{index + 1}</span>

                    <strong>
                      {entry.name || "PLAYER"}
                    </strong>

                    <b>
                      {Number(entry.score || 0).toLocaleString()}
                    </b>

                  </div>

                ))}

            </div>

          </div>

        </section>

      )}


      {/* ============================================= */}
      {/* MULTIPLAYER LOBBY */}
      {/* ============================================= */}

      {status === "menu" && lobbyVisible && (

        <section className="snake-lobby">

          <div className="snake-section-heading">

            <h2>MULTIPLAYER LOBBY</h2>

            <button
              type="button"
              onClick={() => setLobbyVisible(false)}
            >
              CLOSE
            </button>

          </div>


          {!currentRoom ? (

            <>

              <button
                type="button"
                className="snake-primary-button"
                disabled={roomLoading}
                onClick={createMultiplayerRoom}
              >
                {roomLoading
                  ? "CREATING..."
                  : "CREATE ROOM"}
              </button>


              <div className="snake-join-room">

                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(event) =>
                    setRoomCodeInput(
                      event.target.value.toUpperCase()
                    )
                  }
                  placeholder="ENTER ROOM CODE"
                  maxLength={20}
                />

                <button
                  type="button"
                  className="snake-secondary-button"
                  disabled={roomLoading}
                  onClick={() => joinMultiplayerRoom()}
                >
                  {roomLoading
                    ? "JOINING..."
                    : "JOIN ROOM"}
                </button>

              </div>

            </>

          ) : (

            <>

              <div className="snake-room-info">

                <span>ROOM CODE</span>

                <strong>
                  {currentRoom.room_code || currentRoom.id}
                </strong>

              </div>


              <div className="snake-room-players">

                <h3>
                  PLAYERS ({roomPlayers.length})
                </h3>

                {roomPlayers.map((player) => (

                  <div
                    key={player.user_id}
                    className="snake-room-player"
                  >

                    <span>
                      PLAYER {player.user_id.slice(0, 6)}
                    </span>

                    <b>
                      {player.is_ready
                        ? "READY"
                        : player.status || "WAITING"}
                    </b>

                  </div>

                ))}

              </div>


              <div className="snake-lobby-actions">

                <button
                  type="button"
                  className="snake-primary-button"
                  disabled={roomLoading}
                  onClick={setPlayerReady}
                >
                  {roomLoading
                    ? "PLEASE WAIT..."
                    : "READY"}
                </button>

                <button
                  type="button"
                  className="snake-secondary-button"
                  disabled={roomLoading}
                  onClick={leaveMultiplayerRoom}
                >
                  LEAVE ROOM
                </button>

              </div>

            </>

          )}

        </section>

      )}


      {/* ============================================= */}
      {/* GAME SCREEN */}
      {/* ============================================= */}

      {status !== "menu" && (

        <section className="snake-game-screen">

          {/* GAME HUD */}

          <div className="snake-game-hud">

            <div className="snake-hud-item">

              <span>SCORE</span>

              <strong>
                {score.toLocaleString()}
              </strong>

            </div>

            <div className="snake-hud-item">

              <span>BEST</span>

              <strong>
                {highScore.toLocaleString()}
              </strong>

            </div>

            <div className="snake-hud-item">

              <span>TIME</span>

              <strong>
                {formatTime(elapsed)}
              </strong>

            </div>

            <button
              type="button"
              className="snake-pause-button"
              onClick={togglePause}
            >
              {status === "paused"
                ? "▶ RESUME"
                : "Ⅱ PAUSE"}
            </button>

          </div>


          {/* CANVAS */}

          <div className="snake-canvas-wrapper">

            <canvas
              ref={canvasRef}
              className="snake-canvas"
            />


            {/* PAUSE OVERLAY */}

            {status === "paused" && (

              <div className="snake-overlay">

                <h2>GAME PAUSED</h2>

                <p>Take a break, champion.</p>

                <button
                  type="button"
                  className="snake-primary-button"
                  onClick={resumeCurrentGame}
                >
                  RESUME GAME
                </button>

                <button
                  type="button"
                  className="snake-secondary-button"
                  onClick={returnToGameMenu}
                >
                  MAIN MENU
                </button>

              </div>

            )}


            {/* GAME OVER OVERLAY */}

            {status === "gameover" && (

              <div className="snake-overlay">

                <span className="snake-eyebrow">
                  THRONES SNAKE ARENA
                </span>

                <h2>GAME OVER</h2>

                <div className="snake-final-score">

                  <span>YOUR SCORE</span>

                  <strong>
                    {score.toLocaleString()}
                  </strong>

                </div>

                <div className="snake-final-score">

                  <span>BEST SCORE</span>

                  <strong>
                    {highScore.toLocaleString()}
                  </strong>

                </div>

                <button
                  type="button"
                  className="snake-primary-button"
                  onClick={handleRestartGame}
                >
                  PLAY AGAIN
                </button>

                <button
                  type="button"
                  className="snake-secondary-button"
                  onClick={returnToGameMenu}
                >
                  MAIN MENU
                </button>

              </div>

            )}

          </div>


          {/* ACTIVE POWERS */}

          {activePowers.length > 0 && (

            <div className="snake-active-powers">

              <span>ACTIVE POWERS</span>

              {activePowers.map((power, index) => (

                <span
                  key={`${power}-${index}`}
                  className="snake-power-badge"
                >
                  {power}
                </span>

              ))}

            </div>

          )}


          {/* ========================================= */}
          {/* MOBILE CONTROLS */}
          {/* ========================================= */}

          {status === "playing" && (

            <div className="snake-mobile-controls">

              {/* JOYSTICK */}

              <div
                ref={joystickRef}
                className="snake-joystick"

                onPointerDown={handleJoystickPointerDown}

                onPointerMove={handleJoystickPointerMove}

                onPointerUp={handleJoystickPointerUp}

                onPointerCancel={handleJoystickPointerUp}
              >

                <div
                  className="snake-joystick-knob"
                  style={{
                    left: `${joystick.x}%`,
                    top: `${joystick.y}%`,
                  }}
                />

              </div>


              {/* BOOST */}

              <button
                type="button"
                className="snake-boost-button"

                onPointerDown={(event) => {
                  event.preventDefault();
                  startBoost();
                }}

                onPointerUp={stopBoost}

                onPointerLeave={stopBoost}

                onPointerCancel={stopBoost}
              >
                BOOST
              </button>

            </div>

          )}

        </section>

      )}


      {/* ============================================= */}
      {/* FOOTER */}
      {/* ============================================= */}

      <footer className="snake-footer">

        <span>
          THRONES — CREATE YOUR WORLD
        </span>

        <span>
          SNAKE ARENA
        </span>

      </footer>

    </main>

  );
}