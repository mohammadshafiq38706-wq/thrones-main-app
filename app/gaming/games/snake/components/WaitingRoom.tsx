"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  WormRoom,
  WormRoomPlayer,
} from "../multiplayer/multiplayerTypes";

import {
  getCurrentUser,
  getRoom,
  getRoomPlayers,
  getRoomPlayerProfiles,
  leaveRoom,
  setPlayerReady,
  subscribeToRoom,
  type WormPlayerProfile,
} from "../multiplayer/roomService";

import "./MultiplayerLobby.css";

interface Props {
  room: WormRoom;
  onLeave: () => void;
}

export default function WaitingRoom({
  room,
  onLeave,
}: Props) {
  const [players, setPlayers] = useState<WormRoomPlayer[]>([]);

  const [profiles, setProfiles] = useState<
    Record<string, WormPlayerProfile>
  >({});

  const [currentUserId, setCurrentUserId] = useState("");

  const [currentRoom, setCurrentRoom] = useState(room);

  const [loading, setLoading] = useState(true);
  const [readyLoading, setReadyLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const mountedRef = useRef(false);
  const refreshingRef = useRef(false);
  const readyRef = useRef(false);
  const leavingRef = useRef(false);

  const refreshRoom = useCallback(async () => {
    if (!mountedRef.current || refreshingRef.current) {
      return;
    }

    refreshingRef.current = true;

    try {
      const [roomData, playerData] = await Promise.all([
        getRoom(room.id),
        getRoomPlayers(room.id),
      ]);

      if (!mountedRef.current) return;

      const profileData = await getRoomPlayerProfiles(
        playerData.map((player) => player.user_id)
      );

      if (!mountedRef.current) return;

      const profileMap: Record<string, WormPlayerProfile> = {};

      profileData.forEach((profile) => {
        profileMap[profile.id] = profile;
      });

      setCurrentRoom(roomData);
      setPlayers(playerData);
      setProfiles(profileMap);
      setError("");
    } catch (err) {
      if (!mountedRef.current) return;

      setError(
        err instanceof Error
          ? err.message
          : "Room information load नहीं हो पाई।"
      );
    } finally {
      refreshingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [room.id]);

  // =====================================================
  // INITIALIZE WAITING ROOM
  // =====================================================

  useEffect(() => {
    mountedRef.current = true;

    let unsubscribe: (() => void) | undefined;

    let intervalId: ReturnType<typeof setInterval> | undefined;

    async function initialize() {
      try {
        const user = await getCurrentUser();

        if (!mountedRef.current) return;

        setCurrentUserId(user.id);

        await refreshRoom();
      } catch (err) {
        if (!mountedRef.current) return;

        setError(
          err instanceof Error
            ? err.message
            : "Login required."
        );

        setLoading(false);
      }
    }

    void initialize();

    // Realtime updates
    unsubscribe = subscribeToRoom(
      room.id,
      () => {
        void refreshRoom();
      }
    );

    // Fallback polling in case Realtime disconnects
    intervalId = setInterval(() => {
      void refreshRoom();
    }, 3000);

    return () => {
      mountedRef.current = false;

      unsubscribe?.();

      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [room.id, refreshRoom]);

  // =====================================================
  // READY
  // =====================================================

  async function handleReady() {
    if (
      readyRef.current ||
      leavingRef.current ||
      !currentUserId
    ) {
      return;
    }

    readyRef.current = true;

    try {
      setReadyLoading(true);
      setError("");

      await setPlayerReady(room.id);

      await refreshRoom();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ready status update नहीं हुआ।"
      );
    } finally {
      readyRef.current = false;

      if (mountedRef.current) {
        setReadyLoading(false);
      }
    }
  }

  // =====================================================
  // LEAVE ROOM
  // =====================================================

  async function handleLeave() {
    if (leavingRef.current || readyRef.current) {
      return;
    }

    leavingRef.current = true;

    try {
      setLeaving(true);
      setError("");

      await leaveRoom(room.id);

      if (mountedRef.current) {
        onLeave();
      }
    } catch (err) {
      leavingRef.current = false;

      if (!mountedRef.current) return;

      setError(
        err instanceof Error
          ? err.message
          : "Room छोड़ने में समस्या हुई।"
      );

      setLeaving(false);
    }
  }

  // =====================================================
  // COPY ROOM CODE
  // =====================================================

  async function copyRoomCode() {
    try {
      const code = currentRoom.room_code;

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const input = document.createElement("textarea");

        input.value = code;
        input.style.position = "fixed";
        input.style.opacity = "0";

        document.body.appendChild(input);

        input.select();

        const successful = document.execCommand("copy");

        document.body.removeChild(input);

        if (!successful) {
          throw new Error("Copy failed");
        }
      }

      setCopied(true);

      window.setTimeout(() => {
        if (mountedRef.current) {
          setCopied(false);
        }
      }, 2000);
    } catch {
      setError("Room Code copy नहीं हो पाया।");
    }
  }

  // =====================================================
  // PLAYER INFORMATION
  // =====================================================

  const currentPlayer = players.find(
    (player) => player.user_id === currentUserId
  );

  const isReady =
    currentPlayer?.player_status?.toLowerCase() === "ready";

  const isHost =
    currentRoom.host_id === currentUserId;

  const readyCount = players.filter(
    (player) =>
      player.player_status?.toLowerCase() === "ready"
  ).length;

  const waitingCount = Math.max(
    0,
    players.length - readyCount
  );

  const roomStatus =
    currentRoom.status?.toUpperCase() || "WAITING";

  const canReady =
    !loading &&
    !readyLoading &&
    !leaving &&
    !isReady &&
    !!currentPlayer &&
    currentRoom.status?.toLowerCase() === "waiting";

  // =====================================================
  // UI
  // =====================================================

  return (
    <main className="worm-lobby">

      {/* HEADER */}

      <div className="worm-lobby-header">

        <div className="worm-brand">
          <span>THRONES</span>
          <small>MULTIPLAYER ARENA</small>
        </div>

        <div className="worm-online-badge">
          {roomStatus}
        </div>

      </div>

      <section className="worm-waiting-content">

        {/* TITLE */}

        <div className="worm-waiting-title">

          <span className="worm-title-label">
            MULTIPLAYER ROOM
          </span>

          <h1>
            WAITING
            <br />
            <span>ROOM</span>
          </h1>

          <p>
            Invite your friends and get ready to play.
          </p>

        </div>

        {/* ROOM CODE */}

        <div className="worm-room-code-card">

          <span>YOUR ROOM CODE</span>

          <strong>
            {currentRoom.room_code}
          </strong>

          <button
            type="button"
            onClick={() => void copyRoomCode()}
            disabled={leaving}
          >
            {copied ? "COPIED ✓" : "COPY CODE"}
          </button>

        </div>

        {/* PLAYER PANEL */}

        <div className="worm-player-panel">

          <div className="worm-panel-heading">

            <h2>Players</h2>

            <span>
              {players.length}/{currentRoom.max_players}
            </span>

          </div>

          {/* READY SUMMARY */}

          <div className="worm-ready-summary">

            <div>
              <span>READY PLAYERS</span>

              <strong>
                {readyCount}/{players.length}
              </strong>
            </div>

            <div>
              <span>WAITING PLAYERS</span>

              <strong>
                {waitingCount}
              </strong>
            </div>

          </div>

          {/* PLAYER LIST */}

          {loading ? (
            <div className="worm-loading">
              Loading players...
            </div>
          ) : (
            <div className="worm-player-list">

              {players.map((player, index) => {
                const profile = profiles[player.user_id];

                const ready =
                  player.player_status?.toLowerCase() === "ready";

                const host =
                  player.user_id === currentRoom.host_id;

                const mine =
                  player.user_id === currentUserId;

                const displayName =
                  profile?.display_name ||
                  profile?.username ||
                  `Player ${index + 1}`;

                return (
                  <div
                    className="worm-player-row"
                    key={player.id}
                  >

                    {/* AVATAR */}

                    <div className="worm-player-avatar">

                      {profile?.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt={displayName}
                          className="worm-profile-avatar"
                        />
                      ) : (
                        <span>
                          {displayName
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}

                    </div>

                    {/* PLAYER DETAILS */}

                    <div className="worm-player-details">

                      <strong>
                        {displayName}

                        {mine ? " (You)" : ""}

                        {host ? " 👑" : ""}
                      </strong>

                      <small>
                        {profile?.username
                          ? `@${profile.username}`
                          : host
                            ? "ROOM HOST"
                            : "PLAYER"}
                      </small>

                    </div>

                    {/* SCORE */}

                    <div className="worm-player-stats">

                      <strong>
                        {Number(
                          player.score || 0
                        ).toLocaleString()}
                      </strong>

                      <small>SCORE</small>

                    </div>

                    {/* RANK */}

                    <div className="worm-player-rank">
                      {player.player_rank
                        ? `#${player.player_rank}`
                        : "—"}
                    </div>

                    {/* READY STATUS */}

                    <div
                      className={
                        ready
                          ? "worm-player-ready"
                          : "worm-player-not-ready"
                      }
                    >
                      {ready ? "READY ✓" : "WAITING"}
                    </div>

                  </div>
                );
              })}

              {players.length === 0 && (
                <div className="worm-loading">
                  No players found.
                </div>
              )}

            </div>
          )}

        </div>

        {/* ROOM INFORMATION */}

        <div className="worm-room-status">

          <div>
            <span>ROOM STATUS</span>

            <strong>
              {roomStatus}
            </strong>
          </div>

          <div>
            <span>YOUR ROLE</span>

            <strong>
              {isHost ? "HOST" : "PLAYER"}
            </strong>
          </div>

          <div>
            <span>AI BOTS</span>

            <strong>DISABLED</strong>
          </div>

        </div>

        {/* ERROR */}

        {error && (
          <div className="worm-error-message">
            {error}
          </div>
        )}

        {/* ACTIONS */}

        <div className="worm-waiting-actions">

          <button
            type="button"
            className="worm-primary-button"
            onClick={() => void handleReady()}
            disabled={!canReady}
          >
            {readyLoading
              ? "UPDATING..."
              : isReady
                ? "YOU ARE READY ✓"
                : currentRoom.status?.toLowerCase() !== "waiting"
                  ? "ROOM STARTING..."
                  : "I AM READY"}
          </button>

          <button
            type="button"
            className="worm-leave-button"
            onClick={() => void handleLeave()}
            disabled={leaving || readyLoading}
          >
            {leaving
              ? "LEAVING..."
              : "LEAVE ROOM"}
          </button>

        </div>

        {/* FOOTER */}

        <p className="worm-waiting-note">
          Game start is controlled by the existing backend room workflow.
        </p>

      </section>

    </main>
  );
}