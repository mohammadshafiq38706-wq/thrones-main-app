import { supabase } from "../../../../lib/supabase";

import { WormPlayerPosition } from "./multiplayerTypes";

// ==========================================
// POSITION VALIDATION
// ==========================================

function validatePosition(
  x: number,
  y: number,
  directionX: number,
  directionY: number
) {
  const values = [
    x,
    y,
    directionX,
    directionY,
  ];

  if (!values.every(Number.isFinite)) {
    throw new Error(
      "Invalid player position received."
    );
  }

  if (
    Math.abs(x) > 5000 ||
    Math.abs(y) > 5000
  ) {
    throw new Error(
      "Player position is outside the arena."
    );
  }
}

// ==========================================
// SEND PLAYER POSITION
// ==========================================

export async function sendPlayerPosition(
  roomId: string,
  x: number,
  y: number,
  directionX: number,
  directionY: number,
  alive: boolean
): Promise<void> {
  if (!roomId) {
    throw new Error("Room ID missing.");
  }

  validatePosition(
    x,
    y,
    directionX,
    directionY
  );

  if (typeof alive !== "boolean") {
    throw new Error("Invalid player status.");
  }

  const { error } = await supabase.rpc(
    "worm_update_player_position",
    {
      p_room_id: roomId,
      p_x: x,
      p_y: y,
      p_direction_x: directionX,
      p_direction_y: directionY,
      p_alive: alive,
    }
  );

  if (error) {
    throw error;
  }
}

// ==========================================
// FETCH PLAYER POSITIONS
// ==========================================

export async function fetchPlayerPositions(
  roomId: string
): Promise<WormPlayerPosition[]> {
  if (!roomId) {
    throw new Error("Room ID missing.");
  }

  const { data, error } = await supabase
    .from("worm_room_player_states")
    .select(
      "room_id, user_id, x, y, direction_x, direction_y, alive, updated_at"
    )
    .eq("room_id", roomId);

  if (error) {
    throw error;
  }

  return (data || []) as WormPlayerPosition[];
}