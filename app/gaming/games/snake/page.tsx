"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { supabase } from "../../../lib/supabase";

import { useMultiplayerSync } from "./hooks/useMultiplayerSync";
import { useGameEngine } from "./hooks/useGameEngine";
import { useGameControls } from "./hooks/useGameControls";

import GameArena from "./components/GameArena";
import GameHUD from "./components/GameHUD";
import MobileControls from "./components/MobileControls";
import FullscreenButton from "./components/FullscreenButton";
import OrientationGuard from "./components/OrientationGuard";
import PauseMenu from "./components/PauseMenu";
import GameOver from "./components/GameOver";
import MultiplayerHub from "./components/MultiplayerHub";

import { WormRoom } from "./multiplayer/multiplayerTypes";

import "./page.css";
import "./components/MultiplayerLobby.css";

export default function WormsArenaPage() {
  const [userId, setUserId] = useState<string | null>(null);

  const [playerName, setPlayerName] = useState("Player");

  const [authReady, setAuthReady] = useState(false);

  const [isMobile, setIsMobile] = useState(false);

  const [showMultiplayer, setShowMultiplayer] = useState(false);

  const [activeRoom, setActiveRoom] = useState<WormRoom | null>(null);

  const [multiplayerNotice, setMultiplayerNotice] = useState("");

  // DEVICE DETECTION + USER AUTHENTICATION

  useEffect(() => {
    const mobile = window.matchMedia(
      "(max-width: 900px), (pointer: coarse)"
    ).matches;

    setIsMobile(mobile);

    async function loadUser() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error) throw error;

        if (user) {
          setUserId(user.id);

          const { data: profile } = await supabase
            .from("profiles")
            .select("username, full_name")
            .eq("id", user.id)
            .maybeSingle();

          setPlayerName(
            profile?.username ||
              profile?.full_name ||
              user.email?.split("@")[0] ||
              "Player"
          );
        }
      } catch (error) {
        console.error("User loading error:", error);
      } finally {
        setAuthReady(true);
      }
    }

    void loadUser();
  }, []);

  // GAME ENGINE

  const {
    gameState,
    viewport,
    startGame,
    setDirection,
    setBoosting,
    pause,
    resume,
  } = useGameEngine({
    userId,
    playerName,
    isMobile,
  });

  // MULTIPLAYER POSITION SYNCHRONIZATION

  const {
    remotePositions,
    syncError,
  } = useMultiplayerSync({
    roomId: activeRoom?.id || null,
    gameState,
    enabled: Boolean(activeRoom && !showMultiplayer),
  });

  // AUTOMATIC SOLO GAME START

  useEffect(() => {
    if (
      authReady &&
      viewport.width > 0 &&
      viewport.height > 0 &&
      !gameState
    ) {
      startGame();
    }
  }, [
    authReady,
    viewport.width,
    viewport.height,
    gameState,
    startGame,
  ]);

  // PAUSE CONTROL

  const togglePause = useCallback(() => {
    if (!gameState) return;

    if (gameState.status === "playing") {
      pause();
    } else if (gameState.status === "paused") {
      resume();
    }
  }, [gameState, pause, resume]);

  // KEYBOARD CONTROLS

  useGameControls({
    enabled: Boolean(
      gameState?.status === "playing" &&
        !isMobile &&
        !showMultiplayer
    ),
    onDirection: setDirection,
    onBoost: setBoosting,
    onPause: togglePause,
  });

  // OPEN MULTIPLAYER

  const openMultiplayer = useCallback(() => {
    if (gameState?.status === "playing") {
      pause();
    }

    setMultiplayerNotice("");
    setShowMultiplayer(true);
  }, [gameState, pause]);

  // BACK FROM MULTIPLAYER

  const closeMultiplayer = useCallback(() => {
    setShowMultiplayer(false);

    if (gameState?.status === "paused") {
      resume();
    }
  }, [gameState, resume]);

  // MULTIPLAYER ROOM START

  const handleMultiplayerStart = useCallback(
    (room: WormRoom) => {
      setActiveRoom(room);
      setShowMultiplayer(false);

      setMultiplayerNotice(
        `Room ${room.room_code} started. Position synchronization is enabled.`
      );
    },
    []
  );

  // LOADING SCREEN

  if (!authReady || !gameState) {
    return (
      <main className="worms-loading">
        <div className="worms-loading-logo">♛</div>

        <h1>THRONES</h1>

        <p>Preparing Your Arena...</p>

        <div className="worms-loading-bar">
          <span />
        </div>
      </main>
    );
  }

  return (
    <main className="thrones-worms-page">

      <OrientationGuard />

      {/* GAME ARENA + REMOTE PLAYERS */}

      <div className="worms-arena-wrapper">
        <GameArena
          gameState={gameState}
          width={viewport.width}
          height={viewport.height}
          remotePositions={remotePositions}
        />
      </div>

      {/* MULTIPLAYER BUTTON */}

      {!showMultiplayer && (
        <button
          type="button"
          className="worms-open-multiplayer"
          onClick={openMultiplayer}
        >
          <span className="worms-multiplayer-icon">
            🌐
          </span>

          <span className="worms-multiplayer-text">
            MULTIPLAYER
            <small>PLAY WITH REAL PLAYERS</small>
          </span>

          <span className="worms-multiplayer-arrow">
            →
          </span>
        </button>
      )}

      {/* POSITION SYNC STATUS */}

      {activeRoom && !showMultiplayer && (
        <div className="worms-sync-status">
          <span className="worms-sync-dot" />

          POSITION SYNC

          <small>
            {remotePositions.length + 1} PLAYERS
          </small>
        </div>
      )}

      {/* SYNC ERROR */}

      {syncError && activeRoom && (
        <div className="worms-sync-error">
          Sync Error: {syncError}
        </div>
      )}

      {/* ROOM INFORMATION */}

      {activeRoom && !showMultiplayer && (
        <div className="worms-active-room">
          ROOM: {activeRoom.room_code}
        </div>
      )}

      {/* MULTIPLAYER NOTICE */}

      {multiplayerNotice && !showMultiplayer && (
        <div className="worms-multiplayer-notice">
          <strong>THRONES MULTIPLAYER</strong>

          <p>{multiplayerNotice}</p>

          <button
            type="button"
            onClick={() => setMultiplayerNotice("")}
          >
            CLOSE
          </button>
        </div>
      )}

      {/* GAME HUD */}

      {gameState.status === "playing" && (
        <>
          <GameHUD
            gameState={gameState}
            onPause={pause}
          />

          {isMobile && (
            <MobileControls
              onDirection={setDirection}
              onBoost={setBoosting}
              joystickSide="left"
            />
          )}

          <FullscreenButton />
        </>
      )}

      {/* PAUSE MENU */}

      {gameState.status === "paused" && !showMultiplayer && (
        <PauseMenu
          onResume={resume}
          onRestart={startGame}
          onExit={() => {
            window.location.href = "/gaming";
          }}
        />
      )}

      {/* GAME OVER */}

      {gameState.status === "gameover" && !showMultiplayer && (
        <GameOver
          score={gameState.player.score}
          length={gameState.player.length}
          onRestart={startGame}
          onExit={() => {
            window.location.href = "/gaming";
          }}
        />
      )}

      {/* MULTIPLAYER HUB */}

      {showMultiplayer && (
        <MultiplayerHub
          onBack={closeMultiplayer}
          onGameStart={handleMultiplayerStart}
        />
      )}

    </main>
  );
}