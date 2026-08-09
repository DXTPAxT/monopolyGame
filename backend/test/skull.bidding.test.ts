import { describe, it, expect } from 'vitest';
import { khoiTaoVong, placeFirst, place, bid, raise, pass } from '../src/platform/games/skull/engine';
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

function ban(soNguoi = 3, tuy: Partial<SkullState> = {}): SkullState {
  const players = Array.from({ length: soNguoi }, (_, i) => nguoi(`p${i + 1}`));
  return {
    roomCode: 'ROOM', players, phase: 'placing_first', activePlayerIndex: 0,
    currentBid: 0, highestBidderId: null, revealCount: 0,
    mustRevealOwnStack: false, roundStarterIndex: 0,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

/** Cho cả bàn đặt xong thẻ đầu → state chuyển sang pha 'placing'. */
function moiNguoiDatTheDau(s: SkullState) {
  s.players.forEach((p) => placeFirst(s, p.id, 'rose'));
}

describe('placing_first — đặt đồng thời, không theo lượt', () => {
  it('ai cũng đặt được, không cần đúng lượt', () => {
    const s = ban(3);
    expect(placeFirst(s, 'p3', 'rose').ok).toBe(true);
    expect(placeFirst(s, 'p1', 'skull').ok).toBe(true);
    expect(s.players[2].stack).toEqual(['rose']);
    expect(s.players[0].stack).toEqual(['skull']);
  });

  it('không được đặt hai lần', () => {
    const s = ban(3);
    placeFirst(s, 'p1', 'rose');
    const r = placeFirst(s, 'p1', 'rose');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn đã đặt thẻ đầu tiên rồi.');
  });

  it('không có thẻ loại đó trên tay thì bị từ chối', () => {
    const s = ban(2);
    s.players[0].hand = ['rose'];
    const r = placeFirst(s, 'p1', 'skull');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không còn thẻ loại này trên tay.');
  });

  it('mọi người đặt xong thì sang pha placing và về lượt người mở vòng', () => {
    const s = ban(3, { roundStarterIndex: 1 });
    moiNguoiDatTheDau(s);
    expect(s.phase).toBe('placing');
    expect(s.activePlayerIndex).toBe(1);
  });

  it('người bị loại không phải đặt', () => {
    const s = ban(3);
    s.players[1].eliminated = true;
    placeFirst(s, 'p1', 'rose');
    placeFirst(s, 'p3', 'rose');
    expect(s.phase).toBe('placing');
  });
});

describe('placing — đặt thêm hoặc mở đấu giá', () => {
  it('place đẩy thẻ vào chồng và chuyển lượt', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    const r = place(s, 'p1', 'rose');
    expect(r.ok).toBe(true);
    expect(s.players[0].stack).toHaveLength(2);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('không phải lượt thì bị từ chối', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    const r = place(s, 'p2', 'rose');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải lượt của bạn!');
  });

  it('hết thẻ trên tay thì không place được', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    s.players[0].hand = [];
    const r = place(s, 'p1', 'rose');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn hết thẻ trên tay — phải mở đấu giá.');
  });

  it('bid chuyển sang pha bidding và xoá cờ pass cũ', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    s.players[2].hasPassed = true;   // rác từ vòng trước
    const r = bid(s, 'p1', 2);
    expect(r.ok).toBe(true);
    expect(s.phase).toBe('bidding');
    expect(s.currentBid).toBe(2);
    expect(s.highestBidderId).toBe('p1');
    expect(s.players.every((p) => !p.hasPassed)).toBe(true);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('bid vượt tổng thẻ trên bàn thì bị từ chối', () => {
    const s = ban(3); moiNguoiDatTheDau(s);   // 3 thẻ trên bàn
    const r = bid(s, 'p1', 4);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Giá tối đa là 3.');
  });

  it('bid nhỏ hơn 1 thì bị từ chối', () => {
    const s = ban(3); moiNguoiDatTheDau(s);
    const r = bid(s, 'p1', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Giá phải từ 1 trở lên.');
  });

  it('bid chạm trần thì thắng thầu NGAY, sang pha revealing', () => {
    const s = ban(3); moiNguoiDatTheDau(s);   // 3 thẻ
    bid(s, 'p1', 3);
    expect(s.phase).toBe('revealing');
    expect(s.highestBidderId).toBe('p1');
    expect(s.revealCount).toBe(0);
    expect(s.mustRevealOwnStack).toBe(true);
  });
});

describe('bidding — nâng giá và bỏ qua', () => {
  function banDangDauGia() {
    const s = ban(3); moiNguoiDatTheDau(s);
    place(s, 'p1', 'rose');   // 4 thẻ trên bàn, lượt sang p2
    bid(s, 'p2', 1);          // p2 khai 1, lượt sang p3
    return s;
  }

  it('raise phải cao hơn giá hiện tại', () => {
    const s = banDangDauGia();
    const r = raise(s, 'p3', 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Phải khai cao hơn 1.');
  });

  it('raise hợp lệ thì đổi người giữ giá', () => {
    const s = banDangDauGia();
    expect(raise(s, 'p3', 2).ok).toBe(true);
    expect(s.currentBid).toBe(2);
    expect(s.highestBidderId).toBe('p3');
  });

  it('raise chạm trần thì sang revealing ngay', () => {
    const s = banDangDauGia();   // trần = 4
    raise(s, 'p3', 4);
    expect(s.phase).toBe('revealing');
    expect(s.highestBidderId).toBe('p3');
  });

  it('người đang giữ giá cao nhất KHÔNG được pass', () => {
    const s = banDangDauGia();
    s.activePlayerIndex = 1;   // ép về lượt p2 (đang giữ giá)
    const r = pass(s, 'p2');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn đang giữ giá cao nhất, không thể bỏ qua.');
  });

  it('mọi người khác pass hết thì người giữ giá thắng thầu', () => {
    const s = banDangDauGia();   // p2 giữ giá 1, lượt p3
    pass(s, 'p3');
    pass(s, 'p1');
    expect(s.phase).toBe('revealing');
    expect(s.highestBidderId).toBe('p2');
    expect(s.mustRevealOwnStack).toBe(true);
  });

  it('không pass hai lần được', () => {
    const s = banDangDauGia();
    pass(s, 'p3');
    s.activePlayerIndex = 2;
    const r = pass(s, 'p3');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn đã bỏ qua rồi.');
  });
});
