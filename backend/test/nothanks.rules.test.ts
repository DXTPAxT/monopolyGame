import { describe, it, expect } from 'vitest';
import {
  buildDeck, startingChips, scoreCards, finalScore, decideWinners,
} from '../src/platform/games/nothanks/rules';
import type { NoThanksPlayer } from '../src/platform/games/nothanks/types';

/** RNG tất định: luôn trả 0 → mọi lựa chọn ngẫu nhiên lấy phần tử đầu. */
const rngZero = () => 0;

function nguoiChoi(id: string, cards: number[], chips: number): NoThanksPlayer {
  return { id, name: id, color: '#fff', chips, cards, score: 0 };
}

describe('buildDeck', () => {
  it('trả đúng 24 lá', () => {
    expect(buildDeck(rngZero)).toHaveLength(24);
  });

  it('mọi lá nằm trong khoảng 3..35 và không trùng nhau', () => {
    const d = buildDeck(Math.random);
    expect(new Set(d).size).toBe(24);
    d.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(35);
    });
  });

  it('hai lần dựng bài khác nhau (thật sự có xáo)', () => {
    const a = buildDeck(Math.random).join(',');
    const b = buildDeck(Math.random).join(',');
    const c = buildDeck(Math.random).join(',');
    expect(a === b && b === c).toBe(false);
  });
});

describe('startingChips', () => {
  it('2..5 người thì 11 chip', () => {
    [2, 3, 4, 5].forEach((n) => expect(startingChips(n)).toBe(11));
  });
  it('6 người thì 9 chip', () => {
    expect(startingChips(6)).toBe(9);
  });
});

describe('scoreCards — mỗi dãy liên tiếp chỉ tính lá nhỏ nhất', () => {
  it('bộ rỗng = 0', () => {
    expect(scoreCards([])).toBe(0);
  });
  it('các lá rời rạc thì cộng hết', () => {
    expect(scoreCards([5, 12, 20])).toBe(37);
  });
  it('một dãy liên tiếp chỉ tính lá đầu', () => {
    expect(scoreCards([5, 6, 7])).toBe(5);
  });
  it('trộn dãy và lá rời', () => {
    expect(scoreCards([5, 6, 7, 12, 20, 21])).toBe(5 + 12 + 20);
  });
  it('không phụ thuộc thứ tự đầu vào', () => {
    expect(scoreCards([21, 6, 20, 5, 12, 7])).toBe(37);
  });
  it('một lá duy nhất', () => {
    expect(scoreCards([35])).toBe(35);
  });
});

describe('finalScore', () => {
  it('trừ số chip còn lại', () => {
    expect(finalScore([5, 6, 7], 4)).toBe(1);
  });
  it('có thể âm', () => {
    expect(finalScore([3], 11)).toBe(-8);
  });
  it('không có bài, còn chip', () => {
    expect(finalScore([], 11)).toBe(-11);
  });
});

describe('decideWinners — điểm THẤP nhất thắng', () => {
  it('một người thắng', () => {
    const ps = [nguoiChoi('a', [3], 5), nguoiChoi('b', [30], 0)];
    ps.forEach((p) => { p.score = finalScore(p.cards, p.chips); });
    expect(decideWinners(ps)).toEqual(['a']);
  });

  it('hoà thì cùng thắng', () => {
    const ps = [nguoiChoi('a', [10], 0), nguoiChoi('b', [10], 0), nguoiChoi('c', [30], 0)];
    ps.forEach((p) => { p.score = finalScore(p.cards, p.chips); });
    expect(decideWinners(ps).sort()).toEqual(['a', 'b']);
  });
});
