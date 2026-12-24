"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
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
  WormPlayerProfile,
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

  const refreshRoom = useCallback(async () => {
    try {
      const [roomData, playerData] = await Promise.all([
        getRoom(room.id),
        getRoomPlayers(room.id),
      ]);

      const profileData = await getRoomPlayerProfiles(
        playerData.map((player) => player.user_id)
      );

      const profileMap: Record<string, WormPlayerProfile> = {};

      profileData.forEach((profile) => {
        profileMap[profile.id] = profile;
      });

      setCurrentRoom(roomData);
      setPlayers(playerData);
      setProfiles(profileMap);

      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Room information load नहीं हो पाई।"
      );
    } finally {
      setLoading(false);
    }
  }, [room.id]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const user = await getCurrentUser();

        if (!active) return;

        setCurrentUserId(user.id);

        await refreshRoom();
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Login required."
        );

        setLoading(false);
      }
    }

    void initialize();

    const unsubscribe = subscribeToRoom(
      room.id,
      () => {
        void refreshRoom();
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [room.id, refreshRoom]);

  async function handleReady() {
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
      setReadyLoading(false);
    }
  }

  async function handleLeave() {
    try {
      setLeaving(true);
      setError("");

      await leaveRoom(room.id);
      onLeave();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Room छोड़ने में समस्या हुई।"
      );

      setLeaving(false);
    }
  }

  async function copyRoomCode() {
    try {
      await navigator.clipboard.writeText(
        currentRoom.room_code
      );

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setError("Room Code copy नहीं हो पाया।");
    }
  }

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

  return (
    <main className="worm-lobby">

      <div className="worm-lobby-header">
        <div className="worm-brand">
          <span>THRONES</span>
          <small>MULTIPLAYER ARENA</small>
        </div>

        <div className="worm-online-badge">
          {currentRoom.status.toUpperCase()}
        </div>
      </div>

      <section className="worm-waiting-content">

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

        <div className="worm-room-code-card">
          <span>YOUR ROOM CODE</span>

          <strong>{currentRoom.room_code}</strong>

          <button onClick={() => void copyRoomCode()}>
            {copied ? "COPIED ✓" : "COPY CODE"}
          </button>
        </div>

        <div className="worm-player-panel">

          <div className="worm-panel-heading">
            <h2>Players</h2>

            <span>
              {players.length}/{currentRoom.max_players}
            </span>
          </div>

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
                {players.length - readyCount}
              </strong>
            </div>
          </div>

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

                    <div className="worm-player-avatar">
                      {profile?.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt={displayName}
                          className="worm-profile-avatar"
                        />
                      ) : (
                        <span>
                          {displayName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>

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

                    <div className="worm-player-stats">
                      <strong>
                        {Number(player.score || 0).toLocaleString()}
                      </strong>

                      <small>SCORE</small>
                    </div>

                    <div className="worm-player-rank">
                      {player.player_rank
                        ? `#${player.player_rank}`
                        : "—"}
                    </div>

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

        <div className="worm-room-status">
          <div>
            <span>ROOM STATUS</span>
            <strong>
              {currentRoom.status.toUpperCase()}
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

        {error && (
          <div className="worm-error-message">
            {error}
          </div>
        )}

        <div className="worm-waiting-actions">

          <button
            className="worm-primary-button"
            onClick={handleReady}
            disabled={
              loading ||
              readyLoading ||
              leaving ||
              isReady ||
              !currentPlayer
            }
          >
            {readyLoading
              ? "UPDATING..."
              : isReady
                ? "YOU ARE READY ✓"
                : "I AM READY"}
          </button>

          <button
            className="worm-leave-button"
            onClick={handleLeave}
            disabled={leaving || readyLoading}
          >
            {leaving ? "LEAVING..." : "LEAVE ROOM"}
          </button>

        </div>

        <p className="worm-waiting-note">
          Game start is controlled by the existing backend room workflow.
        </p>

      </section>
    </main>
  );
}