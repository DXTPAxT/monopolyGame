// ============================================================
// Mô hình dữ liệu No Thanks! (Không, Cảm Ơn!)
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §B2
// ============================================================

import { BaseGameState } from '../../types';

export interface NoThanksPlayer {
  id: string;
  name: string;
  color: string;
  chips: number;
  cards: number[];   // LUÔN giữ sắp xếp tăng dần
  score: number;     // chỉ có nghĩa khi state.finished === true
}

export interface NoThanksState extends BaseGameState {
  roomCode: string;
  players: NoThanksPlayer[];
  /** Các lá CHƯA lật. Lá kế tiếp nằm ở CUỐI mảng (lấy bằng pop()). */
  deck: number[];
  /** Lá đang nằm giữa bàn. null = đã hết bài. */
  currentCard: number | null;
  chipsOnCard: number;
  activePlayerIndex: number;
  finished: boolean;
  winnerIds: string[];
  logs: string[];
}
