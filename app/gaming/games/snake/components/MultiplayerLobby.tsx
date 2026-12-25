"use client";

// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER LOBBY
// MIDNIGHT ROYAL EDITION
// REAL HUMAN PLAYERS ONLY
// =====================================================

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import type {
  WormRoom,
} from "../multiplayer/multiplayerTypes";

import {
  createRoom,
  joinRoom,
} from "../multiplayer/roomService";

import "./MultiplayerLobby.css";

// =====================================================
// PROPS
// =====================================================

interface Props {
  onRoomSelected: (room: WormRoom) => void;
  onBack: () => void;
}

// =====================================================
// COMPONENT
// =====================================================

export default function MultiplayerLobby({
  onRoomSelected,
  onBack,
}: Props) {
  // ===================================================
  // STATE
  // ===================================================

  const [roomCode, setRoomCode] = useState("");

  const [loading, setLoading] = useState(false);

  const [loadingAction, setLoadingAction] = useState<
    "create" | "join" | null
  >(null);

  const [error, setError] = useState("");

  const requestRef = useRef(false);

  // ===================================================
  // HUMAN ROOM VALIDATION
  // ===================================================

  function validateRoom(room: WormRoom): void {
    if (!room || !room.id || !room.room_code) {
      throw new Error(
        "Invalid Room Details प्राप्त हुए।"
      );
    }

    if (room.ai_bots_enabled !== false) {
      throw new Error(
        "यह Human-only Multiplayer Room नहीं है।"
      );
    }

    if (
      room.max_players < 2 ||
      room.max_players > 10
    ) {
      throw new Error(
        "Room player configuration invalid है।"
      );
    }
  }

  // ===================================================
  // ERROR HANDLER
  // ===================================================

  function getErrorMessage(err: unknown): string {
    return err instanceof Error
      ? err.message
      : "कुछ गलत हुआ। कृपया दोबारा कोशिश करें।";
  }

  // ===================================================
  // CREATE ROOM
  // ===================================================

  async function handleCreateRoom() {
    if (requestRef.current) return;

    requestRef.current = true;

    try {
      setLoading(true);
      setLoadingAction("create");
      setError("");

      const room = await createRoom();

      validateRoom(room);

      onRoomSelected(room);

    } catch (err) {
      setError(getErrorMessage(err));

    } finally {
      requestRef.current = false;

      setLoading(false);
      setLoadingAction(null);
    }
  }

  // ===================================================
  // JOIN ROOM
  // ===================================================

  async function handleJoinRoom(
    event?: FormEvent<HTMLFormElement>
  ) {
    event?.preventDefault();

    if (requestRef.current) return;

    const cleanCode = roomCode
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");

    if (!cleanCode) {
      setError("पहले Room Code डालें।");
      return;
    }

    requestRef.current = true;

    try {
      setLoading(true);
      setLoadingAction("join");
      setError("");

      const room = await joinRoom(cleanCode);

      validateRoom(room);

      onRoomSelected(room);

    } catch (err) {
      setError(getErrorMessage(err));

    } finally {
      requestRef.current = false;

      setLoading(false);
      setLoadingAction(null);
    }
  }

  // ===================================================
  // ROOM CODE INPUT
  // ===================================================

  function handleRoomCodeChange(value: string) {
    const cleanValue = value
      .toUpperCase()
      .replace(/\s+/g, "");

    setRoomCode(cleanValue);

    if (error) {
      setError("");
    }
  }

  // ===================================================
  // UI
  // ===================================================

  return (
    <main className="worm-lobby">

      {/* HEADER */}

      <div className="worm-lobby-header">

        <button
          type="button"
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

      {/* MAIN CONTENT */}

      <section className="worm-lobby-content">

        {/* TITLE */}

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

        {/* ROOM CARDS */}

        <div className="worm-lobby-cards">

          {/* CREATE ROOM */}

          <article className="worm-lobby-card">

            <div className="worm-card-icon">
              ＋
            </div>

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
              type="button"
              className="worm-primary-button"
              onClick={handleCreateRoom}
              disabled={loading}
            >
              {loadingAction === "create"
                ? "CREATING ROOM..."
                : "CREATE ROOM"}
            </button>

          </article>

          {/* JOIN ROOM */}

          <article className="worm-lobby-card">

            <div className="worm-card-icon">
              ↗
            </div>

            <h2>Join Room</h2>

            <p>
              Enter your friend's room code and join the arena.
            </p>

            <form onSubmit={handleJoinRoom}>

              <input
                className="worm-room-input"
                type="text"
                placeholder="ENTER ROOM CODE"
                value={roomCode}
                maxLength={20}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) =>
                  handleRoomCodeChange(event.target.value)
                }
                disabled={loading}
                aria-label="Room code"
              />

              <button
                type="submit"
                className="worm-secondary-button"
                disabled={loading || !roomCode.trim()}
              >
                {loadingAction === "join"
                  ? "JOINING ROOM..."
                  : "JOIN ROOM"}
              </button>

            </form>

          </article>

        </div>

        {/* ERROR */}

        {error && (
          <div
            className="worm-error-message"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* FOOTER */}

        <div className="worm-lobby-footer">

          <span>● HUMAN MULTIPLAYER</span>

          <span>● SECURE ROOM SYSTEM</span>

          <span>● THRONES ARENA</span>

        </div>

      </section>

    </main>
  );
}

// =====================================================
// END MULTIPLAYER LOBBY
// =====================================================