import { describe, it, expect } from 'vitest';
import {
  hanhDong, thach, choQua, chonLaLat, chonBaiDoi,
} from '../src/platform/games/coup/engine';
import type { CoupPlayer, CoupRole, CoupState } from '../src/platform/games/coup/types';

const RNG0 = () => 0;

function nguoi(id: string, vai: CoupRole[], tuy: Partial<CoupPlayer> = {}): CoupPlayer {
  return {
    id, name: id, color: '#fff', coins: 2,
    influences: vai.map((r) => ({ role: r, revealed: false })),
    eliminated: false,
    ...tuy,
  };
}

function ban(players: CoupPlayer[], tuy: Partial<CoupState> = {}): CoupState {
  return {
    roomCode: 'ROOM', players,
    deck: ['duke', 'captain', 'contessa', 'ambassador', 'assassin'],
    activePlayerIndex: 0,
    phase: 'awaiting_action', pending: null, reaction: null,
    pendingLoss: [], choMoCuaSoChan: false,
    exchangeDraw: [], exchangePlayerId: null,
    winnerIds: [], finished: false, logs: [],
    ...tuy,
  };
}

describe('chonLaLat', () => {
  it('lật đúng lá đã chọn, lá kia vẫn úp', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
      nguoi('c', ['duke', 'captain']),
    ], { phase: 'awaiting_lose_influence', pendingLoss: ['b'] });

    expect(chonLaLat(s, 'b', 'contessa').ok).toBe(true);
    expect(s.players[1].influences[0].revealed).toBe(true);
    expect(s.players[1].influences[1].revealed).toBe(false);
    expect(s.players[1].eliminated).toBe(false);
    expect(s.pendingLoss).toEqual([]);
  });

  it('chỉ người ĐỨNG ĐẦU hàng đợi được chọn', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
      nguoi('c', ['duke', 'captain']),
    ], { phase: 'awaiting_lose_influence', pendingLoss: ['b', 'c'] });

    const r = chonLaLat(s, 'c', 'duke');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chưa tới lượt bạn chọn lá.');
  });

  it('hàng đợi 2 người thì giải quyết lần lượt', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
      nguoi('c', ['duke', 'captain']),
    ], { phase: 'awaiting_lose_influence', pendingLoss: ['b', 'c'] });

    chonLaLat(s, 'b', 'contessa');
    expect(s.phase).toBe('awaiting_lose_influence');
    expect(s.pendingLoss).toEqual(['c']);
    chonLaLat(s, 'c', 'duke');
    expect(s.phase).toBe('awaiting_action');
  });

  it('không có lá úp nào là vai đó thì bị từ chối', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
    ], { phase: 'awaiting_lose_influence', pendingLoss: ['b'] });

    const r = chonLaLat(s, 'b', 'duke');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không có lá úp nào là vai này.');
  });

  it('lật lá cuối cùng thì bị loại', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
      nguoi('c', ['duke', 'captain']),
    ], { phase: 'awaiting_lose_influence', pendingLoss: ['b'] });
    s.players[1].influences[1].revealed = true;   // b chỉ còn lá contessa

    chonLaLat(s, 'b', 'contessa');
    expect(s.players[1].eliminated).toBe(true);
    expect(s.finished).toBe(false);               // vẫn còn a và c
  });

  it('còn đúng 1 người sống thì ván kết thúc', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
    ], { phase: 'awaiting_lose_influence', pendingLoss: ['b'] });
    s.players[1].influences[1].revealed = true;

    chonLaLat(s, 'b', 'contessa');
    expect(s.finished).toBe(true);
    expect(s.phase).toBe('finished');
    expect(s.winnerIds).toEqual(['a']);
  });

  it('sai pha thì bị từ chối', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    const r = chonLaLat(s, 'a', 'duke');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chưa tới lúc chọn lá.');
  });
});

describe('CA KINH ĐIỂN — thách Sát Thủ rồi thua thì mất 2 lá trong một lượt', () => {
  it('mục tiêu thách hụt: mất 1 lá do thua thách + 1 lá do bị ám sát', () => {
    const s = ban([
      nguoi('a', ['assassin', 'captain'], { coins: 3 }),
      nguoi('b', ['contessa', 'ambassador']),
      nguoi('c', ['duke', 'captain']),
    ]);
    hanhDong(s, 'a', 'assassinate', 'b');
    thach(s, 'b', RNG0);            // b thách hụt → b mất 1 lá

    // b còn 2 lá úp nên phải CHỌN.
    expect(s.pendingLoss).toEqual(['b']);
    chonLaLat(s, 'b', 'ambassador');

    // Cửa sổ chặn Nữ Bá Tước mở ra SAU khi b đã chọn lá.
    expect(s.phase).toBe('awaiting_block');
    expect(s.reaction?.eligibleIds).toEqual(['b']);

    choQua(s, 'b');                 // b không chặn
    // Bị ám sát → mất nốt lá cuối, chỉ còn 1 lá nên lật luôn.
    expect(s.players[1].eliminated).toBe(true);
  });
});

describe('chonBaiDoi', () => {
  function banDoiBai() {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
    ], {
      phase: 'awaiting_exchange',
      exchangePlayerId: 'a',
      exchangeDraw: ['assassin', 'contessa'],
      deck: [],
    });
    return s;
  }

  it('giữ đúng 2 lá, phần còn lại trả về bộ', () => {
    const s = banDoiBai();
    expect(chonBaiDoi(s, 'a', ['assassin', 'contessa'], RNG0).ok).toBe(true);
    expect(s.players[0].influences.map((i) => i.role).sort())
      .toEqual(['assassin', 'contessa']);
    expect(s.deck.sort()).toEqual(['captain', 'duke']);
    expect(s.exchangeDraw).toEqual([]);
    expect(s.exchangePlayerId).toBe(null);
    expect(s.phase).toBe('awaiting_action');
  });

  it('giữ nguyên bài cũ cũng hợp lệ', () => {
    const s = banDoiBai();
    expect(chonBaiDoi(s, 'a', ['duke', 'captain'], RNG0).ok).toBe(true);
    expect(s.players[0].influences.map((i) => i.role).sort())
      .toEqual(['captain', 'duke']);
    expect(s.deck.sort()).toEqual(['assassin', 'contessa']);
  });

  it('đã mất 1 lá thì chỉ được giữ 1 lá', () => {
    const s = banDoiBai();
    s.players[0].influences[1].revealed = true;   // a chỉ còn 1 lá úp

    const sai = chonBaiDoi(s, 'a', ['assassin', 'contessa'], RNG0);
    expect(sai.ok).toBe(false);
    if (!sai.ok) expect(sai.error).toBe('Bạn phải giữ đúng 1 lá.');

    expect(chonBaiDoi(s, 'a', ['assassin'], RNG0).ok).toBe(true);
    expect(s.players[0].influences[0].role).toBe('assassin');
    expect(s.players[0].influences[1].revealed).toBe(true);   // lá đã lật KHÔNG đổi
  });

  it('chọn lá không nằm trong kho thì bị từ chối', () => {
    const s = banDoiBai();
    const r = chonBaiDoi(s, 'a', ['duke', 'ambassador'], RNG0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Lá bạn chọn không có trong nhóm được chọn.');
  });

  it('kho có 2 lá trùng vai thì giữ được cả 2', () => {
    const s = ban([
      nguoi('a', ['duke', 'captain']),
      nguoi('b', ['contessa', 'ambassador']),
    ], {
      phase: 'awaiting_exchange', exchangePlayerId: 'a',
      exchangeDraw: ['duke', 'assassin'], deck: [],
    });
    expect(chonBaiDoi(s, 'a', ['duke', 'duke'], RNG0).ok).toBe(true);
    expect(s.players[0].influences.map((i) => i.role)).toEqual(['duke', 'duke']);
  });

  it('người khác không đổi bài hộ được', () => {
    const s = banDoiBai();
    const r = chonBaiDoi(s, 'b', ['assassin', 'contessa'], RNG0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không phải bạn đang đổi bài.');
  });

  it('sai pha thì bị từ chối', () => {
    const s = ban([nguoi('a', ['duke', 'captain']), nguoi('b', ['duke', 'captain'])]);
    const r = chonBaiDoi(s, 'a', ['duke'], RNG0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Chưa tới lúc đổi bài.');
  });
});

describe('Đổi bài đi hết vòng từ đầu', () => {
  it('không ai thách thì vào thẳng pha đổi bài', () => {
    const s = ban([
      nguoi('a', ['ambassador', 'captain']),
      nguoi('b', ['duke', 'contessa']),
    ], { deck: ['assassin', 'contessa'] });

    hanhDong(s, 'a', 'exchange', null);
    choQua(s, 'b');
    expect(s.phase).toBe('awaiting_exchange');
    expect(s.exchangePlayerId).toBe('a');
    expect(s.exchangeDraw).toHaveLength(2);

    chonBaiDoi(s, 'a', ['ambassador', 'captain'], RNG0);
    expect(s.phase).toBe('awaiting_action');
    expect(s.activePlayerIndex).toBe(1);
  });
});
