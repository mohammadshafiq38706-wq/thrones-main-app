"use client";

import MultiplayerHub from "./components/MultiplayerHub";
import { WormRoom } from "./multiplayer/multiplayerTypes";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { supabase } from "../../../lib/supabase";

import { useGameEngine } from "./hooks/useGameEngine";

import { useGameControls } from "./hooks/useGameControls";

import GameArena from "./components/GameArena";

import GameHUD from "./components/GameHUD";

import MobileControls from "./components/MobileControls";

import FullscreenButton from "./components/FullscreenButton";

import OrientationGuard from "./components/OrientationGuard";

import PauseMenu from "./components/PauseMenu";

import GameOver from "./components/GameOver";

import "./page.css";

export default function WormsArenaPage() {
  const [userId, setUserId] = useState<string | null>(null);

  const [playerName, setPlayerName] = useState("Player");

  const [authReady, setAuthReady] = useState(false);

  const [isMobile, setIsMobile] = useState(false);

// MULTIPLAYER HUB STATES

const [showMultiplayer, setShowMultiplayer] = useState(false);

const [activeRoom, setActiveRoom] = useState<WormRoom | null>(null);

  useEffect(() => {
    const mobile = window.matchMedia(
      "(max-width: 900px), (pointer: coarse)"
    ).matches;

    setIsMobile(mobile);

    async function loadUser() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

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

    loadUser();
  }, []);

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

  // Automatically start the game after initialization.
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

  const togglePause = useCallback(() => {
    if (!gameState) return;

    if (gameState.status === "playing") {
      pause();
    } else if (gameState.status === "paused") {
      resume();
    }
  }, [gameState, pause, resume]);

  useGameControls({
    enabled: Boolean(
      gameState?.status === "playing" && !isMobile
    ),
    onDirection: setDirection,
    onBoost: setBoosting,
    onPause: togglePause,
  });

  if (!gameState) {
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

      <div className="worms-arena-wrapper">

        <GameArena
          gameState={gameState}
          width={viewport.width}
          height={viewport.height}
        />

      </div>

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

      {gameState.status === "paused" && (
        <PauseMenu
          onResume={resume}
          onRestart={startGame}
          onExit={() => {
            window.location.href = "/gaming";
          }}
        />
      )}

      {gameState.status === "gameover" && (
        <GameOver
          score={gameState.player.score}
          length={gameState.player.length}
          onRestart={startGame}
          onExit={() => {
            window.location.href = "/gaming";
          }}
        />
      )}

    </main>
  );
}