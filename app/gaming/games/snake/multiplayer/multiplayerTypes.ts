export interface WormRoom {
  id: string;
  room_code: string;
  host_id: string;
  game_mode: string;
  status: string;
  min_players: number;
  max_players: number;
  ai_bots_enabled: boolean;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface WormRoomPlayer {
  id: string;
  room_id: string;
  user_id: string;
  player_status: string;
  score: number;
  player_rank: number | null;
  joined_at: string;
}

export interface WormPlayerPosition {
  room_id: string;
  user_id: string;
  x: number;
  y: number;
  direction_x: number;
  direction_y: number;
  alive: boolean;
  updated_at: string;
}

export interface MultiplayerState {
  room: WormRoom | null;
  players: WormRoomPlayer[];
  positions: WormPlayerPosition[];
  loading: boolean;
  error: string | null;
}