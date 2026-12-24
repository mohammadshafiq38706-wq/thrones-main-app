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

import MultiplayerLobby from "./components/MultiplayerLobby";
import WaitingRoom from "./components/WaitingRoom";

import {
  createRoom,
  joinRoom,
  getRoomPlayers,
  getCurrentUser,
  setPlayerReady,
  leaveRoom,
  subscribeToRoom,
} from "./multiplayer/roomService";

import {
  WormRoom,
  WormRoomPlayer,
} from "./multiplayer/multiplayerTypes";

type GameStatus =
  | "menu"
  | "playing"
  | "paused"
  | "gameover";

type Screen =
  | "game"
  | "multiplayer"
  | "waiting";

export default function SnakeArenaPage() {
  const [status, setStatus] =
    useState<GameStatus>("menu");

  const [screen, setScreen] =
    useState<Screen>("game");

  const [score, setScore] = useState(0);
  const [length, setLength] = useState(18);
  const [boosting, setBoosting] = useState(false);
  const [direction, setDirection] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [room, setRoom] = useState<WormRoom | null>(null);

  const [players, setPlayers] =
    useState<WormRoomPlayer[]>([]);

  const [currentUserId, setCurrentUserId] =
    useState("");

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
          // Not supported by every browser.
        }
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }, []);

  // =====================================
  // CREATE ROOM
  // =====================================

  const handleCreateRoom = async () => {
    setLoading(true);
    setError(null);

    try {
      const user = await getCurrentUser();
      const newRoom = await createRoom();

      setCurrentUserId(user.id);
      setRoom(newRoom);

      const roomPlayers = await getRoomPlayers(
        newRoom.id
      );

      setPlayers(roomPlayers);
      setScreen("waiting");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not create room."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // JOIN ROOM
  // =====================================

  const handleJoinRoom = async (code: string) => {
    setLoading(true);
    setError(null);

    try {
      const user = await getCurrentUser();
      const joinedRoom = await joinRoom(code);

      setCurrentUserId(user.id);
      setRoom(joinedRoom);

      const roomPlayers = await getRoomPlayers(
        joinedRoom.id
      );

      setPlayers(roomPlayers);
      setScreen("waiting");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not join room."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // REFRESH ROOM
  // =====================================

  const refreshRoom = useCallback(async () => {
    if (!room) return;

    const [roomResult, playerResult] =
      await Promise.all([
        (async () => {
          const { data, error } = await (
            await import("../../../lib/supabase")
          ).supabase
            .from("worm_rooms")
            .select("*")
            .eq("id", room.id)
            .single();

          if (error) throw error;

          return data as WormRoom;
        })(),

        getRoomPlayers(room.id),
      ]);

    setRoom(roomResult);
    setPlayers(playerResult);
  }, [room]);

  // =====================================
  // REALTIME ROOM UPDATES
  // =====================================

  useEffect(() => {
    if (!room?.id) return;

    const unsubscribe = subscribeToRoom(
      room.id,
      () => {
        void refreshRoom();
      }
    );

    return unsubscribe;
  }, [room?.id, refreshRoom]);

  // =====================================
  // READY
  // =====================================

  const handleReady = async () => {
    if (!room) return;

    setLoading(true);
    setError(null);

    try {
      await setPlayerReady(room.id);
      await refreshRoom();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not update ready status."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // LEAVE ROOM
  // =====================================

  const handleLeaveRoom = async () => {
    if (!room) return;

    setLoading(true);

    try {
      await leaveRoom(room.id);

      setRoom(null);
      setPlayers([]);
      setScreen("game");
      setStatus("menu");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not leave room."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // KEYBOARD CONTROLS
  // =====================================

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (screen !== "game") return;

      if (status !== "playing") {
        if (e.code === "Enter" && status === "menu") {
          startGame();
        }

        return;
      }

      switch (e.code) {
        case "ArrowUp":
        case "KeyW":
          e.preventDefault();
          setDirection(-Math.PI / 2);
          break;

        case "ArrowDown":
        case "KeyS":
          e.preventDefault();
          setDirection(Math.PI / 2);
          break;

        case "ArrowLeft":
        case "KeyA":
          e.preventDefault();
          setDirection(Math.PI);
          break;

        case "ArrowRight":
        case "KeyD":
          e.preventDefault();
          setDirection(0);
          break;

        case "Space":
          e.preventDefault();
          setBoosting(true);
          break;

        case "Escape":
          togglePause();
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setBoosting(false);
      }

      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
        ].includes(e.code)
      ) {
        setDirection(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [screen, status, startGame, togglePause]);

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

      {screen === "game" && (
        <>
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
                MOVE: WASD / ARROW KEYS
                <span>BOOST: SPACE</span>
                <span>PAUSE: ESC</span>
              </div>
            </>
          )}

          {status === "menu" && (
            <>
              <GameMenu onStart={startGame} />

              <button
                className="worm-mp-open-button"
                onClick={() => {
                  setError(null);
                  setScreen("multiplayer");
                }}
              >
                🌐 REAL MULTIPLAYER
              </button>
            </>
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
        </>
      )}

      {screen === "multiplayer" && (
        <MultiplayerLobby
          loading={loading}
          error={error}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onBack={() => setScreen("game")}
        />
      )}

      {screen === "waiting" && room && (
        <WaitingRoom
          room={room}
          players={players}
          currentUserId={currentUserId}
          loading={loading}
          onReady={handleReady}
          onLeave={handleLeaveRoom}
        />
      )}

    </main>
  );
}