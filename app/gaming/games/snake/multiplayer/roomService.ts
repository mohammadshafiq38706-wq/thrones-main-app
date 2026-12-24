import { supabase } from "../../../../lib/supabase";

import {
  WormRoom,
  WormRoomPlayer,
  WormPlayerPosition,
} from "./multiplayerTypes";

// ==========================================
// TYPES
// ==========================================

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

// ==========================================
// CURRENT USER
// ==========================================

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

// ==========================================
// PLAYER PROFILES
// ==========================================

export async function getRoomPlayerProfiles(
  userIds: string[]
): Promise<WormPlayerProfile[]> {
  const uniqueIds = [...new Set(userIds)];

  if (uniqueIds.length === 0) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, avatar_url"
    )
    .in("id", uniqueIds);

  if (error) throw error;

  return (data || []) as WormPlayerProfile[];
}

// ==========================================
// CREATE ROOM
// ==========================================

export async function createRoom(): Promise<WormRoom> {
  await getCurrentUser();

  const { data, error } = await supabase.rpc(
    "worm_create_room",
    {
      // Existing RPC accepts classic, arena, survival.
      p_game_mode: "classic",
      p_min_players: 2,
      p_max_players: 10,
    }
  );

  if (error) throw error;

  const result = data as CreateRoomResponse | null;

  if (!result?.success || !result.room_id) {
    throw new Error(
      "Room Creation सफल नहीं हुआ। Backend Response सही नहीं है।"
    );
  }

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
      "Room बना है, लेकिन उसकी जानकारी नहीं मिली।"
    );
  }

  if (room.ai_bots_enabled !== false) {
    throw new Error(
      "यह Room Human-only नहीं है।"
    );
  }

  return room as WormRoom;
}

// ==========================================
// JOIN ROOM
// ==========================================

export async function joinRoom(
  roomCode: string
): Promise<WormRoom> {
  const user = await getCurrentUser();

  const cleanCode = roomCode.trim().toUpperCase();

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

  // Confirm that the current user joined this room.
  const { data: participant, error: participantError } =
    await supabase
      .from("worm_room_players")
      .select("id, player_status")
      .eq("room_id", room.id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (participantError) throw participantError;

  if (!participant) {
    throw new Error(
      "Room Join हुआ, लेकिन Player Registration नहीं मिला।"
    );
  }

  return room as WormRoom;
}

// ==========================================
// GET ROOM
// ==========================================

export async function getRoom(
  roomId: string
): Promise<WormRoom> {
  const { data, error } = await supabase
    .from("worm_rooms")
    .select("*")
    .eq("id", roomId)
    .single();

  if (error) throw error;

  return data as WormRoom;
}

// ==========================================
// GET ROOM PLAYERS
// ==========================================

export async function getRoomPlayers(
  roomId: string
): Promise<WormRoomPlayer[]> {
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

// ==========================================
// GET PLAYER POSITIONS
// ==========================================

export async function getRoomPositions(
  roomId: string
): Promise<WormPlayerPosition[]> {
  const { data, error } = await supabase
    .from("worm_room_player_states")
    .select("*")
    .eq("room_id", roomId);

  if (error) throw error;

  return (data || []) as WormPlayerPosition[];
}

// ==========================================
// PLAYER READY
// ==========================================

export async function setPlayerReady(
  roomId: string
): Promise<void> {
  const { error } = await supabase.rpc(
    "worm_set_player_ready",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

// ==========================================
// LEAVE ROOM
// ==========================================

export async function leaveRoom(
  roomId: string
): Promise<void> {
  const { error } = await supabase.rpc(
    "worm_leave_room",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

// ==========================================
// REALTIME ROOM SUBSCRIPTION
// ==========================================

export function subscribeToRoom(
  roomId: string,
  onUpdate: () => void
) {
  const channel = supabase
    .channel(`worm-room-${roomId}`)

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "worm_rooms",
        filter: `id=eq.${roomId}`,
      },
      onUpdate
    )

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "worm_room_players",
        filter: `room_id=eq.${roomId}`,
      },
      onUpdate
    )

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "worm_room_player_states",
        filter: `room_id=eq.${roomId}`,
      },
      onUpdate
    )

    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}