import { describe, it, expect } from 'vitest';
import { coupModule } from '../src/platform/games/coup/module';
import { CAC_VAI } from '../src/platform/games/coup/rules';
import type { CoupState } from '../src/platform/games/coup/types';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function thanhVien(id: string): Player {
  return {
    id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

function vanMoi(soNguoi = 3): CoupState {
  const ps = Array.from({ length: soNguoi }, (_, i) => thanhVien(`p${i + 1}`));
  return coupModule.init('ROOM', ps, DEFAULT_ROOM_SETTINGS);
}

describe('init', () => {
  it('mỗi người 2 lá úp và 2 xu', () => {
    const s = vanMoi(4);
    s.players.forEach((p) => {
      expect(p.influences).toHaveLength(2);
      expect(p.influences.every((i) => !i.revealed)).toBe(true);
      expect(p.coins).toBe(2);
      expect(p.eliminated).toBe(false);
    });
    expect(s.phase).toBe('awaiting_action');
  });

  it('bộ bài còn 15 - 2×số người', () => {
    expect(vanMoi(3).deck).toHaveLength(9);
    expect(vanMoi(6).deck).toHaveLength(3);
  });

  it('tổng số lá mỗi vai trong cả ván vẫn là 3', () => {
    const s = vanMoi(6);
    const tatCa = [...s.deck, ...s.players.flatMap((p) => p.influences.map((i) => i.role))];
    CAC_VAI.forEach((vai) => {
      expect(tatCa.filter((x) => x === vai)).toHaveLength(3);
    });
  });
});

describe('viewFor — CHỐNG RÒ RỈ THÔNG TIN', () => {
  it('bộ bài chưa chia bị giấu, chỉ lộ số lượng', () => {
    const s = vanMoi(3);
    const v = coupModule.viewFor(s, 'p1') as Record<string, unknown>;
    expect(v.deck).toBeUndefined();
    expect(v.deckCount).toBe(9);
  });

  it('lá còn úp của người khác KHÔNG lộ vai', () => {
    const s = vanMoi(3);
    const v = coupModule.viewFor(s, 'p1') as unknown as {
      players: Array<{ id: string; influences: Array<{ role: string | null }> }>;
    };
    const nguoiKhac = v.players.find((p) => p.id === 'p2')!;
    expect(nguoiKhac.influences.every((i) => i.role === null)).toBe(true);
  });

  it('chuỗi JSON view của người khác KHÔNG chứa BẤT KỲ tên vai nào trong 5 vai', () => {
    const s = vanMoi(4);
    const v = coupModule.viewFor(s, 'p1') as unknown as { players: Array<{ id: string }> };
    const nguoiKhac = v.players.filter((p) => p.id !== 'p1');
    const chuoi = JSON.stringify(nguoiKhac);
    CAC_VAI.forEach((vai) => expect(chuoi).not.toContain(vai));
  });

  it('chính chủ VẪN thấy lá của mình', () => {
    const s = vanMoi(3);
    const v = coupModule.viewFor(s, 'p1') as unknown as {
      players: Array<{ id: string; influences: Array<{ role: string | null }> }>;
    };
    const toi = v.players.find((p) => p.id === 'p1')!;
    expect(toi.influences.every((i) => i.role !== null)).toBe(true);
  });

  it('lá ĐÃ LẬT thì ai cũng thấy vai', () => {
    const s = vanMoi(3);
    s.players[1].influences[0].revealed = true;
    const v = coupModule.viewFor(s, 'p1') as unknown as {
      players: Array<{ id: string; influences: Array<{ role: string | null; revealed: boolean }> }>;
    };
    const p2 = v.players.find((p) => p.id === 'p2')!;
    expect(p2.influences[0].role).not.toBe(null);
    expect(p2.influences[1].role).toBe(null);
  });

  it('2 lá đổi bài CHỈ chủ nhân thấy — nguồn rò rỉ dễ quên nhất', () => {
    const s = vanMoi(3);
    s.exchangePlayerId = 'p1';
    s.exchangeDraw = ['duke', 'assassin'];

    const cuaToi = coupModule.viewFor(s, 'p1') as Record<string, unknown>;
    expect(cuaToi.exchangeDraw).toEqual(['duke', 'assassin']);

    const cuaNguoiKhac = coupModule.viewFor(s, 'p2') as Record<string, unknown>;
    expect(cuaNguoiKhac.exchangeDraw).toEqual([]);
    expect(cuaNguoiKhac.exchangeDrawCount).toBe(2);
    expect(JSON.stringify(cuaNguoiKhac.exchangeDraw)).not.toContain('duke');
  });

  it('số lá úp còn lại thì ai cũng biết', () => {
    const s = vanMoi(3);
    s.players[1].influences[0].revealed = true;
    const v = coupModule.viewFor(s, 'p1') as unknown as {
      players: Array<{ id: string; hiddenCount: number }>;
    };
    expect(v.players.find((p) => p.id === 'p2')!.hiddenCount).toBe(1);
  });
});

describe('handleAction định tuyến', () => {
  it('hành động lạ bị từ chối', () => {
    const s = vanMoi(3);
    const r = coupModule.handleAction(s, 'p1', { type: 'khong_ton_tai' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('act thiếu kind bị từ chối', () => {
    const s = vanMoi(3);
    const r = coupModule.handleAction(s, 'p1', { type: 'act' });
    expect(r.ok).toBe(false);
  });

  it('act income chạy được', () => {
    const s = vanMoi(3);
    expect(coupModule.handleAction(s, 'p1', { type: 'act', kind: 'income' }).ok).toBe(true);
    expect(s.players[0].coins).toBe(3);
  });

  it('block thiếu role bị từ chối', () => {
    const s = vanMoi(3);
    coupModule.handleAction(s, 'p1', { type: 'act', kind: 'foreign_aid' });
    const r = coupModule.handleAction(s, 'p2', { type: 'block' });
    expect(r.ok).toBe(false);
  });

  it('exchange_keep thiếu mảng keep bị từ chối', () => {
    const s = vanMoi(3);
    s.phase = 'awaiting_exchange';
    s.exchangePlayerId = 'p1';
    const r = coupModule.handleAction(s, 'p1', { type: 'exchange_keep' });
    expect(r.ok).toBe(false);
  });
});

describe('đồng hồ', () => {
  it('timerSeconds trả 20 khi ván đang chạy', () => {
    expect(coupModule.timerSeconds(vanMoi(3))).toBe(20);
  });

  it('timerSeconds trả null khi ván đã xong', () => {
    const s = vanMoi(3);
    s.finished = true;
    expect(coupModule.timerSeconds(s)).toBe(null);
  });

  it('hết giờ ở pha hành động thì tự Thu nhập', () => {
    const s = vanMoi(3);
    coupModule.onTimeout(s);
    expect(s.players[0].coins).toBe(3);
    expect(s.activePlayerIndex).toBe(1);
  });

  it('hết giờ khi ≥10 xu thì tự Đảo chính người giàu nhất', () => {
    const s = vanMoi(3);
    s.players[0].coins = 10;
    s.players[1].coins = 4;
    s.players[2].coins = 9;
    coupModule.onTimeout(s);
    expect(s.players[0].coins).toBe(3);
    expect(s.pendingLoss).toEqual(['p3']);   // p3 giàu nhất trong số còn lại
  });

  it('hết giờ ở cửa sổ phản ứng = cả bàn cho qua', () => {
    const s = vanMoi(3);
    coupModule.handleAction(s, 'p1', { type: 'act', kind: 'tax' });
    expect(s.phase).toBe('awaiting_challenge');
    coupModule.onTimeout(s);
    expect(s.players[0].coins).toBe(5);
    expect(s.phase).toBe('awaiting_action');
  });

  it('hết giờ ở pha chọn lá thì server lật ngẫu nhiên', () => {
    const s = vanMoi(3);
    s.phase = 'awaiting_lose_influence';
    s.pendingLoss = ['p2'];
    coupModule.onTimeout(s);
    expect(s.players[1].influences.filter((i) => i.revealed)).toHaveLength(1);
    expect(s.pendingLoss).toEqual([]);
  });

  it('hết giờ ở pha đổi bài thì giữ nguyên bài cũ', () => {
    const s = vanMoi(3);
    const baiCu = s.players[0].influences.map((i) => i.role);
    s.phase = 'awaiting_exchange';
    s.exchangePlayerId = 'p1';
    s.exchangeDraw = ['duke', 'assassin'];
    const soLaTruoc = s.deck.length;

    coupModule.onTimeout(s);
    expect(s.players[0].influences.map((i) => i.role)).toEqual(baiCu);
    expect(s.deck).toHaveLength(soLaTruoc + 2);
    expect(s.exchangePlayerId).toBe(null);
  });
});

describe('vòng đời', () => {
  it('onPlayerLeave loại người rời và lật hết lá của họ', () => {
    const s = vanMoi(3);
    coupModule.onPlayerLeave(s, 'p2');
    const p2 = s.players.find((p) => p.id === 'p2')!;
    expect(p2.eliminated).toBe(true);
    expect(p2.influences.every((i) => i.revealed)).toBe(true);
  });

  it('shouldAbort khi còn dưới 2 người sống', () => {
    const s = vanMoi(3);
    expect(coupModule.shouldAbort(s)).toBe(false);
    coupModule.onPlayerLeave(s, 'p2');
    coupModule.onPlayerLeave(s, 'p3');
    expect(coupModule.shouldAbort(s)).toBe(true);
  });

  it('relinkPlayer đổi id ở MỌI chỗ', () => {
    const s = vanMoi(3);
    s.pendingLoss = ['p2'];
    s.exchangePlayerId = 'p2';
    s.winnerIds = ['p2'];
    s.pending = {
      kind: 'steal', actorId: 'p2', targetId: 'p1',
      claimedRole: 'captain', blockerId: 'p2', blockRole: 'captain',
    };
    s.reaction = { kind: 'challenge', eligibleIds: ['p2', 'p3'], respondedIds: ['p2'] };

    coupModule.relinkPlayer(s, 'p2', 'MOI');

    expect(s.players.find((p) => p.id === 'MOI')).toBeTruthy();
    expect(s.pendingLoss).toEqual(['MOI']);
    expect(s.exchangePlayerId).toBe('MOI');
    expect(s.winnerIds).toEqual(['MOI']);
    expect(s.pending!.actorId).toBe('MOI');
    expect(s.pending!.blockerId).toBe('MOI');
    expect(s.reaction!.eligibleIds).toEqual(['MOI', 'p3']);
    expect(s.reaction!.respondedIds).toEqual(['MOI']);
  });

  it('rejoinableName trả tên khi còn đáng chờ, null khi đã xong', () => {
    const s = vanMoi(3);
    expect(coupModule.rejoinableName(s, 'p2')).toBe('p2');
    s.finished = true;
    expect(coupModule.rejoinableName(s, 'p2')).toBe(null);
  });

  it('isFinished phản ánh đúng cờ finished', () => {
    const s = vanMoi(3);
    expect(coupModule.isFinished(s)).toBe(false);
    s.finished = true;
    expect(coupModule.isFinished(s)).toBe(true);
  });
});
