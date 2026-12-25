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
const MIN_DIRECTION_LENGTH = 0.5;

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

  const directionLength = Math.hypot(
    directionX,
    directionY
  );

  if (
    directionLength < MIN_DIRECTION_LENGTH
  ) {
    throw new Error(
      "Player direction is invalid."
    );
  }
}

// =====================================================
// AUTHENTICATION
// =====================================================

async function verifyAuthentication(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error(
      "Please login to play multiplayer."
    );
  }

  return user.id;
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
  if (!roomId || typeof roomId !== "string") {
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

  await verifyAuthentication();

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

    throw new Error(
      error.message ||
      "Player position synchronization failed."
    );
  }
}

// =====================================================
// FETCH PLAYER POSITIONS
// =====================================================

export async function fetchPlayerPositions(
  roomId: string
): Promise<WormPlayerPosition[]> {
  if (!roomId || typeof roomId !== "string") {
    throw new Error(
      "Room ID missing."
    );
  }

  await verifyAuthentication();

  const { data, error } = await supabase
    .from("worm_room_player_states")
    .select(`
      room_id,
      user_id,
      x,
      y,
      direction_x,
      direction_y,
      alive,
      updated_at
    `)
    .eq("room_id", roomId)
    .order("updated_at", {
      ascending: true,
    });

  if (error) {
    console.error(
      "[THRONES] Fetch player positions failed:",
      error.message
    );

    throw new Error(
      error.message ||
      "Unable to fetch player positions."
    );
  }

  if (!data || data.length === 0) {
    return [];
  }

  // =================================================
  // VALIDATE RECEIVED DATA
  // =================================================

  const validPositions: WormPlayerPosition[] = [];

  for (const player of data) {
    if (
      !player.user_id ||
      !player.room_id ||
      player.room_id !== roomId ||
      typeof player.alive !== "boolean" ||
      typeof player.updated_at !== "string"
    ) {
      continue;
    }

    try {
      validatePosition(
        player.x,
        player.y,
        player.direction_x,
        player.direction_y
      );

      validPositions.push({
        room_id: player.room_id,
        user_id: player.user_id,
        x: player.x,
        y: player.y,
        direction_x: player.direction_x,
        direction_y: player.direction_y,
        alive: player.alive,
        updated_at: player.updated_at,
      });

    } catch {
      // Ignore invalid player records.
      continue;
    }
  }

  return validPositions;
}

// =====================================================
// END PLAYER STATE SERVICE
// =====================================================