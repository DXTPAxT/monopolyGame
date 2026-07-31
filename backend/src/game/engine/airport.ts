// ============================================================
// Ô Máy Bay (ô 20, thay Bãi Đỗ Xe khi bật house rule airportMode).
// Trả $100 để bay tới bất kỳ ô mua được nào đang trống hoặc của chính mình.
// Bay KHÔNG tính đi qua GO — đây là dịch chuyển, không phải đi bộ.
// ============================================================
import { GameState } from '../types';
import { getTile } from '../board';

export const AIRPORT_TILE_ID = 20;
export const AIRPORT_FEE = 100;

const BUYABLE = new Set(['property', 'railroad', 'utility']);

/** Danh sách ô người chơi được phép bay tới. */
export function airportTargets(state: GameState, playerId: string): number[] {
  return state.tiles
    .filter((ts) => {
      if (!BUYABLE.has(getTile(ts.id).type)) return false;
      return ts.ownerId === null || ts.ownerId === playerId;
    })
    .map((ts) => ts.id);
}

/**
 * Trừ tiền vé và dịch chuyển người chơi hiện tại tới `tileId`.
 * KHÔNG tự xử lý hậu quả ô đích — caller (gameEngine) gọi announceTileLanding.
 */
export function flyTo(
  state: GameState,
  tileId: number,
): { ok: boolean; error?: string; events: string[] } {
  const player = state.players[state.activePlayerIndex];

  if (!airportTargets(state, player.id).includes(tileId)) {
    return { ok: false, error: 'Chỉ bay được tới đất trống hoặc đất của bạn.', events: [] };
  }
  if (player.money < AIRPORT_FEE) {
    return {
      ok: false,
      error: `Không đủ tiền vé — thiếu $${AIRPORT_FEE - player.money}.`,
      events: [],
    };
  }

  player.money -= AIRPORT_FEE;
  player.position = tileId;

  return {
    ok: true,
    events: [`${player.name} bay tới [${getTile(tileId).name}] (vé $${AIRPORT_FEE}).`],
  };
}
