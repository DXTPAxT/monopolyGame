import { describe, it, expect } from 'vitest';
import { danh, boLa, manhMoi } from '../src/platform/games/hanabi/engine';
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

function van(soNguoi: number, sua: Partial<HanabiState> = {}): HanabiState {
  const players = Array.from({ length: soNguoi }, (_, i) => ({
    id: `p${i}`, name: `N${i}`, color: '#000',
    tay: tay('do1', 'vang1'), ghiChu: ghiChuTrang(2),
  }));
  return {
    roomCode: 'TEST',
    players,
    bo: [],
    phaoHoa: phaoHoaRong(),
    baiThai: [],
    xuManhMoi: 4,
    cauChiDaChay: 0,
    luot: 0,
    luotCuoiConLai: null,
    ketQua: null,
    logs: [],
    ...sua,
  };
}

describe('cháy hết cầu chì', () => {
  it('cầu chì thứ 3 kết thúc ván ngay', () => {
    const s = van(2, { cauChiDaChay: 2, bo: tay('trang5') });
    s.players[0].tay = tay('do5'); // không xếp được lên dây trống
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.ketQua?.lyDo).toBe('chay_cau_chi');
  });

  it('VẪN TÍNH ĐIỂM đã xếp được, không phải 0 — quyết định ở spec §1.5', () => {
    const s = van(2, {
      cauChiDaChay: 2,
      phaoHoa: { do: 3, vang: 2, xanhLa: 0, xanhDuong: 1, trang: 0 },
      bo: tay('trang5'),
    });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.ketQua?.diem).toBe(6);
    expect(s.ketQua?.danhHieu).toContain('Xoàng');
  });

  it('KHÔNG rút lá thay thế sau khi cháy hết cầu chì', () => {
    const s = van(2, { cauChiDaChay: 2, bo: tay('trang5') });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.bo).toHaveLength(1);
    expect(s.players[0].tay).toHaveLength(0);
  });

  it('KHÔNG chuyển lượt sau khi cháy hết cầu chì', () => {
    const s = van(2, { cauChiDaChay: 2, bo: tay('trang5') });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.luot).toBe(0);
  });
});

describe('hoàn hảo 25 điểm', () => {
  it('lá cuối cùng đưa điểm lên 25 thì kết thúc "hoan_hao"', () => {
    const s = van(2, {
      phaoHoa: { do: 5, vang: 5, xanhLa: 5, xanhDuong: 5, trang: 4 },
      bo: tay('do1'),
    });
    s.players[0].tay = tay('trang5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.ketQua).toEqual({
      lyDo: 'hoan_hao', diem: 25,
      danhHieu: 'HOÀN HẢO — khán giả đứng dậy vỗ tay',
    });
  });
});

describe('hết bài — đếm ngược lượt cuối', () => {
  it('2 người: sau khi bộ cạn, MỖI người được đúng 1 lượt nữa', () => {
    // Bộ còn đúng 1 lá. p0 bỏ bài → rút nốt lá cuối → bộ cạn.
    const s = van(2, { bo: tay('do5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    expect(s.bo).toHaveLength(0);
    expect(s.luotCuoiConLai).toBe(2);
    expect(s.ketQua).toBeNull();
    expect(s.luot).toBe(1);

    manhMoi(s, 'p1', 'p0', 'mau', 'do'); // lượt cuối của p1
    expect(s.luotCuoiConLai).toBe(1);
    expect(s.ketQua).toBeNull();
    expect(s.luot).toBe(0);

    manhMoi(s, 'p0', 'p1', 'mau', 'do'); // lượt cuối của p0
    expect(s.ketQua?.lyDo).toBe('het_bai');
  });

  it('4 người: đúng 4 lượt nữa sau khi bộ cạn', () => {
    const s = van(4, { bo: tay('do5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    expect(s.luotCuoiConLai).toBe(4);

    for (let i = 1; i <= 3; i++) {
      expect(s.ketQua).toBeNull();
      manhMoi(s, `p${i}`, 'p0', 'mau', 'vang');
    }
    expect(s.luotCuoiConLai).toBe(1);
    expect(s.ketQua).toBeNull();

    manhMoi(s, 'p0', 'p1', 'mau', 'vang');
    expect(s.ketQua?.lyDo).toBe('het_bai');
  });

  it('ghi log đúng một lần khi bộ bài cạn', () => {
    const s = van(2, { bo: tay('do5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    const dem = s.logs.filter((l) => l.includes('Bộ bài đã hết')).length;
    expect(dem).toBe(1);
  });
});

describe('LOG — luật sắt số 1: không bao giờ lộ lá vừa rút', () => {
  it('dòng log lúc rút KHÔNG chứa màu hay số', () => {
    const s = van(2, { bo: tay('trang5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    const dongRut = s.logs.find((l) => l.includes('rút'));
    expect(dongRut).toBe('N0 rút 1 lá mới.');
    expect(dongRut).not.toContain('Trắng');
    expect(dongRut).not.toContain('5');
  });

  it('không dòng log nào nêu tên lá đang nằm trên tay ai', () => {
    const s = van(2, { bo: tay('trang5'), xuManhMoi: 4 });
    boLa(s, 'p0', 0);
    // Sau nước này, Trắng 5 nằm trên tay N0. Không dòng nào được nhắc tới nó.
    expect(s.logs.join('\n')).not.toContain('Trắng 5');
  });
});

describe('LOG — đối chiếu từng chữ (bài học #3)', () => {
  it('đánh xếp được', () => {
    const s = van(2, { bo: [] });
    s.players[0].tay = tay('do1');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 đánh lá 1 — Đỏ 1. Xếp được! Dây Đỏ lên 1.');
  });

  it('đánh hỏng', () => {
    const s = van(2, { bo: [] });
    s.players[0].tay = tay('do4');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 đánh lá 1 — Đỏ 4. Không xếp được, cháy 1 cầu chì (1/3).');
  });

  it('hoàn thành dây', () => {
    const s = van(2, { bo: [], xuManhMoi: 2, phaoHoa: { ...phaoHoaRong(), do: 4 } });
    s.players[0].tay = tay('do5');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 đánh lá 1 — Đỏ 5. Dây Đỏ hoàn thành! Hồi 1 xu manh mối.');
  });

  it('bỏ bài', () => {
    const s = van(2, { bo: [], xuManhMoi: 2 });
    boLa(s, 'p0', 0);
    expect(s.logs[0]).toBe('N0 bỏ lá 1 — Đỏ 1. Hồi 1 xu manh mối (còn 3).');
  });

  it('cho manh mối — vị trí đếm từ 1', () => {
    const s = van(2, { bo: [], xuManhMoi: 5 });
    s.players[1].tay = tay('do1', 'vang2', 'do3');
    s.players[1].ghiChu = ghiChuTrang(3);
    manhMoi(s, 'p0', 'p1', 'mau', 'do');
    expect(s.logs[0]).toBe('N0 mách N1: lá 1, 3 mang màu Đỏ. (còn 4 xu)');
  });

  it('cho manh mối số', () => {
    const s = van(2, { bo: [], xuManhMoi: 5 });
    s.players[1].tay = tay('do1', 'vang2', 'do3');
    s.players[1].ghiChu = ghiChuTrang(3);
    manhMoi(s, 'p0', 'p1', 'so', 2);
    expect(s.logs[0]).toBe('N0 mách N1: lá 2 mang số 2. (còn 4 xu)');
  });

  it('dòng kết thúc đứng SAU dòng hành động', () => {
    const s = van(2, { bo: [], cauChiDaChay: 2 });
    s.players[0].tay = tay('do4');
    s.players[0].ghiChu = ghiChuTrang(1);
    danh(s, 'p0', 0);
    expect(s.logs[0]).toContain('cháy 1 cầu chì');
    expect(s.logs[1]).toContain('Kết thúc:');
  });
});
