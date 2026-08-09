import { describe, it, expect } from 'vitest';
import { hanabiModule } from '../src/platform/games/hanabi/module';
import { getGameModule, listGames } from '../src/platform/registry';
import { ghiChuMoi, phaoHoaRong, soLaTrenTay } from '../src/platform/games/hanabi/rules';
import { SO_LA_TRONG_BO } from '../src/platform/games/hanabi/types';
import type { GhiChu, HanabiState, La, MauLa } from '../src/platform/games/hanabi/types';
import type { Player, RoomSettings } from '../src/game/types';

function nguoi(n: number): Player[] {
  return Array.from({ length: n }, (_, i) =>
    ({ id: `p${i}`, name: `N${i}`, color: '#000' } as Player));
}
function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}
function ghiChuTrang(n: number): GhiChu[] {
  return Array.from({ length: n }, () => ghiChuMoi());
}
function van(sua: Partial<HanabiState> = {}): HanabiState {
  return {
    roomCode: 'TEST',
    players: [
      { id: 'a', name: 'An', color: '#f00', tay: tay('do3', 'vang2'), ghiChu: ghiChuTrang(2) },
      { id: 'b', name: 'Bình', color: '#0f0', tay: tay('do1', 'trang5'), ghiChu: ghiChuTrang(2) },
    ],
    bo: tay('xanhDuong4'),
    phaoHoa: phaoHoaRong(), baiThai: [],
    xuManhMoi: 8, cauChiDaChay: 0, luot: 0,
    luotCuoiConLai: null, ketQua: null, logs: [],
    ...sua,
  };
}

describe('đăng ký vào platform', () => {
  it('registry trả đúng module', () => {
    expect(getGameModule('hanabi')).toBe(hanabiModule);
  });

  it('sảnh liệt kê được Pháo Hoa, 2–5 người', () => {
    const g = listGames().find((x) => x.id === 'hanabi');
    expect(g?.displayName).toBe('Pháo Hoa');
    expect(g?.minPlayers).toBe(2);
    expect(g?.maxPlayers).toBe(5);
  });
});

describe('init', () => {
  it('chia đúng số lá theo số người, và luôn còn đủ 50 lá trong ván', () => {
    for (const n of [2, 3, 4, 5]) {
      const s = hanabiModule.init('R', nguoi(n), {} as RoomSettings);
      const k = soLaTrenTay(n);
      s.players.forEach((p) => {
        expect(p.tay).toHaveLength(k);
        expect(p.ghiChu).toHaveLength(k);
      });
      expect(s.bo).toHaveLength(SO_LA_TRONG_BO - n * k);
    }
  });

  it('người đầu danh sách đi trước — tất định, không bốc thăm', () => {
    const s = hanabiModule.init('R', nguoi(3), {} as RoomSettings);
    expect(s.luot).toBe(0);
  });

  it('bắt đầu với 8 xu, 0 cầu chì, 5 dây trống', () => {
    const s = hanabiModule.init('R', nguoi(2), {} as RoomSettings);
    expect(s.xuManhMoi).toBe(8);
    expect(s.cauChiDaChay).toBe(0);
    expect(s.phaoHoa).toEqual(phaoHoaRong());
    expect(s.luotCuoiConLai).toBeNull();
    expect(s.ketQua).toBeNull();
  });

  it('ghi đúng một dòng log mở đầu', () => {
    const s = hanabiModule.init('R', nguoi(2), {} as RoomSettings);
    expect(s.logs).toHaveLength(1);
    expect(s.logs[0]).toContain('Bắt đầu ván Pháo Hoa');
  });

  it('mọi lá trong ván có id đôi một khác nhau', () => {
    const s = hanabiModule.init('R', nguoi(4), {} as RoomSettings);
    const tatCa = [...s.bo, ...s.players.flatMap((p) => p.tay)];
    expect(new Set(tatCa.map((l) => l.id)).size).toBe(SO_LA_TRONG_BO);
  });
});

describe('handleAction', () => {
  it('định tuyến đúng ba hành động', () => {
    const s1 = van();
    expect(hanabiModule.handleAction(s1, 'a', { type: 'danh', viTri: 1 }).ok).toBe(true);

    const s2 = van({ xuManhMoi: 3 });
    expect(hanabiModule.handleAction(s2, 'a', { type: 'bo', viTri: 0 }).ok).toBe(true);

    const s3 = van();
    expect(hanabiModule.handleAction(
      s3, 'a', { type: 'manhMoi', toiId: 'b', kieu: 'mau', giaTri: 'do' },
    ).ok).toBe(true);
  });

  it('từ chối hành động lạ', () => {
    const r = hanabiModule.handleAction(van(), 'a', { type: 'bay_len_troi' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });

  it('KHÔNG có hành động "bỏ lượt" — spec §1.5b cấm', () => {
    const r = hanabiModule.handleAction(van(), 'a', { type: 'bo_luot' });
    expect(r.ok).toBe(false);
  });
});

describe('người rời giữa ván — huỷ ván, về sảnh', () => {
  it('onPlayerLeave trả mô tả', () => {
    const moTa = hanabiModule.onPlayerLeave(van(), 'a');
    expect(moTa).toContain('An');
  });

  it('shouldAbort TRUE khi ván chưa xong → phòng về sảnh', () => {
    expect(hanabiModule.shouldAbort(van())).toBe(true);
  });

  it('shouldAbort FALSE khi ván đã xong → giữ màn kết quả', () => {
    const s = van({ ketQua: { lyDo: 'het_bai', diem: 12, danhHieu: 'x' } });
    expect(hanabiModule.shouldAbort(s)).toBe(false);
  });
});

describe('các hook còn lại', () => {
  it('isFinished theo ketQua', () => {
    expect(hanabiModule.isFinished(van())).toBe(false);
    expect(hanabiModule.isFinished(
      van({ ketQua: { lyDo: 'hoan_hao', diem: 25, danhHieu: 'x' } }),
    )).toBe(true);
  });

  it('relinkPlayer đổi id trong players', () => {
    const s = van();
    hanabiModule.relinkPlayer(s, 'a', 'a2');
    expect(s.players.find((p) => p.id === 'a2')).toBeDefined();
    expect(s.players.find((p) => p.id === 'a')).toBeUndefined();
  });

  it('rejoinableName trả tên khi đang chơi, null khi đã xong', () => {
    expect(hanabiModule.rejoinableName(van(), 'a')).toBe('An');
    expect(hanabiModule.rejoinableName(
      van({ ketQua: { lyDo: 'het_bai', diem: 0, danhHieu: 'x' } }), 'a',
    )).toBeNull();
  });

  it('KHÔNG có đồng hồ lượt', () => {
    expect(hanabiModule.timerSeconds(van())).toBeNull();
    expect(hanabiModule.onTimeout(van())).toBeNull();
  });
});
