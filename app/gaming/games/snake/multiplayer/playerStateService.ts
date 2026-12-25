// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER PLAYER STATE SERVICE
// MIDNIGHT ROYAL EDITION
// =====================================================

import { supabase } from "../../../../lib/supabase";

import type {
  WormPlayerPosition,
} from "./multiplayerTypes";

// =====================================================
// CONFIGURATION
// =====================================================

const ARENA_LIMIT = 5000;

const MAX_DIRECTION_VALUE = 1.1;

// =====================================================
// POSITION VALIDATION
// =====================================================

function validatePosition(
  x: number,
  y: number,
  directionX: number,
  directionY: number
): void {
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
    x < 0 ||
    y < 0 ||
    x > ARENA_LIMIT ||
    y > ARENA_LIMIT
  ) {
    throw new Error(
      "Player position is outside the arena."
    );
  }

  if (
    Math.abs(directionX) > MAX_DIRECTION_VALUE ||
    Math.abs(directionY) > MAX_DIRECTION_VALUE
  ) {
    throw new Error(
      "Invalid player direction."
    );
  }

  const directionLength = Math.sqrt(
    directionX * directionX +
    directionY * directionY
  );

  if (directionLength < 0.5) {
    throw new Error(
      "Player direction is invalid."
    );
  }
}

// =====================================================
// SEND PLAYER POSITION
// =====================================================

export async function sendPlayerPosition(
  roomId: string,
  x: number,
  y: number,
  directionX: number,
  directionY: number,
  alive: boolean
): Promise<void> {
  if (!roomId) {
    throw new Error(
      "Room ID missing."
    );
  }

  if (typeof alive !== "boolean") {
    throw new Error(
      "Invalid player status."
    );
  }

  validatePosition(
    x,
    y,
    directionX,
    directionY
  );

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
    console.error(
      "[THRONES] Position synchronization failed:",
      error.message
    );

    throw error;
  }
}

// =====================================================
// FETCH PLAYER POSITIONS
// =====================================================

export async function fetchPlayerPositions(
  roomId: string
): Promise<WormPlayerPosition[]> {
  if (!roomId) {
    throw new Error(
      "Room ID missing."
    );
  }

  const { data, error } = await supabase
    .from("worm_room_player_states")
    .select(
      `
        room_id,
        user_id,
        x,
        y,
        direction_x,
        direction_y,
        alive,
        updated_at
      `
    )
    .eq("room_id", roomId);

  if (error) {
    console.error(
      "[THRONES] Fetch player positions failed:",
      error.message
    );

    throw error;
  }

  const positions = (data || []) as WormPlayerPosition[];

  // ===============================================
  // VALIDATE RECEIVED DATA
  // ===============================================

  return positions.filter((player) => {
    if (
      !player.user_id ||
      !player.room_id ||
      typeof player.alive !== "boolean"
    ) {
      return false;
    }

    try {
      validatePosition(
        player.x,
        player.y,
        player.direction_x,
        player.direction_y
      );

      return true;
    } catch {
      return false;
    }
  });
}

// =====================================================
// END PLAYER STATE SERVICE
// =====================================================