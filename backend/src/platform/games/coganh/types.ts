// ============================================================
// Mô hình dữ liệu Cờ Gánh.
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §3
// ============================================================

import { BaseGameState } from '../../types';

/** Nội dung một giao điểm. */
export type Quan = 0 | 1 | 2; // 0 trống · 1 Đen · 2 Trắng

/** Bên cầm quân. Đen (1) luôn đi trước. */
export type BenCo = 1 | 2;

export interface CoGanhPlayer {
  id: string;
  name: string;
  color: string;
  ben: BenCo;
}

/**
 * Lý do kết thúc, dạng MÃ chứ không phải câu chữ.
 * Giao diện tự dịch sang tiếng Việt. TUYỆT ĐỐI không để giao diện so khớp chuỗi hiển thị —
 * chữ hiển thị là thứ sẽ sửa, mã thì không.
 */
export type LyDoKetThuc =
  | 'het_quan'     // đối phương còn 0 quân
  | 'het_gio'      // hết 60 giây
  | 'roi_phong'    // đối phương rời phòng
  | 'het_nuoc_di'  // lưới an toàn, xem spec §2.8
  | 'lap_the'      // lặp thế cờ lần thứ 3
  | 'qua_dai';     // chạm 200 nước

export type KetThuc =
  | { loai: 'thang'; winnerId: string; lyDo: LyDoKetThuc }
  | { loai: 'hoa'; lyDo: LyDoKetThuc };

/** Một nước đi được, kèm các ô sẽ đổi màu nếu đi nước đó. */
export interface GoiYNuoc {
  den: number;
  an: number[];
}

export interface CoGanhState extends BaseGameState {
  roomCode: string;
  players: CoGanhPlayer[]; // đúng 2
  ban: Quan[];             // đúng 25 phần tử
  luot: BenCo;
  soNuoc: number;          // TỔNG nước đi của CẢ HAI bên
  /** Băm thế cờ → số lần gặp. KHÔNG BAO GIỜ gửi cho client (xem module.viewFor). */
  lichSuThe: Record<string, number>;
  nuocCuoi: { tu: number; den: number; an: number[] } | null;
  ketThuc: KetThuc | null; // null = đang chơi
  logs: string[];
}

/** Chạm số nước này thì hoà. Đếm cả hai bên, nên mỗi bên 100 nước. */
export const TRAN_SO_NUOC = 200;

/** Đồng hồ mỗi nước đi. Hết giờ thì THUA. */
export const GIAY_MOI_NUOC = 60;
