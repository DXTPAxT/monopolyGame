import { describe, it, expect } from 'vitest';
import {
  CANH, SO_DIEM, KE, dungBangKe, trongBan, coDuongCheo,
  banKhoiDau, doiBen, demQuan, bamThe,
} from '../src/platform/games/coganh/rules';

/** Đổi (hàng, cột) sang chỉ số phẳng — dùng cho test cho dễ đọc. */
const o = (h: number, c: number) => h * CANH + c;

describe('coDuongCheo', () => {
  it('điểm có (hàng+cột) chẵn thì có đường chéo', () => {
    expect(coDuongCheo(0, 0)).toBe(true);
    expect(coDuongCheo(2, 2)).toBe(true);
    expect(coDuongCheo(1, 3)).toBe(true);
  });

  it('điểm có (hàng+cột) lẻ thì KHÔNG có đường chéo', () => {
    expect(coDuongCheo(0, 1)).toBe(false);
    expect(coDuongCheo(2, 1)).toBe(false);
  });
});

describe('trongBan', () => {
  it('nhận điểm trong bàn, loại điểm ngoài bàn', () => {
    expect(trongBan(0, 0)).toBe(true);
    expect(trongBan(4, 4)).toBe(true);
    expect(trongBan(-1, 0)).toBe(false);
    expect(trongBan(0, 5)).toBe(false);
  });
});

describe('KE — bảng láng giềng', () => {
  it('có đúng 25 mục', () => {
    expect(KE).toHaveLength(SO_DIEM);
  });

  it('góc (0,0) có 3 láng giềng', () => {
    expect([...KE[o(0, 0)]].sort()).toEqual([o(0, 1), o(1, 0), o(1, 1)].sort());
  });

  it('tâm (2,2) có đủ 8 láng giềng', () => {
    expect(KE[o(2, 2)]).toHaveLength(8);
  });

  it('điểm lẻ (0,1) chỉ có 3 láng giềng, KHÔNG có đường chéo', () => {
    expect([...KE[o(0, 1)]].sort()).toEqual([o(0, 0), o(0, 2), o(1, 1)].sort());
  });

  it('tổng bậc bằng 112, tức là 56 cạnh', () => {
    // CẢNH BÁO: 56 là số CẠNH của đồ thị, khác với 26 nét vẽ trên SVG
    // (một nét ngang chạy suốt bàn bằng 4 cạnh). Đừng khẳng định 26 ở đây.
    const tongBac = KE.reduce((t, ds) => t + ds.length, 0);
    expect(tongBac).toBe(112);
  });

  it('quan hệ láng giềng đối xứng hai chiều', () => {
    for (let i = 0; i < SO_DIEM; i++) {
      for (const j of KE[i]) expect(KE[j]).toContain(i);
    }
  });

  it('dungBangKe() dựng lại đúng bằng hằng KE', () => {
    expect(dungBangKe()).toEqual(KE);
  });
});

describe('banKhoiDau', () => {
  const ban = banKhoiDau();

  it('có 25 điểm, 8 Đen, 8 Trắng, 9 trống', () => {
    expect(ban).toHaveLength(SO_DIEM);
    expect(demQuan(ban, 1)).toBe(8);
    expect(demQuan(ban, 2)).toBe(8);
    expect(ban.filter((q) => q === 0)).toHaveLength(9);
  });

  it('Trắng giữ trọn hàng 0 và ba điểm cột 4', () => {
    [o(0, 0), o(0, 1), o(0, 2), o(0, 3), o(0, 4), o(1, 4), o(2, 4), o(3, 4)]
      .forEach((i) => expect(ban[i]).toBe(2));
  });

  it('Đen giữ trọn hàng 4 và ba điểm cột 0', () => {
    [o(4, 0), o(4, 1), o(4, 2), o(4, 3), o(4, 4), o(1, 0), o(2, 0), o(3, 0)]
      .forEach((i) => expect(ban[i]).toBe(1));
  });

  it('ô 3×3 ở giữa trống hết', () => {
    for (let h = 1; h <= 3; h++) {
      for (let c = 1; c <= 3; c++) expect(ban[o(h, c)]).toBe(0);
    }
  });
});

describe('doiBen / bamThe', () => {
  it('doiBen đảo qua lại', () => {
    expect(doiBen(1)).toBe(2);
    expect(doiBen(2)).toBe(1);
  });

  it('bamThe phân biệt được bên đi, dù bàn giống hệt nhau', () => {
    const ban = banKhoiDau();
    expect(bamThe(ban, 1)).not.toBe(bamThe(ban, 2));
  });
});
