// ============================================================
// Bảng tra game. Thêm game mới = thêm đúng 1 dòng vào GAME_MODULES.
// ============================================================

import { GameId, GameModule } from './types';
import { monopolyModule } from './games/monopoly/module';
import { noThanksModule } from './games/nothanks/module';
import { skullModule } from './games/skull/module';
import { coupModule } from './games/coup/module';
import { coGanhModule } from './games/coganh/module';
import { hanabiModule } from './games/hanabi/module';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_MODULES: Record<GameId, GameModule<any>> = {
  monopoly: monopolyModule,
  nothanks: noThanksModule,
  skull: skullModule,
  coup: coupModule,
  coganh: coGanhModule,
  hanabi: hanabiModule,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameModule(id: GameId): GameModule<any> {
  const mod = GAME_MODULES[id];
  if (!mod) throw new Error(`Không tìm thấy game: ${id}`);
  return mod;
}

export interface GameInfo {
  id: GameId;
  displayName: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
}

export function listGames(): GameInfo[] {
  return Object.values(GAME_MODULES)
    .filter((m): m is GameModule<never> => !!m)
    .map((m) => ({
      id: m.id,
      displayName: m.displayName,
      description: m.description,
      minPlayers: m.minPlayers,
      maxPlayers: m.maxPlayers,
    }));
}
