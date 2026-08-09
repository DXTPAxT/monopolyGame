import { describe, it, expect } from 'vitest';
import { coGanhModule } from '../src/platform/games/coganh/module';
import { getGameModule, listGames } from '../src/platform/registry';
import { banKhoiDau, bamThe, CANH } from '../src/platform/games/coganh/rules';
import type { CoGanhState } from '../src/platform/games/coganh/types';
import type { Player, RoomSettings } from '../src/game/types';

const o = (h: number, c: number) => h * CANH + c;

function haiNguoi(): Player[] {
  return [
    { id: 'a', name: 'An', color: '#000' } as Player,
    { id: 'b', name: 'Bình', color: '#fff' } as Player,
  ];
}

function van(sua: Partial<CoGanhState> = {}): CoGanhState {
  const ban = banKhoiDau();
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#000', ben: 1 },
      { id: 'b', name: 'Bình', color: '#fff', ben: 2 },
    ],
    ban, luot: 1, soNuoc: 0, lichSuThe: { [bamThe(ban, 1)]: 1 },
    nuocCuoi: null, ketThuc: null, logs: [], ...sua,
  };
}

describe('đăng ký vào platform', () => {
  it('registry trả đúng module', () => {
    expect(getGameModule('coganh')).toBe(coGanhModule);
  });

  it('sảnh liệt kê được Cờ Gánh, đúng 2 người', () => {
    const g = listGames().find((x) => x.id === 'coganh');
    expect(g?.minPlayers).toBe(2);
    expect(g?.maxPlayers).toBe(2);
  });
});

describe('init', () => {
  it('chia đúng hai bên, Đen đi trước, ghi thế khởi đầu vào lichSuThe', () => {
    const s = coGanhModule.init('R1', haiNguoi(), {} as RoomSettings);
    expect(s.players).toHaveLength(2);
    expect([...s.players.map((p) => p.ben)].sort()).toEqual([1, 2]);
    expect(s.luot).toBe(1);
    expect(s.lichSuThe[bamThe(s.ban, 1)]).toBe(1);
    expect(s.logs).toHaveLength(1);
  });
});

describe('viewFor', () => {
  it('KHÔNG BAO GIỜ lộ lichSuThe ra client', () => {
    const v = coGanhModule.viewFor(van(), 'a');
    expect('lichSuThe' in v).toBe(false);
    expect(JSON.stringify(v)).not.toContain('lichSuThe');
  });

  it('gửi goiY cho người đang tới lượt', () => {
    const v = coGanhModule.viewFor(van(), 'a') as unknown as { goiY: Record<number, unknown> };
    expect(Object.keys(v.goiY).length).toBeGreaterThan(0);
  });

  it('gửi goiY RỖNG cho người đang chờ', () => {
    const v = coGanhModule.viewFor(van(), 'b') as unknown as { goiY: Record<number, unknown> };
    expect(Object.keys(v.goiY)).toHaveLength(0);
  });

  it('gửi goiY RỖNG khi ván đã kết thúc', () => {
    const s = van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } });
    const v = coGanhModule.viewFor(s, 'a') as unknown as { goiY: Record<number, unknown> };
    expect(Object.keys(v.goiY)).toHaveLength(0);
  });
});

describe('onPlayerLeave', () => {
  it('đối thủ thắng khi một người rời giữa ván', () => {
    const s = van();
    coGanhModule.onPlayerLeave(s, 'a');
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'b', lyDo: 'roi_phong' });
  });

  it('GIỮ NGUYÊN đủ 2 người để màn kết còn hiện tên', () => {
    const s = van();
    coGanhModule.onPlayerLeave(s, 'a');
    expect(s.players).toHaveLength(2);
  });

  it('KHÔNG ghi đè kết quả đã có — ca đua hai đồng hồ (spec §2.9)', () => {
    // Đồng hồ nước đi đã xử thua 'a' trước, sau đó ân hạn reconnect mới hết.
    const s = van({ ketThuc: { loai: 'thang', winnerId: 'b', lyDo: 'het_gio' } });
    coGanhModule.onPlayerLeave(s, 'a');
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'b', lyDo: 'het_gio' });
  });
});

describe('các hook còn lại', () => {
  it('shouldAbort false khi ván đã có kết quả', () => {
    expect(coGanhModule.shouldAbort(van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } }))).toBe(false);
  });

  it('relinkPlayer đổi cả id trong players lẫn winnerId', () => {
    const s = van({ ketThuc: { loai: 'thang', winnerId: 'a', lyDo: 'het_gio' } });
    coGanhModule.relinkPlayer(s, 'a', 'a2');
    expect(s.players.find((p) => p.id === 'a2')).toBeDefined();
    expect(s.ketThuc).toEqual({ loai: 'thang', winnerId: 'a2', lyDo: 'het_gio' });
  });

  it('rejoinableName trả tên khi đang chơi, null khi đã xong', () => {
    expect(coGanhModule.rejoinableName(van(), 'a')).toBe('An');
    expect(coGanhModule.rejoinableName(van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } }), 'a')).toBeNull();
  });

  it('timerSeconds 60 khi đang chơi, null khi đã xong', () => {
    expect(coGanhModule.timerSeconds(van())).toBe(60);
    expect(coGanhModule.timerSeconds(van({ ketThuc: { loai: 'hoa', lyDo: 'qua_dai' } }))).toBeNull();
  });

  it('handleAction từ chối hành động lạ', () => {
    const r = coGanhModule.handleAction(van(), 'a', { type: 'bay_len_troi' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('handleAction chạy được nước đi hợp lệ', () => {
    const s = van();
    const r = coGanhModule.handleAction(s, 'a', { type: 'di_chuyen', tu: o(4, 1), den: o(3, 1) });
    expect(r.ok).toBe(true);
    expect(s.luot).toBe(2);
  });
});
