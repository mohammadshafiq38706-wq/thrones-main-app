import { supabase } from "../../../../lib/supabase";

import {
  WormRoom,
  WormRoomPlayer,
  WormPlayerPosition,
} from "./multiplayerTypes";
export interface WormPlayerProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

export async function getRoomPlayerProfiles(
  userIds: string[]
): Promise<WormPlayerProfile[]> {
  if (userIds.length === 0) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .in("id", userIds);

  if (error) throw error;

  return (data || []) as WormPlayerProfile[];
}

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user) {
    throw new Error("Multiplayer खेलने के लिए पहले Login करें।");
  }

  return user;
}

// CREATE ROOM
export async function createRoom(): Promise<WormRoom> {
  const user = await getCurrentUser();

  const { error } = await supabase.rpc("worm_create_room", {
    p_game_mode: "multiplayer",
    p_min_players: 2,
    p_max_players: 10,
  });

  if (error) throw error;

  const { data, error: roomError } = await supabase
    .from("worm_rooms")
    .select("*")
    .eq("host_id", user.id)
    .eq("status", "waiting")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (roomError) throw roomError;

  if (!data) {
    throw new Error("Room बना है, लेकिन उसकी जानकारी नहीं मिली।");
  }

  if (data.ai_bots_enabled) {
    throw new Error("इस Room में AI Bots disabled होने चाहिए।");
  }

  return data as WormRoom;
}

// JOIN ROOM
export async function joinRoom(
  roomCode: string
): Promise<WormRoom> {
  const cleanCode = roomCode.trim().toUpperCase();

  if (!cleanCode) {
    throw new Error("Room Code डालें।");
  }

  const { error } = await supabase.rpc("worm_join_room", {
    p_room_code: cleanCode,
  });

  if (error) throw error;

  const { data, error: roomError } = await supabase
    .from("worm_rooms")
    .select("*")
    .eq("room_code", cleanCode)
    .maybeSingle();

  if (roomError) throw roomError;

  if (!data) {
    throw new Error("Room नहीं मिला।");
  }

  if (data.ai_bots_enabled) {
    throw new Error("AI Bots वाला Room स्वीकार नहीं किया जा सकता।");
  }

  return data as WormRoom;
}

// GET ROOM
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

// GET PLAYERS
export async function getRoomPlayers(
  roomId: string
): Promise<WormRoomPlayer[]> {
  const { data, error } = await supabase
    .from("worm_room_players")
    .select("*")
    .eq("room_id", roomId)
    .order("joined_at", { ascending: true });

  if (error) throw error;

  return (data || []) as WormRoomPlayer[];
}

// GET PLAYER POSITIONS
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

// PLAYER READY
export async function setPlayerReady(
  roomId: string
) {
  const { error } = await supabase.rpc(
    "worm_set_player_ready",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

// LEAVE ROOM
export async function leaveRoom(
  roomId: string
) {
  const { error } = await supabase.rpc(
    "worm_leave_room",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

// REALTIME ROOM SUBSCRIPTION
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