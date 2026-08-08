export type SkullCard = 'rose' | 'skull';

export type SkullPhase =
  | 'placing_first' | 'placing' | 'bidding' | 'revealing' | 'round_end' | 'finished';

export interface SkullPlayerView {
  id: string;
  name: string;
  color: string;
  /** Chỉ có nội dung thật khi đây là CHÍNH BẠN; người khác luôn là mảng rỗng. */
  hand: SkullCard[];
  handCount: number;
  stack: SkullCard[];
  stackCount: number;
  revealed: SkullCard[];
  wins: number;
  eliminated: boolean;
  hasPassed: boolean;
  placedFirst: boolean;
}

export interface SkullViewState {
  roomCode: string;
  players: SkullPlayerView[];
  phase: SkullPhase;
  activePlayerIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  revealCount: number;
  mustRevealOwnStack: boolean;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}

export const BIEU_TUONG: Record<SkullCard, string> = { rose: '🌹', skull: '💀' };
