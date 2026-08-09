import { describe, it, expect } from 'vitest';
import { hanabiModule } from '../src/platform/games/hanabi/module';
import { ghiChuMoi, phaoHoaRong } from '../src/platform/games/hanabi/rules';
import type { GhiChu, HanabiState, La, MauLa } from '../src/platform/games/hanabi/types';

function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}

function van(): HanabiState {
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2'), ghiChu: ghiChuTrang(2) },
      { id: 'b', name: 'Bình', color: '#0f0', tay: tay('trang5', 'xanhLa1'), ghiChu: ghiChuTrang(2) },
    ],
    bo: tay('xanhDuong4', 'do1'),
    phaoHoa: phaoHoaRong(),
    baiThai: [],
    xuManhMoi: 8,
    cauChiDaChay: 0,
    luot: 0,
    luotCuoiConLai: null,
    ketQua: null,
    logs: [],
  };
}

interface NguoiChoiView {
  id: string;
  tay: La[] | null;
  soLaTrenTay: number;
  ghiChu: GhiChu[];
}
function xem(playerId: string) {
  return hanabiModule.viewFor(van(), playerId) as unknown as {
    players: NguoiChoiView[];
    soLaConLai: number;
    bo?: unknown;
  };
}

describe('viewFor — CHIỀU ĐI: giấu bài của CHÍNH người xem', () => {
  it('An KHÔNG thấy bài của An', () => {
    const v = xem('a');
    expect(v.players.find((p) => p.id === 'a')!.tay).toBeNull();
  });

  it('nhưng vẫn biết mình cầm mấy lá', () => {
    const v = xem('a');
    expect(v.players.find((p) => p.id === 'a')!.soLaTrenTay).toBe(2);
  });

  it('bài của An không lộ ở BẤT KỲ đâu trong payload', () => {
    // An cầm Đỏ 3 và Vàng 2. Bình cầm Trắng 5 và Xanh lá 1.
    // Trong view của An, không được có lá nào mang id 0 hoặc 1 kèm mau/so.
    const chuoi = JSON.stringify(xem('a'));
    const laCuaAn = van().players[0].tay;
    for (const la of laCuaAn) {
      expect(chuoi).not.toContain(`"id":${la.id},"mau":"${la.mau}"`);
    }
  });
});

describe('viewFor — CHIỀU VỀ: LỘ bài của mọi người khác', () => {
  it('An THẤY đầy đủ bài của Bình', () => {
    const v = xem('a');
    const b = v.players.find((p) => p.id === 'b')!;
    expect(b.tay).not.toBeNull();
    expect(b.tay!.map((l) => `${l.mau}${l.so}`)).toEqual(['trang5', 'xanhLa1']);
  });

  it('Bình THẤY đầy đủ bài của An — đối xứng', () => {
    const v = xem('b');
    const a = v.players.find((p) => p.id === 'a')!;
    expect(a.tay!.map((l) => `${l.mau}${l.so}`)).toEqual(['do3', 'vang2']);
    expect(v.players.find((p) => p.id === 'b')!.tay).toBeNull();
  });
});

describe('viewFor — bộ bài', () => {
  it('KHÔNG gửi `bo` cho bất kỳ ai', () => {
    for (const id of ['a', 'b']) {
      const v = xem(id);
      expect('bo' in v).toBe(false);
      expect(JSON.stringify(v)).not.toContain('"bo"');
    }
  });

  it('chỉ gửi SỐ LƯỢNG lá còn lại', () => {
    expect(xem('a').soLaConLai).toBe(2);
  });
});

describe('viewFor — ghi chú thì ai cũng thấy của ai', () => {
  it('An thấy ghi chú của cả hai người', () => {
    const v = xem('a');
    expect(v.players.find((p) => p.id === 'a')!.ghiChu).toHaveLength(2);
    expect(v.players.find((p) => p.id === 'b')!.ghiChu).toHaveLength(2);
  });
});
