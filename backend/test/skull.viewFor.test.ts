import { describe, it, expect } from 'vitest';
import { skullModule } from '../src/platform/games/skull/module';
import type { SkullState } from '../src/platform/games/skull/types';
import { Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function thanhVien(id: string): Player {
  return {
    id, name: id, money: 0, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

function vanMoi(soNguoi = 3): SkullState {
  const ps = Array.from({ length: soNguoi }, (_, i) => thanhVien(`p${i + 1}`));
  return skullModule.init('ROOM', ps, DEFAULT_ROOM_SETTINGS);
}

describe('init', () => {
  it('mỗi người 3 Hoa + 1 Sọ, chưa ai đặt thẻ', () => {
    const s = vanMoi(3);
    s.players.forEach((p) => {
      expect(p.hand.filter((c) => c === 'rose')).toHaveLength(3);
      expect(p.hand.filter((c) => c === 'skull')).toHaveLength(1);
      expect(p.stack).toEqual([]);
      expect(p.wins).toBe(0);
    });
    expect(s.phase).toBe('placing_first');
  });
});

describe('viewFor — CHỐNG RÒ RỈ THÔNG TIN', () => {
  it('người khác KHÔNG thấy loại thẻ trên tay và trong chồng của mình', () => {
    const s = vanMoi(3);
    // p1 đặt úp lá Sọ.
    skullModule.handleAction(s, 'p1', { type: 'place_first', card: 'skull' });

    const viewCuaP2 = skullModule.viewFor(s, 'p2');
    const p1TrongMatP2 = (viewCuaP2.players as Array<Record<string, unknown>>)[0];

    expect(p1TrongMatP2.hand).toEqual([]);
    expect(p1TrongMatP2.stack).toEqual([]);
    expect(p1TrongMatP2.handCount).toBe(3);
    expect(p1TrongMatP2.stackCount).toBe(1);
  });

  it('chuỗi JSON của view KHÔNG chứa chữ "skull" khi người khác chưa lật', () => {
    const s = vanMoi(3);
    s.players.forEach((p) => skullModule.handleAction(s, p.id, { type: 'place_first', card: 'skull' }));

    // p2 nhìn: chỉ được thấy Sọ CỦA CHÍNH MÌNH, không thấy của p1/p3.
    const view = skullModule.viewFor(s, 'p2') as unknown as { players: Array<Record<string, unknown>> };
    const nguoiKhac = view.players.filter((p) => p.id !== 'p2');
    expect(JSON.stringify(nguoiKhac)).not.toContain('skull');
  });

  it('chính chủ VẪN thấy thẻ của mình', () => {
    const s = vanMoi(3);
    skullModule.handleAction(s, 'p1', { type: 'place_first', card: 'skull' });

    const view = skullModule.viewFor(s, 'p1') as unknown as { players: Array<Record<string, unknown>> };
    const toi = view.players.find((p) => p.id === 'p1')!;
    expect(toi.stack).toEqual(['skull']);
    expect((toi.hand as string[]).length).toBe(3);
  });

  it('thẻ ĐÃ LẬT thì ai cũng thấy', () => {
    const s = vanMoi(2);
    s.players[0].stack = ['rose'];
    s.players[0].revealed = ['skull'];
    const view = skullModule.viewFor(s, 'p2') as unknown as { players: Array<Record<string, unknown>> };
    expect(view.players[0].revealed).toEqual(['skull']);
  });
});

describe('handleAction định tuyến đúng', () => {
  it('hành động lạ bị từ chối', () => {
    const s = vanMoi(3);
    const r = skullModule.handleAction(s, 'p1', { type: 'khong_ton_tai' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('place_first thiếu tham số card thì bị từ chối', () => {
    const s = vanMoi(3);
    const r = skullModule.handleAction(s, 'p1', { type: 'place_first' });
    expect(r.ok).toBe(false);
  });
});

describe('vòng đời', () => {
  it('onPlayerLeave loại người rời khỏi ván', () => {
    const s = vanMoi(3);
    skullModule.onPlayerLeave(s, 'p2');
    expect(s.players.find((p) => p.id === 'p2')!.eliminated).toBe(true);
  });

  it('shouldAbort khi còn dưới 2 người chưa bị loại', () => {
    const s = vanMoi(3);
    expect(skullModule.shouldAbort(s)).toBe(false);
    s.players[1].eliminated = true;
    s.players[2].eliminated = true;
    expect(skullModule.shouldAbort(s)).toBe(true);
  });

  it('không dùng đồng hồ lượt', () => {
    expect(skullModule.timerSeconds(vanMoi(3))).toBe(null);
    expect(skullModule.onTimeout(vanMoi(3))).toBe(null);
  });
});
