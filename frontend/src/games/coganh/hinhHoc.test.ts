import { describe, it, expect } from 'vitest';
import { CANH, toaDo, duongKe } from './hinhHoc';

describe('toaDo', () => {
  it('ô 0 nằm ở góc trên trái', () => {
    expect(toaDo(0)).toEqual({ x: 0, y: 0 });
  });

  it('ô 24 nằm ở góc dưới phải', () => {
    expect(toaDo(24)).toEqual({ x: 100, y: 100 });
  });

  it('ô 12 nằm ở tâm', () => {
    expect(toaDo(12)).toEqual({ x: 50, y: 50 });
  });
});

describe('duongKe', () => {
  const nets = duongKe();

  it('có đúng 26 nét: 5 ngang + 5 dọc + 16 chéo', () => {
    // CẢNH BÁO: 26 là số NÉT VẼ, khác 56 cạnh của đồ thị ở backend.
    expect(nets).toHaveLength(26);
  });

  it('mỗi ô vuông nhỏ có đúng một đường chéo', () => {
    const cheo = nets.filter((n) => n.x1 !== n.x2 && n.y1 !== n.y2);
    expect(cheo).toHaveLength((CANH - 1) * (CANH - 1));
  });

  it('ô vuông có góc trên-trái (h+c) chẵn thì lấy chéo CHÍNH (trái-trên → phải-dưới)', () => {
    // Ô vuông (0,0): góc tại (0,0), chéo chính đi từ (0,0) tới (25,25).
    expect(nets).toContainEqual({ x1: 0, y1: 0, x2: 25, y2: 25 });
  });

  it('ô vuông có góc trên-trái (h+c) lẻ thì lấy chéo PHỤ (phải-trên → trái-dưới)', () => {
    // Ô vuông (0,1): góc tại (25,0), chéo phụ đi từ (50,0) tới (25,25).
    expect(nets).toContainEqual({ x1: 50, y1: 0, x2: 25, y2: 25 });
  });
});
