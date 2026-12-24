"use client";

import { useState } from "react";

interface Props {
  loading: boolean;
  error: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onBack: () => void;
}

export default function MultiplayerLobby({
  loading,
  error,
  onCreateRoom,
  onJoinRoom,
  onBack,
}: Props) {
  const [roomCode, setRoomCode] = useState("");

  return (
    <div className="worm-multiplayer-overlay">
      <div className="worm-multiplayer-card">

        <div className="worm-mp-brand">
          THRONES
        </div>

        <h1>WORMS MULTIPLAYER</h1>

        <p>
          Play together with real THRONES players.
        </p>

        <button
          className="worm-mp-primary"
          disabled={loading}
          onClick={onCreateRoom}
        >
          {loading ? "PLEASE WAIT..." : "CREATE ROOM"}
        </button>

        <div className="worm-mp-divider">
          OR JOIN FRIENDS
        </div>

        <input
          type="text"
          value={roomCode}
          maxLength={12}
          placeholder="ENTER ROOM CODE"
          onChange={(event) =>
            setRoomCode(
              event.target.value.toUpperCase()
            )
          }
        />

        <button
          className="worm-mp-secondary"
          disabled={loading || !roomCode.trim()}
          onClick={() => onJoinRoom(roomCode)}
        >
          JOIN ROOM
        </button>

        {error && (
          <div className="worm-mp-error">
            {error}
          </div>
        )}

        <button
          className="worm-mp-back"
          onClick={onBack}
        >
          BACK
        </button>

      </div>
    </div>
  );
}