import type { ComponentType } from 'react';
import type { GameId } from '../types/game';
import { NoThanksView } from './nothanks/NoThanksView';
import { SkullView } from './skull/SkullView';
import { CoupView } from './coup/CoupView';
import { CoGanhView } from './coganh/CoGanhView';
import { HanabiView } from './hanabi/HanabiView';

/** Props chung mà MỌI màn hình game nhận. */
export interface GameViewProps {
  view: Record<string, unknown>;
  playerId: string;
  isHost: boolean;
  sendAction: (type: string, payload?: Record<string, unknown>) => void;
  restartGame: () => void;
}

/**
 * Màn hình của từng game.
 *
 * Kiểu `Record<GameId, … | null>` là CỐ Ý: thêm game vào union `GameId` mà quên khai ở đây
 * thì `tsc` ĐỎ NGAY. `null` dành cho game cố ý không có màn hình ở đây — hiện chỉ Cờ Tỷ Phú,
 * vì nó dùng `Board.tsx` riêng chứ không đi qua `MiniGameScreen`.
 *
 * ⚠️ Lưới này ép bạn KHAI MỘT KHOÁ, không ép bạn khai GIÁ TRỊ THẬT. Vẫn viết `abc: null` rồi
 * ship một game chết được. Cổng cuối cùng vẫn là mở sảnh nhìn thấy thẻ game và chơi thử.
 */
export const GAME_VIEWS: Record<GameId, ComponentType<GameViewProps> | null> = {
  monopoly: null,
  nothanks: NoThanksView,
  skull: SkullView,
  coup: CoupView,
  coganh: CoGanhView,
  hanabi: HanabiView,
};

/** Tra cứu an toàn từ một chuỗi bất kỳ — payload socket không có kiểu. */
export function layView(gameId: string | null | undefined): ComponentType<GameViewProps> | null {
  if (!gameId) return null;
  return GAME_VIEWS[gameId as GameId] ?? null;
}
