// ============================================================
// Mô hình dữ liệu Hanabi (Pháo Hoa).
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §2.2
// ============================================================

import { BaseGameState } from '../../types';

export type MauLa = 'do' | 'vang' | 'xanhLa' | 'xanhDuong' | 'trang';

export const MOI_MAU: readonly MauLa[] = ['do', 'vang', 'xanhLa', 'xanhDuong', 'trang'];

/** Phân bố số trong MỘT màu: ba lá 1, hai lá 2/3/4, một lá 5. Tổng 10 lá mỗi màu. */
export const PHAN_BO_SO: readonly number[] = [1, 1, 1, 2, 2, 3, 3, 4, 4, 5];

/** Tên tiếng Việt của màu — dùng cho log và giao diện. */
export const TEN_MAU: Record<MauLa, string> = {
  do: 'Đỏ',
  vang: 'Vàng',
  xanhLa: 'Xanh lá',
  xanhDuong: 'Xanh dương',
  trang: 'Trắng',
};

export const XU_TOI_DA = 8;
export const CAU_CHI_TOI_DA = 3;
export const SO_LA_TRONG_BO = 50;
export const DIEM_TOI_DA = 25;

export interface La {
  /** Định danh duy nhất trong ván. FE dùng làm `key`; test bất biến dùng để bắt lá nhân bản. */
  id: number;
  mau: MauLa;
  so: number; // 1..5
}

/**
 * Manh mối đã ghi cho MỘT ô bài trên tay. Song song 1–1 với `tay`.
 * CÔNG KHAI với mọi người — ai cũng biết ai đã được nói gì.
 */
export interface GhiChu {
  /** Đã được nói THẲNG là màu này. */
  mauDung: MauLa | null;
  /** Đã được nói THẲNG là số này. */
  soDung: number | null;
  /** Suy ra KHÔNG phải các màu này (vì manh mối màu đó không trỏ vào lá này). */
  mauLoai: MauLa[];
  /** Suy ra KHÔNG phải các số này. */
  soLoai: number[];
}

export interface NguoiChoiHanabi {
  id: string;
  name: string;
  color: string;
  /**
   * BÍ MẬT VỚI CHÍNH CHỦ, công khai với mọi người khác.
   * Đây là điểm đảo ngược so với mọi game trước — xem module.viewFor.
   */
  tay: La[];
  /** LUÔN cùng độ dài và cùng thứ tự với `tay`. Công khai với tất cả. */
  ghiChu: GhiChu[];
}

export type LyDoKetThuc =
  | 'hoan_hao'      // đủ 25 điểm
  | 'het_bai'       // bộ bài cạn, mọi người đã chơi nốt lượt cuối
  | 'chay_cau_chi'; // cháy cầu chì thứ 3

export interface KetQua {
  lyDo: LyDoKetThuc;
  diem: number; // 0..25
  danhHieu: string;
}

export interface HanabiState extends BaseGameState {
  roomCode: string;
  players: NguoiChoiHanabi[];
  /** Bài chưa rút. BÍ MẬT VỚI TẤT CẢ, kể cả thứ tự. Rút bằng `pop()` từ cuối. */
  bo: La[];
  /** Số cao nhất đã xếp mỗi màu; 0 = chưa có lá nào. */
  phaoHoa: Record<MauLa, number>;
  baiThai: La[]; // công khai
  xuManhMoi: number; // 0..8
  cauChiDaChay: number; // 0..3
  luot: number; // chỉ số trong `players`
  /**
   * null = bộ bài chưa cạn.
   * Ngược lại là số lượt còn lại của CẢ BÀN. Xem spec §1.5 — thứ tự rất dễ lệch một nhịp.
   */
  luotCuoiConLai: number | null;
  ketQua: KetQua | null;
  logs: string[];
}
