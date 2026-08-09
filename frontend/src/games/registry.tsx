import type { ComponentType } from 'react';
import { NoThanksView } from './nothanks/NoThanksView';
import { SkullView } from './skull/SkullView';
import { CoupView } from './coup/CoupView';
import { CoGanhView } from './coganh/CoGanhView';

/** Props chung mà MỌI màn hình game nhận. */
export interface GameViewProps {
  view: Record<string, unknown>;
  playerId: string;
  isHost: boolean;
  sendAction: (type: string, payload?: Record<string, unknown>) => void;
  restartGame: () => void;
}

/** Thêm game mới = thêm 1 dòng vào đây. */
export const GAME_VIEWS: Record<string, ComponentType<GameViewProps>> = {
  nothanks: NoThanksView,
  skull: SkullView,
  coup: CoupView,
  coganh: CoGanhView,
};


