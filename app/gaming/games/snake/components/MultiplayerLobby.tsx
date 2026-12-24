"use client";

import { useState } from "react";
import { WormRoom } from "../multiplayer/multiplayerTypes";
import {
  createRoom,
  joinRoom,
} from "../multiplayer/roomService";
import "./MultiplayerLobby.css";

interface Props {
  onRoomSelected: (room: WormRoom) => void;
  onBack: () => void;
}

export default function MultiplayerLobby({
  onRoomSelected,
  onBack,
}: Props) {
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreateRoom() {
    try {
      setLoading(true);
      setError("");

      const room = await createRoom();

      onRoomSelected(room);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Room create नहीं हो पाया।"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinRoom() {
    try {
      setLoading(true);
      setError("");

      if (!roomCode.trim()) {
        setError("पहले Room Code डालें।");
        return;
      }

      const room = await joinRoom(roomCode);

      onRoomSelected(room);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Room join नहीं हो पाया।"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="worm-lobby">
      <div className="worm-lobby-header">
        <button
          className="worm-back-button"
          onClick={onBack}
          disabled={loading}
        >
          ← Back
        </button>

        <div className="worm-brand">
          <span>THRONES</span>
          <small>MULTIPLAYER ARENA</small>
        </div>

        <div className="worm-online-badge">
          HUMAN PLAYERS
        </div>
      </div>

      <section className="worm-lobby-content">
        <div className="worm-lobby-title">
          <span className="worm-title-label">
            REAL-TIME MULTIPLAYER
          </span>

          <h1>
            PLAY WITH
            <br />
            <span>REAL PLAYERS</span>
          </h1>

          <p>
            Create a room or join your friends using a room code.
          </p>
        </div>

        <div className="worm-lobby-cards">
          <article className="worm-lobby-card">
            <div className="worm-card-icon">＋</div>

            <h2>Create Room</h2>

            <p>
              Host your own multiplayer room and invite other
              players.
            </p>

            <div className="worm-card-info">
              <span>2–10 PLAYERS</span>
              <span>NO AI BOTS</span>
            </div>

            <button
              className="worm-primary-button"
              onClick={handleCreateRoom}
              disabled={loading}
            >
              {loading ? "PLEASE WAIT..." : "CREATE ROOM"}
            </button>
          </article>

          <article className="worm-lobby-card">
            <div className="worm-card-icon">↗</div>

            <h2>Join Room</h2>

            <p>
              Enter your friend's room code and join the arena.
            </p>

            <input
              className="worm-room-input"
              type="text"
              placeholder="ENTER ROOM CODE"
              value={roomCode}
              maxLength={20}
              onChange={(event) =>
                setRoomCode(event.target.value.toUpperCase())
              }
              disabled={loading}
            />

            <button
              className="worm-secondary-button"
              onClick={handleJoinRoom}
              disabled={loading}
            >
              {loading ? "JOINING..." : "JOIN ROOM"}
            </button>
          </article>
        </div>

        {error && (
          <div className="worm-error-message">
            {error}
          </div>
        )}

        <div className="worm-lobby-footer">
          <span>● HUMAN MULTIPLAYER</span>
          <span>● SECURE ROOM SYSTEM</span>
          <span>● THRONES ARENA</span>
        </div>
      </section>
    </main>
  );
}