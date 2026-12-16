export interface Player {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  password_hash?: string;
  venmo_username?: string;
  paypal_email?: string;
  is_admin?: boolean;
  has_password?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Game {
  id: number;
  nhl_game_id?: string;
  opponent: string;
  game_date: string;
  pot_amount: number;
  status: 'upcoming' | 'drafting' | 'ready' | 'in_progress' | 'final';
  created_by: number;
  draft_order?: string; // JSON array of player IDs
  current_pick_index: number;
  period: number; // 0=not started, 1-3=regulation, 4=OT, 5=SO
  wild_score: number;
  opponent_score: number;
  last_updated_by?: number;
  last_updated_by_name?: string;
  score_updated_at?: string;
  created_at: string;
}

export interface HockeyPlayer {
  id: number;
  game_id: number;
  nhl_player_id?: string;
  name: string;
  position: 'F' | 'D' | 'G'; // Forward, Defense, Goalie
  jersey_number?: number;
  goals: number;          // skaters: goals scored. goalies: goals allowed
  goals_scored: number;   // goalies only: goals they scored themselves
  gwg?: number;           // 1 = scored the game-winning goal (+1 skin)
  injury_status?: string | null;  // "Out" | "Day-To-Day" | "Injured Reserve" — from ESPN feed
  injury_note?: string | null;    // e.g. "Lower Body — est. return 2027-01-05"
  late_addition?: number; // 1 = added to roster after the draft opened — needs admin OK to pick
  admin_override?: number;// 1 = admin allowed picking despite a flag
  created_at: string;
}

export interface Pick {
  id: number;
  player_id: number;
  game_id: number;
  hockey_player_id?: number; // null if picking "Win"
  is_win_pick: boolean;
  skins: number;
  picked_at: string;
  player_name?: string;
  hockey_player_name?: string;
}

export interface Payment {
  id: number;
  from_player_id: number;
  to_player_id: number;
  amount: number;
  game_id?: number;
  batch_id?: number;
  marked_by?: number;
  paid: boolean;
  paid_at?: string;
  created_at: string;
}

export interface PayoutBatch {
  id: number;
  created_by: number;
  created_by_name?: string;
  status: 'open' | 'closed';
  created_at: string;
  closed_at?: string;
  transfers?: Payment[];
}

export interface SeasonStats {
  player_id: number;
  player_name: string;
  total_skins: number;
  games_played: number;
  total_spent: number;
  total_won: number;
  avg_skin_value: number;
  net_balance: number;
}
