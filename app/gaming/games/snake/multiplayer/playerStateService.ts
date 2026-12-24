import { supabase } from "../../../../lib/supabase";

export interface WormPlayerState {
  room_id: string;
  user_id: string;
  x: number;
  y: number;
  direction_x: number;
  direction_y: number;
  alive: boolean;
  updated_at: string;
}

export async function getRoomPlayerStates(
  roomId: string
): Promise<WormPlayerState[]> {
  const { data, error } = await supabase
    .from("worm_room_player_states")
    .select("*")
    .eq("room_id", roomId);

  if (error) throw error;

  return (data || []) as WormPlayerState[];
}

export async function updateMyPlayerPosition(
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

  if (error) throw error;
}