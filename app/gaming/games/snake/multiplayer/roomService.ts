// =====================================================
// THRONES WORMS ARENA
// MULTIPLAYER ROOM SERVICE
// MIDNIGHT ROYAL EDITION
// =====================================================

import { supabase } from "../../../../lib/supabase";

import type {
  WormRoom,
  WormRoomPlayer,
  WormPlayerPosition,
} from "./multiplayerTypes";

// =====================================================
// TYPES
// =====================================================

export interface WormPlayerProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

interface CreateRoomResponse {
  success?: boolean;
  room_id?: string;
  room_code?: string;
  ai_bots_enabled?: boolean;
  status?: string;
}

// =====================================================
// CONSTANTS
// =====================================================

const MAX_ROOM_PLAYERS = 10;
const MIN_ROOM_PLAYERS = 2;

// =====================================================
// CURRENT USER
// =====================================================

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user) {
    throw new Error(
      "Multiplayer खेलने के लिए पहले Login करें।"
    );
  }

  return user;
}

// =====================================================
// PLAYER PROFILES
// =====================================================

export async function getRoomPlayerProfiles(
  userIds: string[]
): Promise<WormPlayerProfile[]> {
  const uniqueIds = [
    ...new Set(userIds.filter(Boolean)),
  ];

  if (uniqueIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, avatar_url"
    )
    .in("id", uniqueIds);

  if (error) throw error;

  return (data || []) as WormPlayerProfile[];
}

// =====================================================
// CREATE ROOM
// =====================================================

export async function createRoom(): Promise<WormRoom> {
  await getCurrentUser();

  const { data, error } = await supabase.rpc(
    "worm_create_room",
    {
      p_game_mode: "classic",
      p_min_players: MIN_ROOM_PLAYERS,
      p_max_players: MAX_ROOM_PLAYERS,
    }
  );

  if (error) throw error;

  const result = data as CreateRoomResponse | null;

  if (
    !result ||
    result.success !== true ||
    !result.room_id
  ) {
    throw new Error(
      "Room Creation सफल नहीं हुआ।"
    );
  }

  // Human-only room verification.

  if (result.ai_bots_enabled !== false) {
    throw new Error(
      "AI Bots enabled हैं। Human-only Room स्वीकार नहीं किया जा सकता।"
    );
  }

  const { data: room, error: roomError } =
    await supabase
      .from("worm_rooms")
      .select("*")
      .eq("id", result.room_id)
      .single();

  if (roomError) throw roomError;

  if (!room) {
    throw new Error(
      "Room बनाया गया, लेकिन उसकी जानकारी नहीं मिली।"
    );
  }

  if (room.ai_bots_enabled !== false) {
    throw new Error(
      "यह Room Human-only नहीं है।"
    );
  }

  return room as WormRoom;
}

// =====================================================
// JOIN ROOM
// =====================================================

export async function joinRoom(
  roomCode: string
): Promise<WormRoom> {
  const user = await getCurrentUser();

  const cleanCode = roomCode
    .trim()
    .toUpperCase();

  if (!cleanCode) {
    throw new Error("Room Code डालें।");
  }

  const { error } = await supabase.rpc(
    "worm_join_room",
    {
      p_room_code: cleanCode,
    }
  );

  if (error) throw error;

  const { data: room, error: roomError } =
    await supabase
      .from("worm_rooms")
      .select("*")
      .eq("room_code", cleanCode)
      .single();

  if (roomError) throw roomError;

  if (!room) {
    throw new Error("Room नहीं मिला।");
  }

  if (room.ai_bots_enabled !== false) {
    throw new Error(
      "AI Bots वाला Room स्वीकार नहीं किया जा सकता।"
    );
  }

  // Verify player registration.

  const {
    data: participant,
    error: participantError,
  } = await supabase
    .from("worm_room_players")
    .select("id, player_status")
    .eq("room_id", room.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (participantError) {
    throw participantError;
  }

  if (!participant) {
    throw new Error(
      "Room Join हुआ, लेकिन Player Registration नहीं मिला।"
    );
  }

  return room as WormRoom;
}

// =====================================================
// GET ROOM
// =====================================================

export async function getRoom(
  roomId: string
): Promise<WormRoom> {
  if (!roomId) {
    throw new Error("Room ID missing.");
  }

  const { data, error } = await supabase
    .from("worm_rooms")
    .select("*")
    .eq("id", roomId)
    .single();

  if (error) throw error;

  if (!data) {
    throw new Error("Room नहीं मिला।");
  }

  return data as WormRoom;
}

// =====================================================
// GET ROOM PLAYERS
// =====================================================

export async function getRoomPlayers(
  roomId: string
): Promise<WormRoomPlayer[]> {
  if (!roomId) {
    throw new Error("Room ID missing.");
  }

  const { data, error } = await supabase
    .from("worm_room_players")
    .select("*")
    .eq("room_id", roomId)
    .neq("player_status", "left")
    .order("joined_at", {
      ascending: true,
    });

  if (error) throw error;

  return (data || []) as WormRoomPlayer[];
}

// =====================================================
// GET ROOM POSITIONS
// =====================================================

export async function getRoomPositions(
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

  if (error) throw error;

  return (data || []) as WormPlayerPosition[];
}

// =====================================================
// PLAYER READY
// =====================================================

export async function setPlayerReady(
  roomId: string
): Promise<void> {
  if (!roomId) {
    throw new Error("Room ID missing.");
  }

  const { error } = await supabase.rpc(
    "worm_set_player_ready",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

// =====================================================
// LEAVE ROOM
// =====================================================

export async function leaveRoom(
  roomId: string
): Promise<void> {
  if (!roomId) {
    throw new Error("Room ID missing.");
  }

  const { error } = await supabase.rpc(
    "worm_leave_room",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

// =====================================================
// REALTIME ROOM SUBSCRIPTION
// =====================================================

export function subscribeToRoom(
  roomId: string,
  onUpdate: () => void
): () => void {
  if (!roomId) {
    return () => {};
  }

  let active = true;

  let refreshTimer: ReturnType<
    typeof setTimeout
  > | null = null;

  // Debounce rapid database events.

  function notifyUpdate() {
    if (!active) return;

    if (refreshTimer) {
      clearTimeout(refreshTimer);
    }

    refreshTimer = setTimeout(() => {
      if (active) {
        onUpdate();
      }
    }, 100);
  }

  const channel = supabase
    .channel(`worm-room-${roomId}`)

    // ROOM CHANGES

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "worm_rooms",
        filter: `id=eq.${roomId}`,
      },
      notifyUpdate
    )

    // PLAYER JOIN / LEAVE / READY

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "worm_room_players",
        filter: `room_id=eq.${roomId}`,
      },
      notifyUpdate
    )

    // LIVE PLAYER POSITIONS

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "worm_room_player_states",
        filter: `room_id=eq.${roomId}`,
      },
      notifyUpdate
    )

    .subscribe();

  // CLEANUP

  return () => {
    active = false;

    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }

    void supabase.removeChannel(channel);
  };
}

// =====================================================
// END ROOM SERVICE
// =====================================================