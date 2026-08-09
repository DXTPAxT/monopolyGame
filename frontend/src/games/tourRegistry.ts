// ============================================================
// Bảng tra kịch bản hướng dẫn. Thêm game mới = thêm đúng 1 dòng vào TOUR_SCRIPTS.
// ============================================================

import type { TourScript } from '../components/tour/types';
import { coupTour } from './coup/tour';
import { skullTour } from './skull/tour';
import { noThanksTour } from './nothanks/tour';
import { coGanhTour } from './coganh/tour';

export const TOUR_SCRIPTS: Record<string, TourScript> = {
  coup: coupTour,
  skull: skullTour,
  nothanks: noThanksTour,
  coganh: coGanhTour,
};

/** Game này đã có hướng dẫn tương tác chưa. */
export function coTour(gameId: string | null | undefined): boolean {
  return !!gameId && !!TOUR_SCRIPTS[gameId];
}
