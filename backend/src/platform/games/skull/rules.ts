// ============================================================
// Hàm thuần của Skull. KHÔNG gọi Math.random() ở đây — mọi ngẫu nhiên qua tham số `rng`.
// ============================================================

import { SkullCard, SkullPlayer, SkullState } from './types';

/** Tổng số thẻ đang úp trên bàn (không tính thẻ đã lật). */
export function totalOnTable(state: SkullState): number {
  return state.players.reduce((tong, p) => tong + p.stack.length, 0);
}

export function alivePlayers(state: SkullState): SkullPlayer[] {
  return state.players.filter((p) => !p.eliminated);
}

/** Chỉ số người còn sống kế tiếp sau `from` (quay vòng). */
export function nextAliveIndex(state: SkullState, from: number): number {
  const n = state.players.length;
  for (let b = 1; b <= n; b++) {
    const i = (from + b) % n;
    if (!state.players[i].eliminated) return i;
  }
  return from;
}

/** Như trên nhưng bỏ qua cả người đã `hasPassed`. */
export function nextBidderIndex(state: SkullState, from: number): number {
  const n = state.players.length;
  for (let b = 1; b <= n; b++) {
    const i = (from + b) % n;
    if (!state.players[i].eliminated && !state.players[i].hasPassed) return i;
  }
  return from;
}

/** Tổng số thẻ một người còn sở hữu (tay + đã đặt + đã lật). */
export function cardCount(p: SkullPlayer): number {
  return p.hand.length + p.stack.length + p.revealed.length;
}

/**
 * Bỏ 1 thẻ NGẪU NHIÊN khỏi bộ của người chơi (vĩnh viễn).
 * Đơn giản hoá có chủ ý so với luật gốc — xem spec §C1.
 * Trả về loại thẻ đã mất, hoặc null nếu bộ đã rỗng.
 */
export function loseRandomCard(p: SkullPlayer, rng: () => number): SkullCard | null {
  const boThe: SkullCard[] = [...p.hand, ...p.stack, ...p.revealed];
  if (boThe.length === 0) return null;

  const idx = Math.floor(rng() * boThe.length);
  const the = boThe[idx];

  // Xoá đúng MỘT thẻ đúng loại đó, ưu tiên lấy từ tay → đã đặt → đã lật.
  const xoaKhoi = (mang: SkullCard[]): boolean => {
    const i = mang.indexOf(the);
    if (i === -1) return false;
    mang.splice(i, 1);
    return true;
  };
  xoaKhoi(p.hand) || xoaKhoi(p.stack) || xoaKhoi(p.revealed);

  return the;
}

/** Danh sách id người thắng ván, hoặc null nếu ván chưa kết thúc. */
export function checkGameOver(state: SkullState): string[] | null {
  const thang2Lan = state.players.filter((p) => p.wins >= 2);
  if (thang2Lan.length > 0) return thang2Lan.map((p) => p.id);

  const song = alivePlayers(state);
  if (song.length === 1) return [song[0].id];

  return null;
}
