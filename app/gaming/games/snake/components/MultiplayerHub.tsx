"use client";

import { useCallback, useEffect, useState } from "react";

import MultiplayerLobby from "./MultiplayerLobby";
import WaitingRoom from "./WaitingRoom";

import { WormRoom } from "../multiplayer/multiplayerTypes";
import { getRoom } from "../multiplayer/roomService";

interface Props {
  onBack: () => void;
  onGameStart: (room: WormRoom) => void;
}

export default function MultiplayerHub({
  onBack,
  onGameStart,
}: Props) {
  const [room, setRoom] = useState<WormRoom | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const checkRoomStatus = useCallback(async () => {
    if (!room) return;

    try {
      setChecking(true);

      const latestRoom = await getRoom(room.id);

      setRoom(latestRoom);

      // Backend द्वारा started_at सेट होने पर ही आगे बढ़ें।
      if (latestRoom.started_at) {
        onGameStart(latestRoom);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Room status check नहीं हो पाया।"
      );
    } finally {
      setChecking(false);
    }
  }, [room, onGameStart]);

  useEffect(() => {
    if (!room || room.started_at) return;

    const timer = window.setInterval(() => {
      void checkRoomStatus();
    }, 3000);

    return () => window.clearInterval(timer);
  }, [room, checkRoomStatus]);

  function handleRoomSelected(selectedRoom: WormRoom) {
    setError("");
    setRoom(selectedRoom);

    if (selectedRoom.started_at) {
      onGameStart(selectedRoom);
    }
  }

  function handleLeave() {
    setRoom(null);
    setError("");
  }

  if (!room) {
    return (
      <MultiplayerLobby
        onRoomSelected={handleRoomSelected}
        onBack={onBack}
      />
    );
  }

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
        <div className="worm-room-checking worm-room-error">
          {error}
        </div>
      )}
    </>
  );
}