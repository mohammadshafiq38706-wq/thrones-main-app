"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "../../../../lib/supabase";

import { GameState } from "../config/gameTypes";

import { WormPlayerPosition } from "../multiplayer/multiplayerTypes";

import { subscribeToRoom } from "../multiplayer/roomService";

import {
  fetchPlayerPositions,
  sendPlayerPosition,
} from "../multiplayer/playerStateService";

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
  const [remotePositions, setRemotePositions] = useState<
    WormPlayerPosition[]
  >([]);

  const [syncError, setSyncError] = useState<string | null>(null);

  const [currentUserId, setCurrentUserId] = useState<string | null>(
    null
  );

  const gameStateRef = useRef<GameState | null>(gameState);

  const sendingRef = useRef(false);

  const mountedRef = useRef(true);

  // Always keep latest game state
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Get logged-in user
  useEffect(() => {
    mountedRef.current = true;

    const loadUser = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!mountedRef.current) return;

      if (error) {
        setSyncError(error.message);
        return;
      }

      setCurrentUserId(user?.id ?? null);
    };

    void loadUser();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Fetch latest multiplayer positions
  const refreshPositions = useCallback(async () => {
    if (!roomId || !enabled) return;

    try {
      const positions = await fetchPlayerPositions(roomId);

      if (!mountedRef.current) return;

      setRemotePositions(positions);
      setSyncError(null);
    } catch (error) {
      if (!mountedRef.current) return;

      setSyncError(
        error instanceof Error
          ? error.message
          : "Unable to fetch multiplayer positions"
      );
    }
  }, [roomId, enabled]);

  // Subscribe to room updates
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

  // Send local player position
  useEffect(() => {
    if (!roomId || !enabled) return;

    const interval = window.setInterval(async () => {
      if (sendingRef.current) return;

      const latestGameState = gameStateRef.current;

      if (!latestGameState) return;

      if (latestGameState.status !== "playing") return;

      const player = latestGameState.player;

      if (!player) return;

      sendingRef.current = true;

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
        if (mountedRef.current) {
          setSyncError(
            error instanceof Error
              ? error.message
              : "Multiplayer position sync failed"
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

  // Remove current user's own position
  const visibleRemotePlayers = remotePositions.filter(
    (position) => position.user_id !== currentUserId
  );

  return {
    remotePositions: visibleRemotePlayers,
    syncError,
    refreshPositions,
  };
}