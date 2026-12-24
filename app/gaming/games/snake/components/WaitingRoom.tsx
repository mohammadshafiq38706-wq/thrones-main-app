"use client";

import {
  WormRoom,
  WormRoomPlayer,
} from "../multiplayer/multiplayerTypes";

interface Props {
  room: WormRoom;
  players: WormRoomPlayer[];
  currentUserId: string;
  loading: boolean;
  onReady: () => void;
  onLeave: () => void;
}

export default function WaitingRoom({
  room,
  players,
  currentUserId,
  loading,
  onReady,
  onLeave,
}: Props) {
  const currentPlayer = players.find(
    (player) => player.user_id === currentUserId
  );

  const isReady =
    currentPlayer?.player_status === "ready";

  return (
    <div className="worm-multiplayer-overlay">
      <div className="worm-multiplayer-card worm-waiting-card">

        <div className="worm-mp-brand">
          THRONES
        </div>

        <h1>WAITING ROOM</h1>

        <div className="worm-room-code">
          ROOM CODE
          <strong>{room.room_code}</strong>
        </div>

        <div className="worm-player-count">
          PLAYERS: {players.length}/{room.max_players}
        </div>

        <div className="worm-player-list">

          {players.map((player, index) => (
            <div
              className="worm-player-row"
              key={player.id}
            >
              <div>
                <span className="worm-player-number">
                  {index + 1}
                </span>

                <span className="worm-player-id">
                  {player.user_id === currentUserId
                    ? "YOU"
                    : `PLAYER ${index + 1}`}
                </span>

                {player.user_id === room.host_id && (
                  <span className="worm-host-badge">
                    HOST
                  </span>
                )}
              </div>

              <span
                className={
                  player.player_status === "ready"
                    ? "worm-ready"
                    : "worm-not-ready"
                }
              >
                {player.player_status.toUpperCase()}
              </span>
            </div>
          ))}

          {players.length === 0 && (
            <p>Waiting for players...</p>
          )}

        </div>

        <button
          className="worm-mp-primary"
          disabled={loading || isReady}
          onClick={onReady}
        >
          {loading
            ? "PLEASE WAIT..."
            : isReady
              ? "YOU ARE READY"
              : "I AM READY"}
        </button>

        <p className="worm-waiting-message">
          Waiting for other players...
        </p>

        <button
          className="worm-mp-back"
          onClick={onLeave}
        >
          LEAVE ROOM
        </button>

      </div>
    </div>
  );
}