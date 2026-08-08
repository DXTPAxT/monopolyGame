// ============================================================
// Hàm thuần của No Thanks!. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp —
// mọi ngẫu nhiên đi qua tham số `rng` để test được tất định.
// ============================================================

import { NoThanksPlayer } from './types';

/**
 * Dựng bộ bài một ván: số 3..35 (33 lá), xáo, bỏ ra 9 lá → còn 24 lá.
 * Trả về mảng mà `pop()` cho lá lật kế tiếp.
 */
export function buildDeck(rng: () => number): number[] {
  const deck: number[] = [];
  for (let n = 3; n <= 35; n++) deck.push(n);

  // Xáo Fisher-Yates
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  // Bỏ 9 lá (không ai được xem) → còn đúng 24 lá.
  return deck.slice(0, 24);
}

/** Số chip khởi đầu theo số người chơi. */
export function startingChips(playerCount: number): number {
  return playerCount >= 6 ? 9 : 11;
}

/**
 * Điểm phần bài: mỗi dãy số liên tiếp CHỈ tính lá nhỏ nhất.
 * Ví dụ [5,6,7,12,20,21] → 5 + 12 + 20 = 37.
 */
export function scoreCards(cards: number[]): number {
  if (cards.length === 0) return 0;
  const sorted = [...cards].sort((a, b) => a - b);
  let tong = 0;
  for (let i = 0; i < sorted.length; i++) {
    // Chỉ cộng khi lá này KHÔNG nối tiếp lá đứng trước → nó là đầu một dãy.
    if (i === 0 || sorted[i] !== sorted[i - 1] + 1) tong += sorted[i];
  }
  return tong;
}

/** Điểm cuối = điểm bài − số chip còn lại. Thấp nhất thắng. */
export function finalScore(cards: number[], chips: number): number {
  return scoreCards(cards) - chips;
}

/** Danh sách id người thắng (điểm thấp nhất; hoà thì nhiều người cùng thắng). */
export function decideWinners(players: NoThanksPlayer[]): string[] {
  if (players.length === 0) return [];
  const min = Math.min(...players.map((p) => p.score));
  return players.filter((p) => p.score === min).map((p) => p.id);
}
