import { supabase } from "../../../../lib/supabase";

import { WormPlayerPosition } from "./multiplayerTypes";

// SEND PLAYER POSITION
export async function sendPlayerPosition(
  roomId: string,
  x: number,
  y: number,
  directionX: number,
  directionY: number,
  alive: boolean
) {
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

// GET ALL PLAYER POSITIONS
export async function fetchPlayerPositions(
  roomId: string
): Promise<WormPlayerPosition[]> {
  const { data, error } = await supabase
    .from("worm_room_player_states")
    .select("*")
    .eq("room_id", roomId);

  if (error) throw error;

  return (data || []) as WormPlayerPosition[];
}