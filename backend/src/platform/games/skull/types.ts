// ============================================================
// Mô hình dữ liệu Skull (Sọ & Hoa Hồng)
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §C2
// ============================================================

import { BaseGameState } from '../../types';

export type SkullCard = 'rose' | 'skull';

export type SkullPhase =
  | 'placing_first'   // mọi người đồng thời đặt thẻ đầu tiên
  | 'placing'         // theo lượt: đặt thêm thẻ hoặc mở đấu giá
  | 'bidding'         // đấu giá
  | 'revealing'       // người thắng thầu lật thẻ
  | 'round_end'       // hết vòng, chờ bấm sang vòng mới
  | 'finished';       // hết ván

export interface SkullPlayer {
  id: string;
  name: string;
  color: string;
  /** Thẻ chưa đặt. BÍ MẬT — chỉ chủ nhân được thấy loại. */
  hand: SkullCard[];
  /** Thẻ đã đặt úp. index 0 = đáy, phần tử cuối = trên cùng. BÍ MẬT. */
  stack: SkullCard[];
  /** Thẻ đã lật trong vòng này. CÔNG KHAI. */
  revealed: SkullCard[];
  wins: number;
  eliminated: boolean;
  /** Đã bỏ qua trong pha đấu giá hiện tại. */
  hasPassed: boolean;
  /** Đã đặt thẻ ở pha placing_first của vòng này. */
  placedFirst: boolean;
}

export interface SkullState extends BaseGameState {
  roomCode: string;
  players: SkullPlayer[];
  phase: SkullPhase;
  activePlayerIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  /** Số thẻ đã lật trong pha revealing hiện tại. */
  revealCount: number;
  /** true khi người thắng thầu chưa lật hết chồng của CHÍNH MÌNH. */
  mustRevealOwnStack: boolean;
  /** Vòng mới bắt đầu từ ai. */
  roundStarterIndex: number;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}
