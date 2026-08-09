// ============================================================
// Bảng tra kịch bản hướng dẫn.
// ============================================================

import type { TourScript } from '../components/tour/types';
import type { GameId } from '../types/game';
import { coupTour } from './coup/tour';
import { skullTour } from './skull/tour';
import { noThanksTour } from './nothanks/tour';
import { coGanhTour } from './coganh/tour';
import { hanabiTour } from './hanabi/tour';

/**
 * `Record<GameId, … | null>` là CỐ Ý — xem lời giải thích ở `registry.tsx`.
 * `null` = game cố ý không có hướng dẫn tương tác. Hiện chỉ Cờ Tỷ Phú: bàn của nó là WebGL
 * nên không khoét lỗ sáng vào từng ô được.
 */
export const TOUR_SCRIPTS: Record<GameId, TourScript | null> = {
  monopoly: null,
  nothanks: noThanksTour,
  skull: skullTour,
  coup: coupTour,
  coganh: coGanhTour,
  hanabi: hanabiTour,
};

/** Tra cứu an toàn từ một chuỗi bất kỳ. */
export function layTour(gameId: string | null | undefined): TourScript | null {
  if (!gameId) return null;
  return TOUR_SCRIPTS[gameId as GameId] ?? null;
}

/** Game này đã có hướng dẫn tương tác chưa. */
export function coTour(gameId: string | null | undefined): boolean {
  return layTour(gameId) !== null;
}
