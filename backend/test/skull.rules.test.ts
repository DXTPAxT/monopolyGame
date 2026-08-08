import { describe, it, expect } from 'vitest';
import {
  totalOnTable, alivePlayers, nextAliveIndex, nextBidderIndex,
  cardCount, loseRandomCard, checkGameOver,
} from '../src/platform/games/skull/rules';
import type { SkullPlayer, SkullState } from '../src/platform/games/skull/types';

function nguoi(id: string, tuy: Partial<SkullPlayer> = {}): SkullPlayer {
  return {
    id, name: id, color: '#fff',
    hand: ['rose', 'rose', 'rose', 'skull'],
    stack: [], revealed: [], wins: 0,
    eliminated: false, hasPassed: false, placedFirst: false,
    ...tuy,
  };
}

function ban(players: SkullPlayer[], tuy: Partial<SkullState> = {}): SkullState {
  return {
    roomCode: 'ROOM', players, phase: 'placing', activePlayerIndex: 0,
    currentBid: 0, highestBidderId: null, revealCount: 0,
    mustRevealOwnStack: false, roundStarterIndex: 0,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('totalOnTable', () => {
  it('đếm tổng thẻ đã đặt của mọi người', () => {
    const s = ban([
      nguoi('a', { stack: ['rose', 'rose'] }),
      nguoi('b', { stack: ['skull'] }),
      nguoi('c', {}),
    ]);
    expect(totalOnTable(s)).toBe(3);
  });

  it('không đếm thẻ đã lật', () => {
    const s = ban([nguoi('a', { stack: ['rose'], revealed: ['rose', 'rose'] })]);
    expect(totalOnTable(s)).toBe(1);
  });
});

describe('alivePlayers', () => {
  it('bỏ qua người đã bị loại', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c')]);
    expect(alivePlayers(s).map((p) => p.id)).toEqual(['a', 'c']);
  });
});

describe('nextAliveIndex', () => {
  it('nhảy qua người bị loại', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c')]);
    expect(nextAliveIndex(s, 0)).toBe(2);
  });
  it('quay vòng về đầu', () => {
    const s = ban([nguoi('a'), nguoi('b')]);
    expect(nextAliveIndex(s, 1)).toBe(0);
  });
  it('chỉ còn 1 người thì trả chính người đó', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true })]);
    expect(nextAliveIndex(s, 0)).toBe(0);
  });
});

describe('nextBidderIndex — bỏ qua cả người đã pass', () => {
  it('nhảy qua người hasPassed', () => {
    const s = ban([nguoi('a'), nguoi('b', { hasPassed: true }), nguoi('c')]);
    expect(nextBidderIndex(s, 0)).toBe(2);
  });
  it('mọi người khác đều pass thì quay lại chính mình', () => {
    const s = ban([
      nguoi('a'),
      nguoi('b', { hasPassed: true }),
      nguoi('c', { hasPassed: true }),
    ]);
    expect(nextBidderIndex(s, 0)).toBe(0);
  });
});

describe('cardCount — bộ thẻ của một người = tay + đã đặt + đã lật', () => {
  it('cộng đủ 3 nơi', () => {
    const p = nguoi('a', { hand: ['rose'], stack: ['skull'], revealed: ['rose', 'rose'] });
    expect(cardCount(p)).toBe(4);
  });
});

describe('loseRandomCard', () => {
  it('giảm đúng 1 thẻ khỏi bộ', () => {
    const p = nguoi('a', { hand: ['rose', 'rose'], stack: ['skull'], revealed: ['rose'] });
    expect(cardCount(p)).toBe(4);
    loseRandomCard(p, () => 0);
    expect(cardCount(p)).toBe(3);
  });

  it('trả về loại thẻ đã mất', () => {
    const p = nguoi('a', { hand: ['skull'], stack: [], revealed: [] });
    expect(loseRandomCard(p, () => 0)).toBe('skull');
    expect(cardCount(p)).toBe(0);
  });

  it('bộ rỗng thì không nổ', () => {
    const p = nguoi('a', { hand: [], stack: [], revealed: [] });
    expect(() => loseRandomCard(p, () => 0)).not.toThrow();
  });
});

describe('checkGameOver', () => {
  it('null khi chưa ai đủ điều kiện thắng', () => {
    expect(checkGameOver(ban([nguoi('a'), nguoi('b')]))).toBe(null);
  });

  it('ai đạt 2 thắng thì thắng ván', () => {
    const s = ban([nguoi('a', { wins: 2 }), nguoi('b')]);
    expect(checkGameOver(s)).toEqual(['a']);
  });

  it('chỉ còn 1 người chưa bị loại thì người đó thắng', () => {
    const s = ban([nguoi('a'), nguoi('b', { eliminated: true }), nguoi('c', { eliminated: true })]);
    expect(checkGameOver(s)).toEqual(['a']);
  });
});
