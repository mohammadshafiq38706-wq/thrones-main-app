"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  WormPlayerPosition,
} from "../multiplayer/multiplayerTypes";

import {
  subscribeToRoom,
} from "../multiplayer/roomService";

import {
  fetchPlayerPositions,
  sendPlayerPosition,
} from "../multiplayer/playerStateService";

import { GameState } from "../config/gameTypes";

interface Props {
  roomId: string | null;
  gameState: GameState | null;
  enabled: boolean;
}

export function useMultiplayerSync({
  roomId,
  gameState,
  enabled,
}: Props) {
  const [remotePositions, setRemotePositions] =
    useState<WormPlayerPosition[]>([]);

  const [syncError, setSyncError] = useState<string | null>(null);

  const lastSentRef = useRef(0);

  const sendingRef = useRef(false);

  const currentUserIdRef = useRef<string | null>(null);

  const refreshPositions = useCallback(async () => {
    if (!roomId || !enabled) return;

    try {
      const positions = await fetchPlayerPositions(roomId);

      setRemotePositions(positions);
      setSyncError(null);
    } catch (error) {
      console.error("Position fetch error:", error);

      setSyncError(
        error instanceof Error
          ? error.message
          : "Player positions load नहीं हो पाईं।"
      );
    }
  }, [roomId, enabled]);

  // LOAD CURRENT USER

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const { supabase } = await import(
        "../../../lib/supabase"
      );

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (active) {
        currentUserIdRef.current = user?.id || null;
      }
    }

    void loadUser();

    return () => {
      active = false;
    };
  }, []);

  // SUBSCRIBE TO REMOTE PLAYER UPDATES

  useEffect(() => {
    if (!roomId || !enabled) {
      setRemotePositions([]);
      return;
    }

    void refreshPositions();

    const unsubscribe = subscribeToRoom(
      roomId,
      () => {
        void refreshPositions();
      }
    );

    return () => {
      unsubscribe();
    };
  }, [roomId, enabled, refreshPositions]);

  // SEND LOCAL PLAYER POSITION

  useEffect(() => {
    if (
      !roomId ||
      !enabled ||
      !gameState ||
      gameState.status !== "playing"
    ) {
      return;
    }

    const interval = window.setInterval(async () => {
      if (sendingRef.current) return;

      const now = Date.now();

      // Limit position updates to approximately 10 per second.
      if (now - lastSentRef.current < 100) return;

      const player = gameState.player;

      if (!player) return;

      sendingRef.current = true;
      lastSentRef.current = now;

      try {
        await sendPlayerPosition(
          roomId,
          player.x,
          player.y,
          Math.cos(player.angle),
          Math.sin(player.angle),
          player.alive
        );

        setSyncError(null);
      } catch (error) {
        console.error("Position send error:", error);

        setSyncError(
          error instanceof Error
            ? error.message
            : "Player position send नहीं हो पाई।"
        );
      } finally {
        sendingRef.current = false;
      }
    }, 100);

    return () => {
      window.clearInterval(interval);
    };
  }, [roomId, enabled, gameState]);

  // REMOVE LOCAL PLAYER FROM REMOTE LIST

  const visibleRemotePlayers = remotePositions.filter(
    (position) =>
      position.user_id !== currentUserIdRef.current
  );

  return {
    remotePositions: visibleRemotePlayers,
    syncError,
    refreshPositions,
  };
}