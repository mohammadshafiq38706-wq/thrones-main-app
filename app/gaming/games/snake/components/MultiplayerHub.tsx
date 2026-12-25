"use client";

// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER HUB
// ROOM LOBBY + WAITING ROOM
// MIDNIGHT ROYAL EDITION
// =====================================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import MultiplayerLobby from "./MultiplayerLobby";
import WaitingRoom from "./WaitingRoom";

import type {
  WormRoom,
} from "../multiplayer/multiplayerTypes";

import {
  getRoom,
  subscribeToRoom,
} from "../multiplayer/roomService";

// =====================================================
// PROPS
// =====================================================

interface Props {
  onBack: () => void;
  onGameStart: (room: WormRoom) => void;
}

// =====================================================
// CONFIG
// =====================================================

const ROOM_CHECK_INTERVAL = 3000;

// =====================================================
// COMPONENT
// =====================================================

export default function MultiplayerHub({
  onBack,
  onGameStart,
}: Props) {
  // ===================================================
  // STATE
  // ===================================================

  const [room, setRoom] = useState<WormRoom | null>(
    null
  );

  const [checking, setChecking] = useState(false);

  const [error, setError] = useState("");

  // ===================================================
  // REFS
  // ===================================================

  const activeRef = useRef(true);

  const startedRef = useRef(false);

  const checkingRef = useRef(false);

  const roomIdRef = useRef<string | null>(null);

  const onGameStartRef = useRef(onGameStart);

  // Keep latest callback.
  useEffect(() => {
    onGameStartRef.current = onGameStart;
  }, [onGameStart]);

  // ===================================================
  // MOUNT / UNMOUNT
  // ===================================================

  useEffect(() => {
    activeRef.current = true;

    return () => {
      activeRef.current = false;
    };
  }, []);

  // ===================================================
  // START GAME ONCE
  // ===================================================

  const startGameOnce = useCallback(
    (latestRoom: WormRoom) => {
      if (!latestRoom.started_at) return;

      if (startedRef.current) return;

      if (!activeRef.current) return;

      startedRef.current = true;

      setRoom(latestRoom);

      onGameStartRef.current(latestRoom);
    },
    []
  );

  // ===================================================
  // ROOM STATUS CHECK
  // ===================================================

  const checkRoomStatus = useCallback(
    async (roomId: string) => {
      if (!roomId) return;

      if (!activeRef.current) return;

      if (startedRef.current) return;

      if (checkingRef.current) return;

      checkingRef.current = true;

      setChecking(true);

      try {
        const latestRoom = await getRoom(roomId);

        if (!activeRef.current) return;

        if (roomIdRef.current !== roomId) return;

        setRoom(latestRoom);

        setError("");

        // Backend started_at is the start signal.
        if (latestRoom.started_at) {
          startGameOnce(latestRoom);
        }

      } catch (err) {
        if (!activeRef.current) return;

        setError(
          err instanceof Error
            ? err.message
            : "Room status check नहीं हो पाया।"
        );

      } finally {
        checkingRef.current = false;

        if (activeRef.current) {
          setChecking(false);
        }
      }
    },
    [startGameOnce]
  );

  // ===================================================
  // ROOM SUBSCRIPTION + FALLBACK POLLING
  // ===================================================

  useEffect(() => {
    if (!room?.id) return;

    if (room.started_at || startedRef.current) {
      return;
    }

    const activeRoomId = room.id;

    roomIdRef.current = activeRoomId;

    let active = true;

    // Initial status check.
    void checkRoomStatus(activeRoomId);

    // Realtime room updates.
    const unsubscribe = subscribeToRoom(
      activeRoomId,
      () => {
        if (!active || !activeRef.current) return;

        void checkRoomStatus(activeRoomId);
      }
    );

    // Fallback polling.
    const timer = window.setInterval(() => {
      if (!active || document.hidden) return;

      void checkRoomStatus(activeRoomId);

    }, ROOM_CHECK_INTERVAL);

    return () => {
      active = false;

      window.clearInterval(timer);

      unsubscribe();
    };

  }, [
    room?.id,
    room?.started_at,
    checkRoomStatus,
  ]);

  // ===================================================
  // ROOM SELECTED
  // ===================================================

  const handleRoomSelected = useCallback(
    (selectedRoom: WormRoom) => {
      startedRef.current = false;

      roomIdRef.current = selectedRoom.id;

      setError("");

      setRoom(selectedRoom);

      if (selectedRoom.started_at) {
        startGameOnce(selectedRoom);
      }
    },
    [startGameOnce]
  );

  // ===================================================
  // LEAVE WAITING ROOM
  // ===================================================

  const handleLeave = useCallback(() => {
    startedRef.current = false;

    roomIdRef.current = null;

    checkingRef.current = false;

    setRoom(null);

    setChecking(false);

    setError("");
  }, []);

  // ===================================================
  // LOBBY
  // ===================================================

  if (!room) {
    return (
      <MultiplayerLobby
        onRoomSelected={handleRoomSelected}
        onBack={onBack}
      />
    );
  }

  // ===================================================
  // WAITING ROOM
  // ===================================================

  return (
    <>
      <WaitingRoom
        room={room}
        onLeave={handleLeave}
      />

      {checking && (
        <div className="worm-room-checking">
          Checking room status...
        </div>
      )}

      {error && (
        <div
          className="
            worm-room-checking
            worm-room-error
          "
          role="alert"
        >
          {error}
        </div>
      )}
    </>
  );
}

// =====================================================
// END MULTIPLAYER HUB
// =====================================================