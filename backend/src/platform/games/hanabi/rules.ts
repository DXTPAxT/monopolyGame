// ============================================================
// Hàm thuần của Hanabi. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp,
// và KHÔNG hàm nào được sửa tham số đầu vào.
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §2.3
// ============================================================

import {
  GhiChu, La, MauLa, MOI_MAU, PHAN_BO_SO, TEN_MAU,
} from './types';

/**
 * 50 lá đã xáo. Mọi ngẫu nhiên đi qua `rng` (bài học #2) nên test gieo hạt được.
 * Lá kế tiếp được rút bằng `pop()` từ CUỐI mảng.
 */
export function dungBo(rng: () => number): La[] {
  const bo: La[] = [];
  let id = 0;
  for (const mau of MOI_MAU) {
    for (const so of PHAN_BO_SO) bo.push({ id: id++, mau, so });
  }
  // Fisher–Yates
  for (let i = bo.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tam = bo[i];
    bo[i] = bo[j];
    bo[j] = tam;
  }
  return bo;
}

/** 2–3 người cầm 5 lá; 4–5 người cầm 4 lá. Con số chính thức của Hanabi. */
export function soLaTrenTay(soNguoi: number): number {
  return soNguoi <= 3 ? 5 : 4;
}

export function phaoHoaRong(): Record<MauLa, number> {
  return { do: 0, vang: 0, xanhLa: 0, xanhDuong: 0, trang: 0 };
}

/** Lá này có đúng là số kế tiếp của dây cùng màu không. */
export function xepDuoc(phaoHoa: Record<MauLa, number>, la: La): boolean {
  return phaoHoa[la.mau] === la.so - 1;
}

export function tinhDiem(phaoHoa: Record<MauLa, number>): number {
  return MOI_MAU.reduce((t, m) => t + phaoHoa[m], 0);
}

export function danhHieuTheoDiem(diem: number): string {
  if (diem >= 25) return 'HOÀN HẢO — khán giả đứng dậy vỗ tay';
  if (diem >= 21) return 'Tuyệt vời — người ta còn nhắc mãi';
  if (diem >= 16) return 'Hay — cả phố ngước lên nhìn';
  if (diem >= 11) return 'Tàm tạm — khán giả gật gù';
  if (diem >= 6) return 'Xoàng — khán giả vỗ tay cho phải phép';
  return 'Kinh hoàng — khán giả bỏ về giữa chừng';
}

/** Ghi chú trắng trơn cho một lá vừa rút. Mỗi lần gọi trả một object MỚI. */
export function ghiChuMoi(): GhiChu {
  return { mauDung: null, soDung: null, mauLoai: [], soLoai: [] };
}

/**
 * Nhãn của một lá, ví dụ 'Đỏ 3'.
 *
 * ⚠️ CHỈ được dùng cho lá ĐÃ RỜI KHỎI TAY (vừa đánh hoặc vừa bỏ). Dùng nó để ghi log lúc
 * RÚT BÀI là lộ bài của chính chủ và phá sạch game — xem spec §2.7.
 */
export function nhanLa(la: La): string {
  return `${TEN_MAU[la.mau]} ${la.so}`;
}
