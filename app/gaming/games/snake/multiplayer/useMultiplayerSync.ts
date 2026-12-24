"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "../../../../lib/supabase";

import {
  getRoomPlayerStates,
  updateMyPlayerPosition,
  WormPlayerState,
} from "./playerStateService";

interface Position {
  x: number;
  y: number;
  directionX: number;
  directionY: number;
  alive: boolean;
}

interface Props {
  roomId: string | null;
  userId: string | null;
  enabled: boolean;
  position: Position;
}

export default function useMultiplayerSync({
  roomId,
  userId,
  enabled,
  position,
}: Props) {
  const [remotePlayers, setRemotePlayers] =
    useState<WormPlayerState[]>([]);

  const positionRef = useRef(position);

  const syncingRef = useRef(false);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  const refreshPlayers = useCallback(async () => {
    if (!roomId || !userId) return;

    try {
      const states = await getRoomPlayerStates(roomId);

      setRemotePlayers(
        states.filter(
          (player) => player.user_id !== userId
        )
      );
    } catch (error) {
      console.error(
        "Multiplayer state refresh error:",
        error
      );
    }
  }, [roomId, userId]);

  useEffect(() => {
    if (!enabled || !roomId || !userId) {
      setRemotePlayers([]);
      return;
    }

    void refreshPlayers();

    const channel = supabase
      .channel(`worm-player-states-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "worm_room_player_states",
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          void refreshPlayers();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [
    enabled,
    roomId,
    userId,
    refreshPlayers,
  ]);

  // Send local player position.

  useEffect(() => {
    if (!enabled || !roomId || !userId) return;

    const interval = window.setInterval(async () => {
      if (syncingRef.current) return;

      syncingRef.current = true;

      const current = positionRef.current;

      try {
        await updateMyPlayerPosition(
          roomId,
          current.x,
          current.y,
          current.directionX,
          current.directionY,
          current.alive
        );
      } catch (error) {
        console.error(
          "Player position update failed:",
          error
        );
      } finally {
        syncingRef.current = false;
      }
    }, 100);

    return () => {
      window.clearInterval(interval);
    };
  }, [enabled, roomId, userId]);

  return {
    remotePlayers,
    refreshPlayers,
  };
}