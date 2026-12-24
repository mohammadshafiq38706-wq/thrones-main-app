

import { supabase } from "../../../../../lib/supabase";

import {
  WormRoom,
  WormRoomPlayer,
} from "./multiplayerTypes";

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user) {
    throw new Error("Please login to play Multiplayer.");
  }

  return user;
}

export async function createRoom() {
  const user = await getCurrentUser();

  const { error } = await supabase.rpc(
    "worm_create_room",
    {
      p_game_mode: "multiplayer",
      p_min_players: 2,
      p_max_players: 10,
    }
  );

  if (error) throw error;

  // Fetch the room created by the current host.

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
    throw new Error(
      "Room created, but room details could not be loaded."
    );
  }

  return data as WormRoom;
}

export async function joinRoom(roomCode: string) {
  const cleanCode = roomCode.trim().toUpperCase();

  if (!cleanCode) {
    throw new Error("Enter a valid Room Code.");
  }

  const { error } = await supabase.rpc(
    "worm_join_room",
    {
      p_room_code: cleanCode,
    }
  );

  if (error) throw error;

  const { data, error: roomError } = await supabase
    .from("worm_rooms")
    .select("*")
    .eq("room_code", cleanCode)
    .maybeSingle();

  if (roomError) throw roomError;

  if (!data) {
    throw new Error("Room could not be found.");
  }

  return data as WormRoom;
}

export async function getRoomPlayers(roomId: string) {
  const { data, error } = await supabase
    .from("worm_room_players")
    .select("*")
    .eq("room_id", roomId)
    .order("joined_at", { ascending: true });

  if (error) throw error;

  return (data || []) as WormRoomPlayer[];
}

export async function setPlayerReady(roomId: string) {
  const { error } = await supabase.rpc(
    "worm_set_player_ready",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

export async function leaveRoom(roomId: string) {
  const { error } = await supabase.rpc(
    "worm_leave_room",
    {
      p_room_id: roomId,
    }
  );

  if (error) throw error;
}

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
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}