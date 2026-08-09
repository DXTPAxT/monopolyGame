// ============================================================
// Máy trạng thái No Thanks!. Mọi hàm MUTATE state tại chỗ (theo quy ước platform).
// ============================================================

import { ActionResult } from '../../types';
import { NoThanksState } from './types';
import { finalScore, decideWinners } from './rules';

/** Lật lá kế tiếp ra giữa bàn. Nếu hết bài thì kết thúc ván. */
function latLaKeTiep(state: NoThanksState): void {
  const la = state.deck.pop();
  if (la === undefined) {
    state.currentCard = null;
    ketThucVan(state);
    return;
  }
  state.currentCard = la;
  state.chipsOnCard = 0;
}

/** Tính điểm, chốt người thắng, ghi log tổng kết. */
export function ketThucVan(state: NoThanksState): void {
  state.finished = true;
  state.players.forEach((p) => { p.score = finalScore(p.cards, p.chips); });
  state.winnerIds = decideWinners(state.players);

  const tenThang = state.players
    .filter((p) => state.winnerIds.includes(p.id))
    .map((p) => p.name)
    .join(', ');
  state.logs.push(`🏆 Hết bài! ${tenThang} thắng với điểm thấp nhất.`);
}

export function take(state: NoThanksState, playerId: string): ActionResult {
  if (state.finished) return { ok: false, error: 'Ván đã kết thúc.' };
  const p = state.players[state.activePlayerIndex];
  if (!p || p.id !== playerId) return { ok: false, error: 'Không phải lượt của bạn!' };
  if (state.currentCard === null) return { ok: false, error: 'Không còn lá nào trên bàn.' };

  const la = state.currentCard;
  const chipNhan = state.chipsOnCard;

  p.cards.push(la);
  p.cards.sort((a, b) => a - b);
  p.chips += chipNhan;

  const event = chipNhan > 0
    ? `${p.name} lấy lá ${la} và ${chipNhan} chip.`
    : `${p.name} lấy lá ${la}.`;
  state.logs.push(event);

  // Người vừa lấy GIỮ NGUYÊN lượt — họ quyết định luôn cho lá mới.
  latLaKeTiep(state);

  return { ok: true, event };
}

export function pass(state: NoThanksState, playerId: string): ActionResult {
  if (state.finished) return { ok: false, error: 'Ván đã kết thúc.' };
  const p = state.players[state.activePlayerIndex];
  if (!p || p.id !== playerId) return { ok: false, error: 'Không phải lượt của bạn!' };
  if (state.currentCard === null) return { ok: false, error: 'Không còn lá nào trên bàn.' };
  if (p.chips < 1) return { ok: false, error: 'Bạn hết chip rồi — bắt buộc phải lấy lá này!' };

  p.chips -= 1;
  state.chipsOnCard += 1;
  state.activePlayerIndex = (state.activePlayerIndex + 1) % state.players.length;

  const event = `${p.name} nói "Không, cảm ơn!" và bỏ 1 chip.`;
  state.logs.push(event);
  return { ok: true, event };
}
