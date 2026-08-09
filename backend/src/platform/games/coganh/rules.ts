// ============================================================
// Hàm thuần của Cờ Gánh. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp.
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §2, §4
// ============================================================

import { BenCo, Quan } from './types';

export const CANH = 5;
export const SO_DIEM = CANH * CANH;

const HUONG_THANG: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const HUONG_CHEO: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export function trongBan(h: number, c: number): boolean {
  return h >= 0 && h < CANH && c >= 0 && c < CANH;
}

/**
 * Điểm (h,c) có đường chéo KHI VÀ CHỈ KHI (h+c) chẵn.
 * Đây là quy tắc tạo ra hình sao đặc trưng của bàn Cờ Gánh, và nó quyết định
 * quân đứng ở đâu thì đi được mấy hướng.
 */
export function coDuongCheo(h: number, c: number): boolean {
  return (h + c) % 2 === 0;
}

/** Bảng láng giềng theo đường kẻ. Dựng một lần, dùng cho cả nước đi lẫn dò liên thông. */
export function dungBangKe(): number[][] {
  const ke: number[][] = [];
  for (let h = 0; h < CANH; h++) {
    for (let c = 0; c < CANH; c++) {
      const huong = coDuongCheo(h, c) ? [...HUONG_THANG, ...HUONG_CHEO] : HUONG_THANG;
      ke[h * CANH + c] = huong
        .filter(([dh, dc]) => trongBan(h + dh, c + dc))
        .map(([dh, dc]) => (h + dh) * CANH + (c + dc));
    }
  }
  return ke;
}

export const KE: number[][] = dungBangKe();

/**
 * Thế cờ khởi đầu: mỗi bên giữ trọn một nửa vành ngoài.
 * Trắng = cả hàng 0 + ba điểm cột 4. Đen = cả hàng 4 + ba điểm cột 0. Giữa trống 3×3.
 */
export function banKhoiDau(): Quan[] {
  const ban: Quan[] = new Array<Quan>(SO_DIEM).fill(0);
  for (let c = 0; c < CANH; c++) {
    ban[c] = 2;                       // hàng 0 → Trắng
    ban[4 * CANH + c] = 1;            // hàng 4 → Đen
  }
  for (let h = 1; h <= 3; h++) {
    ban[h * CANH + 0] = 1;            // cột 0 → Đen
    ban[h * CANH + 4] = 2;            // cột 4 → Trắng
  }
  return ban;
}

export function doiBen(b: BenCo): BenCo {
  return b === 1 ? 2 : 1;
}

export function demQuan(ban: Quan[], b: BenCo): number {
  return ban.reduce<number>((t, q) => (q === b ? t + 1 : t), 0);
}

/**
 * Băm thế cờ để bắt luật lặp. Khoá PHẢI gồm cả bên sắp đi — cùng một bàn nhưng khác
 * lượt là hai thế cờ khác nhau.
 */
export function bamThe(ban: Quan[], luot: BenCo): string {
  return `${ban.join('')}|${luot}`;
}
