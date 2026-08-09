// ============================================================
// Mô hình dữ liệu Coup (Đảo Chính)
// Spec: docs/superpowers/specs/2026-08-08-game-coup-design.md §7
// ============================================================

import { BaseGameState } from '../../types';
import { ReactionWindow } from './reactions';

/** 5 vai trong bộ bài. Mỗi vai có đúng 3 lá. */
export type CoupRole = 'duke' | 'assassin' | 'ambassador' | 'captain' | 'contessa';

/** 7 hành động người chơi được chọn khi tới lượt. */
export type CoupActionKind =
  | 'income'        // Thu nhập: +1 xu
  | 'foreign_aid'   // Viện trợ: +2 xu, Công Tước chặn được
  | 'coup'          // Đảo chính: -7 xu, không chặn không thách được
  | 'tax'           // Thuế (Công Tước): +3 xu
  | 'assassinate'   // Ám sát (Sát Thủ): -3 xu
  | 'steal'         // Cướp (Đội Trưởng): +2 xu từ mục tiêu
  | 'exchange';     // Đổi bài (Đại Sứ)

export type CoupPhase =
  | 'awaiting_action'           // chờ người đang lượt chọn hành động
  | 'awaiting_challenge'        // chờ người khác thách lời tuyên bố
  | 'awaiting_block'            // chờ người khác chặn
  | 'awaiting_block_challenge'  // chờ người khác thách cú chặn
  | 'awaiting_lose_influence'   // chờ một người chọn lá để lật
  | 'awaiting_exchange'         // chờ Đại Sứ chọn giữ lá nào
  | 'finished';

export interface CoupInfluence {
  role: CoupRole;
  /** true = đã lật cho cả bàn thấy, coi như đã mất. */
  revealed: boolean;
}

export interface CoupPlayer {
  id: string;
  name: string;
  color: string;
  coins: number;
  /**
   * LUÔN giữ đúng 2 phần tử suốt ván — mất ảnh hưởng chỉ đặt `revealed = true`,
   * không xoá phần tử. Nhờ vậy giao diện vẽ được "1 lá úp + 1 lá đã lộ".
   */
  influences: CoupInfluence[];
  eliminated: boolean;
}

/** Hành động đang chờ giải quyết (đang trong cửa sổ thách / chặn). */
export interface PendingAction {
  kind: CoupActionKind;
  actorId: string;
  targetId: string | null;
  /** Vai mà người ra tay đang tuyên bố. null = hành động không tuyên bố vai nào. */
  claimedRole: CoupRole | null;
  /** Người đang chặn (nếu có) và vai họ tuyên bố để chặn. */
  blockerId: string | null;
  blockRole: CoupRole | null;
}

export interface CoupState extends BaseGameState {
  roomCode: string;
  players: CoupPlayer[];
  /** Bộ bài chưa chia. BÍ MẬT — viewFor phải giấu. */
  deck: CoupRole[];
  activePlayerIndex: number;
  phase: CoupPhase;
  pending: PendingAction | null;
  reaction: ReactionWindow | null;
  /**
   * Hàng đợi những người phải chọn lá để lật; xử lý phần tử [0] trước.
   * PHẢI là hàng đợi chứ không phải một người: một hành động có thể bắt hai người
   * mất ảnh hưởng liên tiếp (người thách sai + mục tiêu bị ám sát).
   */
  pendingLoss: string[];
  /** Đang nợ một cửa sổ chặn, mở sau khi giải quyết xong cú thách. */
  choMoCuaSoChan: boolean;
  /** 2 lá Đại Sứ vừa rút. BÍ MẬT — chỉ chủ nhân được thấy. */
  exchangeDraw: CoupRole[];
  exchangePlayerId: string | null;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}
