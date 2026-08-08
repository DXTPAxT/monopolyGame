import { describe, it, expect } from 'vitest';
import { reveal, nextRound } from '../src/platform/games/skull/engine';
import type { SkullPlayer, SkullState } from '../src/platform/games/skull/types';

function nguoi(id: string, tuy: Partial<SkullPlayer> = {}): SkullPlayer {
  return {
    id, name: id, color: '#fff',
    hand: [], stack: [], revealed: [], wins: 0,
    eliminated: false, hasPassed: false, placedFirst: true,
    ...tuy,
  };
}

/** Bàn đang ở pha lật: p1 thắng thầu, khai `bid` thẻ. */
function banDangLat(bid: number, players: SkullPlayer[], tuy: Partial<SkullState> = {}): SkullState {
  return {
    roomCode: 'ROOM', players, phase: 'revealing', activePlayerIndex: 0,
    currentBid: bid, highestBidderId: 'p1', revealCount: 0,
    mustRevealOwnStack: players[0].stack.length > 0,
    roundStarterIndex: 0, winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('reveal — bắt buộc lật chồng của mình trước', () => {
  it('chọn chồng người khác khi chồng mình còn thẻ thì bị từ chối', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    const r = reveal(s, 'p1', 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn phải lật hết chồng của mình trước!');
  });

  it('lật hết chồng mình rồi thì mới chọn được người khác', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    expect(reveal(s, 'p1', 'p1').ok).toBe(true);
    expect(s.mustRevealOwnStack).toBe(false);
    expect(reveal(s, 'p1', 'p2').ok).toBe(true);
  });

  it('không phải người thắng thầu thì không được lật', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose', 'rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose', 'rose'], stack: ['rose'] }),
    ]);
    const r = reveal(s, 'p2', 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chỉ người thắng thầu mới được lật thẻ.');
  });

  it('chồng rỗng thì báo lỗi', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose', 'rose', 'rose'] }),
      nguoi('p2', { hand: ['rose', 'rose', 'rose'], stack: ['rose'] }),
    ]);
    // p1 không có chồng → mustRevealOwnStack = false, được chọn p2 ngay
    expect(reveal(s, 'p1', 'p2').ok).toBe(true);
    const r = reveal(s, 'p1', 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chồng này không còn thẻ.');
  });
});

describe('reveal — lật trúng Sọ', () => {
  it('mất 1 thẻ và kết thúc vòng', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['skull'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    // p1 có 3 thẻ (2 tay + 1 đặt)
    reveal(s, 'p1', 'p1');
    expect(s.phase).toBe('round_end');
    const tongThe = s.players[0].hand.length + s.players[0].stack.length + s.players[0].revealed.length;
    expect(tongThe).toBe(2);   // 3 - 1
    expect(s.players[0].wins).toBe(0);
  });
});

describe('reveal — lật đủ số đã khai', () => {
  it('cộng 1 thắng và kết thúc vòng', () => {
    const s = banDangLat(2, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    reveal(s, 'p1', 'p1');
    reveal(s, 'p1', 'p2');
    expect(s.players[0].wins).toBe(1);
    expect(s.phase).toBe('round_end');
  });

  it('đạt 2 thắng thì kết thúc ván', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose', 'rose'], stack: ['rose'], wins: 1 }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ]);
    reveal(s, 'p1', 'p1');
    expect(s.players[0].wins).toBe(2);
    expect(s.phase).toBe('finished');
    expect(s.finished).toBe(true);
    expect(s.winnerIds).toEqual(['p1']);
  });
});

describe('nextRound', () => {
  it('dọn bàn, trả thẻ về tay, mở vòng mới từ người thắng thầu', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose'], stack: [], revealed: ['rose', 'rose'] }),
      nguoi('p2', { hand: ['rose', 'rose'], stack: ['rose'] }),
    ], { phase: 'round_end' });

    const r = nextRound(s);
    expect(r.ok).toBe(true);
    expect(s.phase).toBe('placing_first');
    expect(s.players[0].hand).toHaveLength(3);
    expect(s.players[0].stack).toHaveLength(0);
    expect(s.players[0].revealed).toHaveLength(0);
    expect(s.players.every((p) => !p.placedFirst)).toBe(true);
    expect(s.currentBid).toBe(0);
    expect(s.roundStarterIndex).toBe(0);
  });

  it('người hết sạch thẻ thì bị loại', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose'], stack: ['rose'] }),
      nguoi('p2', { hand: [], stack: [], revealed: [] }),
      nguoi('p3', { hand: ['rose'], stack: ['rose'] }),
    ], { phase: 'round_end' });

    nextRound(s);
    expect(s.players[1].eliminated).toBe(true);
  });

  it('chỉ còn 1 người chưa bị loại thì ván kết thúc', () => {
    const s = banDangLat(1, [
      nguoi('p1', { hand: ['rose'], stack: ['rose'] }),
      nguoi('p2', { hand: [], stack: [], revealed: [] }),
    ], { phase: 'round_end' });

    nextRound(s);
    expect(s.finished).toBe(true);
    expect(s.winnerIds).toEqual(['p1']);
    expect(s.phase).toBe('finished');
  });

  it('chỉ gọi được ở pha round_end', () => {
    const s = banDangLat(1, [nguoi('p1', { stack: ['rose'] }), nguoi('p2')]);
    const r = nextRound(s);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Vòng chưa kết thúc.');
  });
});
