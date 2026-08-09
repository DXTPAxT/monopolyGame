import { describe, it, expect } from 'vitest';
import {
  dungBo, soLaTrenTay, phaoHoaRong, xepDuoc, tinhDiem,
  danhHieuTheoDiem, ghiChuMoi, nhanLa,
} from '../src/platform/games/hanabi/rules';
import {
  MOI_MAU, PHAN_BO_SO, SO_LA_TRONG_BO,
} from '../src/platform/games/hanabi/types';
import type { La, MauLa } from '../src/platform/games/hanabi/types';

/** rng tất định: trả về dãy số cho trước, lặp lại khi hết. */
function rngGieoHat(hat: number): () => number {
  let s = hat;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('dungBo', () => {
  const bo = dungBo(rngGieoHat(1));

  it('có đúng 50 lá', () => {
    expect(bo).toHaveLength(SO_LA_TRONG_BO);
  });

  it('mỗi màu đúng 10 lá', () => {
    for (const mau of MOI_MAU) {
      expect(bo.filter((l) => l.mau === mau)).toHaveLength(10);
    }
  });

  it('mỗi màu có đúng phân bố 3 lá 1, hai lá 2/3/4, một lá 5', () => {
    for (const mau of MOI_MAU) {
      const so = bo.filter((l) => l.mau === mau).map((l) => l.so).sort();
      expect(so).toEqual([...PHAN_BO_SO].sort());
    }
  });

  it('mọi id đôi một khác nhau', () => {
    expect(new Set(bo.map((l) => l.id)).size).toBe(SO_LA_TRONG_BO);
  });

  it('mọi số nằm trong 1..5', () => {
    bo.forEach((l) => {
      expect(l.so).toBeGreaterThanOrEqual(1);
      expect(l.so).toBeLessThanOrEqual(5);
    });
  });

  it('có xáo — hai hạt khác nhau cho hai thứ tự khác nhau', () => {
    const a = dungBo(rngGieoHat(1)).map((l) => `${l.mau}${l.so}`).join('');
    const b = dungBo(rngGieoHat(999)).map((l) => `${l.mau}${l.so}`).join('');
    expect(a).not.toBe(b);
  });

  it('cùng một hạt cho cùng một bộ — tất định', () => {
    const a = dungBo(rngGieoHat(7)).map((l) => l.id).join(',');
    const b = dungBo(rngGieoHat(7)).map((l) => l.id).join(',');
    expect(a).toBe(b);
  });
});

describe('soLaTrenTay', () => {
  it('2 và 3 người cầm 5 lá', () => {
    expect(soLaTrenTay(2)).toBe(5);
    expect(soLaTrenTay(3)).toBe(5);
  });

  it('4 và 5 người cầm 4 lá', () => {
    expect(soLaTrenTay(4)).toBe(4);
    expect(soLaTrenTay(5)).toBe(4);
  });
});

describe('xepDuoc', () => {
  const la = (mau: MauLa, so: number): La => ({ id: 0, mau, so });

  it('lá 1 xếp được lên dây trống', () => {
    expect(xepDuoc(phaoHoaRong(), la('do', 1))).toBe(true);
  });

  it('lá 2 KHÔNG xếp được lên dây trống', () => {
    expect(xepDuoc(phaoHoaRong(), la('do', 2))).toBe(false);
  });

  it('lá 3 xếp được khi dây đang ở 2', () => {
    const ph = phaoHoaRong();
    ph.do = 2;
    expect(xepDuoc(ph, la('do', 3))).toBe(true);
  });

  it('lá cùng số với dây hiện tại thì KHÔNG xếp được (trùng lá)', () => {
    const ph = phaoHoaRong();
    ph.do = 2;
    expect(xepDuoc(ph, la('do', 2))).toBe(false);
  });

  it('dây màu này không ảnh hưởng màu kia', () => {
    const ph = phaoHoaRong();
    ph.do = 4;
    expect(xepDuoc(ph, la('vang', 1))).toBe(true);
    expect(xepDuoc(ph, la('vang', 5))).toBe(false);
  });
});

describe('tinhDiem', () => {
  it('dây trống hết thì 0 điểm', () => {
    expect(tinhDiem(phaoHoaRong())).toBe(0);
  });

  it('cộng tổng cả 5 dây', () => {
    expect(tinhDiem({ do: 5, vang: 3, xanhLa: 0, xanhDuong: 1, trang: 2 })).toBe(11);
  });

  it('đủ 5 dây tới 5 thì 25 điểm', () => {
    expect(tinhDiem({ do: 5, vang: 5, xanhLa: 5, xanhDuong: 5, trang: 5 })).toBe(25);
  });
});

describe('danhHieuTheoDiem', () => {
  it('đúng sáu bậc', () => {
    expect(danhHieuTheoDiem(0)).toContain('Kinh hoàng');
    expect(danhHieuTheoDiem(5)).toContain('Kinh hoàng');
    expect(danhHieuTheoDiem(6)).toContain('Xoàng');
    expect(danhHieuTheoDiem(10)).toContain('Xoàng');
    expect(danhHieuTheoDiem(11)).toContain('Tàm tạm');
    expect(danhHieuTheoDiem(15)).toContain('Tàm tạm');
    expect(danhHieuTheoDiem(16)).toContain('Hay');
    expect(danhHieuTheoDiem(20)).toContain('Hay');
    expect(danhHieuTheoDiem(21)).toContain('Tuyệt vời');
    expect(danhHieuTheoDiem(24)).toContain('Tuyệt vời');
    expect(danhHieuTheoDiem(25)).toContain('HOÀN HẢO');
  });
});

describe('ghiChuMoi', () => {
  it('trắng trơn', () => {
    expect(ghiChuMoi()).toEqual({ mauDung: null, soDung: null, mauLoai: [], soLoai: [] });
  });

  it('mỗi lần gọi là một object MỚI — không dùng chung tham chiếu', () => {
    const a = ghiChuMoi();
    const b = ghiChuMoi();
    a.mauLoai.push('do');
    expect(b.mauLoai).toEqual([]);
  });
});

describe('nhanLa', () => {
  it('ghép tên màu tiếng Việt với số', () => {
    expect(nhanLa({ id: 0, mau: 'do', so: 3 })).toBe('Đỏ 3');
    expect(nhanLa({ id: 1, mau: 'xanhDuong', so: 5 })).toBe('Xanh dương 5');
  });
});
