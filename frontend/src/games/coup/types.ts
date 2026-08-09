export type CoupRole = 'duke' | 'assassin' | 'ambassador' | 'captain' | 'contessa';

export type CoupActionKind =
  | 'income' | 'foreign_aid' | 'coup' | 'tax' | 'assassinate' | 'steal' | 'exchange';

export type CoupPhase =
  | 'awaiting_action' | 'awaiting_challenge' | 'awaiting_block'
  | 'awaiting_block_challenge' | 'awaiting_lose_influence'
  | 'awaiting_exchange' | 'finished';

export interface CoupInfluenceView {
  /** null = lá còn úp của NGƯỜI KHÁC (server đã giấu vai). */
  role: CoupRole | null;
  revealed: boolean;
}

export interface CoupPlayerView {
  id: string;
  name: string;
  color: string;
  coins: number;
  eliminated: boolean;
  influences: CoupInfluenceView[];
  hiddenCount: number;
}

export interface PendingActionView {
  kind: CoupActionKind;
  actorId: string;
  targetId: string | null;
  claimedRole: CoupRole | null;
  blockerId: string | null;
  blockRole: CoupRole | null;
}

export interface ReactionView {
  kind: 'challenge' | 'block' | 'block_challenge';
  eligibleIds: string[];
  respondedIds: string[];
}

export interface CoupViewState {
  roomCode: string;
  players: CoupPlayerView[];
  phase: CoupPhase;
  activePlayerIndex: number;
  pending: PendingActionView | null;
  reaction: ReactionView | null;
  pendingLoss: string[];
  /** Chỉ có nội dung thật khi chính bạn đang đổi bài. */
  exchangeDraw: CoupRole[];
  exchangeDrawCount: number;
  exchangePlayerId: string | null;
  deckCount: number;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}

export const TEN_VAI: Record<CoupRole, string> = {
  duke: 'Công Tước',
  assassin: 'Sát Thủ',
  ambassador: 'Đại Sứ',
  captain: 'Đội Trưởng',
  contessa: 'Nữ Bá Tước',
};

export const BIEU_TUONG_VAI: Record<CoupRole, string> = {
  duke: '👑', assassin: '🗡️', ambassador: '🎭', captain: '⚓', contessa: '🌹',
};

export const TEN_HANH_DONG: Record<CoupActionKind, string> = {
  income: 'Thu nhập', foreign_aid: 'Viện trợ', coup: 'Đảo chính',
  tax: 'Thuế', assassinate: 'Ám sát', steal: 'Cướp', exchange: 'Đổi bài',
};

/** Mô tả ngắn hiện trên nút. */
export const MO_TA_HANH_DONG: Record<CoupActionKind, string> = {
  income: '+1 xu · không ai cản được',
  foreign_aid: '+2 xu · Công Tước chặn được',
  coup: '−7 xu · buộc đối thủ mất 1 lá',
  tax: '+3 xu · cần Công Tước',
  assassinate: '−3 xu · buộc đối thủ mất 1 lá · cần Sát Thủ',
  steal: '+2 xu từ đối thủ · cần Đội Trưởng',
  exchange: 'đổi bài · cần Đại Sứ',
};

/** Vai nào chặn được hành động nào (phải khớp `vaiChanDuoc` bên backend). */
export const VAI_CHAN_DUOC: Record<CoupActionKind, CoupRole[]> = {
  income: [], coup: [], tax: [], exchange: [],
  foreign_aid: ['duke'],
  assassinate: ['contessa'],
  steal: ['captain', 'ambassador'],
};

export const CAC_HANH_DONG: CoupActionKind[] = [
  'income', 'foreign_aid', 'coup', 'tax', 'assassinate', 'steal', 'exchange',
];

export function canMucTieu(k: CoupActionKind): boolean {
  return k === 'coup' || k === 'assassinate' || k === 'steal';
}
