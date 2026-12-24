"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "../../../../lib/supabase";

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

  const [syncError, setSyncError] =
    useState<string | null>(null);

  const [currentUserId, setCurrentUserId] =
    useState<string | null>(null);

  const gameStateRef = useRef<GameState | null>(gameState);

  const sendingRef = useRef(false);

  const lastSentRef = useRef(0);

  const mountedRef = useRef(true);

  // Keep latest game state without recreating the interval.
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Component mounted state.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // LOAD AUTHENTICATED USER
  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error) throw error;

        if (active) {
          setCurrentUserId(user?.id ?? null);
        }
      } catch (error) {
        console.error("Multiplayer auth error:", error);
      }
    }

    void loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (active) {
          setCurrentUserId(session?.user?.id ?? null);
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // FETCH REMOTE PLAYER POSITIONS
  const refreshPositions = useCallback(async () => {
    if (!roomId || !enabled) return;

    try {
      const positions = await fetchPlayerPositions(roomId);

      if (!mountedRef.current) return;

      setRemotePositions(positions);
      setSyncError(null);
    } catch (error) {
      console.error("Position fetch error:", error);

      if (!mountedRef.current) return;

      setSyncError(
        error instanceof Error
          ? error.message
          : "Player positions load नहीं हो पाईं।"
      );
    }
  }, [roomId, enabled]);

  // REALTIME SUBSCRIPTION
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
    if (!roomId || !enabled) {
      return;
    }

    const interval = window.setInterval(async () => {
      if (sendingRef.current) return;

      const state = gameStateRef.current;

      if (!state || state.status !== "playing") {
        return;
      }

      const player = state.player;

      if (!player || !player.alive) {
        return;
      }

      const now = Date.now();

      // Maximum approximately 10 updates per second.
      if (now - lastSentRef.current < 100) {
        return;
      }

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

        if (mountedRef.current) {
          setSyncError(null);
        }
      } catch (error) {
        console.error("Position send error:", error);

        if (mountedRef.current) {
          setSyncError(
            error instanceof Error
              ? error.message
              : "Player position send नहीं हो पाई।"
          );
        }
      } finally {
        sendingRef.current = false;
      }
    }, 100);

    return () => {
      window.clearInterval(interval);
    };
  }, [roomId, enabled]);

  // HIDE CURRENT USER FROM REMOTE PLAYERS
  const visibleRemotePlayers = remotePositions.filter(
    (position) => position.user_id !== currentUserId
  );

  return {
    remotePositions: visibleRemotePlayers,
    syncError,
    refreshPositions,
  };
}