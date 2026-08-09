import { describe, it, expect } from 'vitest';
import { docGhiChu, viTriKhop, MOI_MAU } from './types';
import type { GhiChu, La, MauLa } from './types';

function g(sua: Partial<GhiChu> = {}): GhiChu {
  return { mauDung: null, soDung: null, mauLoai: [], soLoai: [], ...sua };
}
function tay(...moTa: string[]): La[] {
  return moTa.map((s, i) => ({
    id: i, mau: s.slice(0, -1) as MauLa, so: Number(s.slice(-1)),
  }));
}

describe('docGhiChu', () => {
  it('chưa biết gì thì trả null cả hai', () => {
    expect(docGhiChu(g())).toEqual({ mau: null, so: null });
  });

  it('đã được nói thẳng thì trả luôn', () => {
    expect(docGhiChu(g({ mauDung: 'do', soDung: 3 }))).toEqual({ mau: 'do', so: 3 });
  });

  it('loại trừ đủ 4 màu thì suy ra màu còn lại', () => {
    const loai = MOI_MAU.filter((m) => m !== 'vang');
    expect(docGhiChu(g({ mauLoai: [...loai] })).mau).toBe('vang');
  });

  it('loại trừ mới 3 màu thì CHƯA suy ra được', () => {
    expect(docGhiChu(g({ mauLoai: ['do', 'trang', 'xanhLa'] })).mau).toBeNull();
  });

  it('loại trừ đủ 4 số thì suy ra số còn lại', () => {
    expect(docGhiChu(g({ soLoai: [1, 2, 3, 5] })).so).toBe(4);
  });

  it('loại trừ mới 3 số thì CHƯA suy ra được', () => {
    expect(docGhiChu(g({ soLoai: [1, 2, 3] })).so).toBeNull();
  });
});

describe('viTriKhop', () => {
  const t = tay('do3', 'vang1', 'do1', 'trang5');

  it('tìm đúng các lá cùng màu', () => {
    expect(viTriKhop(t, 'mau', 'do')).toEqual([0, 2]);
  });

  it('tìm đúng các lá cùng số', () => {
    expect(viTriKhop(t, 'so', 1)).toEqual([1, 2]);
  });

  it('không có lá nào khớp thì trả mảng rỗng', () => {
    expect(viTriKhop(t, 'mau', 'xanhDuong')).toEqual([]);
    expect(viTriKhop(t, 'so', 4)).toEqual([]);
  });
});
