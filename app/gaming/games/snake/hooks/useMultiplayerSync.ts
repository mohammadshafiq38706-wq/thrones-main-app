"use client";

// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER REALTIME SYNCHRONIZATION
// MIDNIGHT ROYAL EDITION
// =====================================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "../../../../lib/supabase";

import type {
  WormPlayerPosition,
} from "../multiplayer/multiplayerTypes";

import {
  subscribeToRoom,
} from "../multiplayer/roomService";

import {
  fetchPlayerPositions,
  sendPlayerPosition,
} from "../multiplayer/playerStateService";

import type {
  GameState,
} from "../config/gameTypes";

// =====================================================
// PROPS
// =====================================================

interface Props {
  roomId: string | null;
  gameState: GameState | null;
  enabled: boolean;
}

// =====================================================
// CONFIG
// =====================================================

const POSITION_UPDATE_INTERVAL = 100;
const POSITION_FETCH_INTERVAL = 1500;

// =====================================================
// HOOK
// =====================================================

export function useMultiplayerSync({
  roomId,
  gameState,
  enabled,
}: Props) {
  // ===================================================
  // STATE
  // ===================================================

  const [remotePositions, setRemotePositions] =
    useState<WormPlayerPosition[]>([]);

  const [syncError, setSyncError] =
    useState<string | null>(null);

  const [currentUserId, setCurrentUserId] =
    useState<string | null>(null);

  // ===================================================
  // REFS
  // ===================================================

  const gameStateRef = useRef<GameState | null>(
    gameState
  );

  const mountedRef = useRef(false);

  const requestIdRef = useRef(0);

  const activeRoomRef = useRef<string | null>(
    roomId
  );

  // ===================================================
  // LATEST GAME STATE
  // ===================================================

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // ===================================================
  // MOUNT TRACKING
  // ===================================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current++;
    };
  }, []);

  // ===================================================
  // ACTIVE ROOM TRACKING
  // ===================================================

  useEffect(() => {
    activeRoomRef.current = roomId;

    requestIdRef.current++;

    setRemotePositions([]);
    setSyncError(null);
  }, [roomId]);

  // ===================================================
  // AUTHENTICATION
  // ===================================================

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
        console.error(
          "[THRONES] Multiplayer authentication error:",
          error
        );
      }
    }

    void loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (active) {
          setCurrentUserId(
            session?.user?.id ?? null
          );
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // ===================================================
  // FETCH REMOTE POSITIONS
  // ===================================================

  const refreshPositions = useCallback(async () => {
    if (!roomId || !enabled) return;

    const requestedRoomId = roomId;
    const requestId = ++requestIdRef.current;

    try {
      const positions =
        await fetchPlayerPositions(requestedRoomId);

      // Ignore outdated requests.
      if (
        !mountedRef.current ||
        activeRoomRef.current !== requestedRoomId ||
        requestIdRef.current !== requestId
      ) {
        return;
      }

      setRemotePositions(
        positions.filter(
          (position) =>
            position.room_id === requestedRoomId
        )
      );

      setSyncError(null);

    } catch (error) {
      console.error(
        "[THRONES] Remote position fetch failed:",
        error
      );

      if (
        !mountedRef.current ||
        activeRoomRef.current !== requestedRoomId ||
        requestIdRef.current !== requestId
      ) {
        return;
      }

      setSyncError(
        error instanceof Error
          ? error.message
          : "Remote player positions load nahi ho paayin."
      );
    }
  }, [roomId, enabled]);

  // ===================================================
  // REALTIME ROOM SUBSCRIPTION
  // ===================================================

  useEffect(() => {
    if (!roomId || !enabled) {
      setRemotePositions([]);
      return;
    }

    let active = true;

    // Initial fetch.
    void refreshPositions();

    // Realtime subscription.
    const unsubscribe = subscribeToRoom(
      roomId,
      () => {
        if (!active) return;

        void refreshPositions();
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };

  }, [
    roomId,
    enabled,
    refreshPositions,
  ]);

  // ===================================================
  // FALLBACK POSITION REFRESH
  // ===================================================

  useEffect(() => {
    if (!roomId || !enabled) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;

      void refreshPositions();

    }, POSITION_FETCH_INTERVAL);

    return () => {
      window.clearInterval(interval);
    };

  }, [
    roomId,
    enabled,
    refreshPositions,
  ]);

  // ===================================================
  // SEND LOCAL PLAYER POSITION
  // ===================================================

  useEffect(() => {
    if (!roomId || !enabled) return;

    let active = true;
    let sending = false;
    let lastSent = 0;

    const activeRoomId = roomId;

    const interval = window.setInterval(async () => {
      if (!active || document.hidden) return;

      if (sending) return;

      const state = gameStateRef.current;

      if (!state || state.status !== "playing") {
        return;
      }

      const player = state.player;

      if (!player || !player.alive) {
        return;
      }

      const now = Date.now();

      if (
        now - lastSent <
        POSITION_UPDATE_INTERVAL
      ) {
        return;
      }

      sending = true;
      lastSent = now;

      try {
        await sendPlayerPosition(
          activeRoomId,
          player.x,
          player.y,
          Math.cos(player.angle),
          Math.sin(player.angle),
          player.alive
        );

        if (
          active &&
          mountedRef.current &&
          activeRoomRef.current === activeRoomId
        ) {
          setSyncError(null);
        }

      } catch (error) {
        console.error(
          "[THRONES] Position synchronization failed:",
          error
        );

        if (
          active &&
          mountedRef.current &&
          activeRoomRef.current === activeRoomId
        ) {
          setSyncError(
            error instanceof Error
              ? error.message
              : "Player position synchronization failed."
          );
        }

      } finally {
        sending = false;
      }

    }, POSITION_UPDATE_INTERVAL);

    return () => {
      active = false;
      window.clearInterval(interval);
    };

  }, [
    roomId,
    enabled,
  ]);

  // ===================================================
  // FILTER CURRENT USER
  // ===================================================

  const visibleRemotePlayers = remotePositions.filter(
    (position) => {
      return (
        position.user_id !== currentUserId
      );
    }
  );

  // ===================================================
  // RETURN
  // ===================================================

  return {
    remotePositions: visibleRemotePlayers,
    syncError,
    refreshPositions,
  };
}

// =====================================================
// END MULTIPLAYER SYNC
// =====================================================