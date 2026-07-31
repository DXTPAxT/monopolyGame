import { describe, it, expect } from 'vitest';
import { createTurnOrder, rankBlock } from '../src/game/engine/turnOrder';
import { TurnOrderRoll } from '../src/game/types';

function roll(playerId: string, total: number, round = 1): TurnOrderRoll {
  return { playerId, dice: [total - 1, 1], total, round };
}

describe('createTurnOrder', () => {
  it('mọi người đều phải tung ở vòng 1', () => {
    const to = createTurnOrder(['a', 'b', 'c']);
    expect(to.round).toBe(1);
    expect(to.pending).toEqual(['a', 'b', 'c']);
    expect(to.rolls).toEqual([]);
    expect(to.finalOrder).toBeNull();
  });
});

describe('rankBlock', () => {
  it('xếp giảm dần theo tổng, không hoà', () => {
    const rolls = [roll('a', 5), roll('b', 11), roll('c', 8)];
    expect(rankBlock(['a', 'b', 'c'], 1, rolls)).toEqual([['b'], ['c'], ['a']]);
  });

  it('nhóm hoà chưa có dữ liệu vòng sau thì giữ nguyên khối', () => {
    const rolls = [roll('a', 8), roll('b', 8), roll('c', 3)];
    expect(rankBlock(['a', 'b', 'c'], 1, rolls)).toEqual([['a', 'b'], ['c']]);
  });

  it('phá hoà bằng vòng 2, giữ đúng khối thứ hạng', () => {
    const rolls = [
      roll('a', 8), roll('b', 8), roll('c', 3),
      roll('a', 4, 2), roll('b', 9, 2),
    ];
    expect(rankBlock(['a', 'b', 'c'], 1, rolls)).toEqual([['b'], ['a'], ['c']]);
  });

  it('hai khối hoà cùng lúc, phá độc lập', () => {
    const rolls = [
      roll('a', 8), roll('b', 8), roll('c', 5), roll('d', 5),
      roll('a', 4, 2), roll('b', 9, 2), roll('c', 11, 2), roll('d', 2, 2),
    ];
    expect(rankBlock(['a', 'b', 'c', 'd'], 1, rolls)).toEqual([['b'], ['a'], ['c'], ['d']]);
  });

  it('hoà lại lần nữa thì đẩy sang vòng 3', () => {
    const rolls = [
      roll('a', 8), roll('b', 8),
      roll('a', 6, 2), roll('b', 6, 2),
    ];
    expect(rankBlock(['a', 'b'], 1, rolls)).toEqual([['a', 'b']]);
  });
});
