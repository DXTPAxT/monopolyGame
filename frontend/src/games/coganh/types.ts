// ============================================================
// Kiểu view Cờ Gánh — gương của backend/src/platform/games/coganh/types.ts.
// ============================================================

export type Quan = 0 | 1 | 2;
export type BenCo = 1 | 2;

export interface CoGanhPlayerView {
  id: string;
  name: string;
  color: string;
  ben: BenCo;
}

export type LyDoKetThuc =
  | 'het_quan' | 'het_gio' | 'roi_phong' | 'het_nuoc_di' | 'lap_the' | 'qua_dai';

export type KetThuc =
  | { loai: 'thang'; winnerId: string; lyDo: LyDoKetThuc }
  | { loai: 'hoa'; lyDo: LyDoKetThuc };

export interface GoiYNuoc {
  den: number;
  an: number[];
}

export interface CoGanhViewState {
  roomCode: string;
  players: CoGanhPlayerView[];
  ban: Quan[];
  luot: BenCo;
  soNuoc: number;
  nuocCuoi: { tu: number; den: number; an: number[] } | null;
  ketThuc: KetThuc | null;
  /** Nước đi được, CHỈ có với người đang tới lượt. Người chờ nhận {}. */
  goiY: Record<number, GoiYNuoc[]>;
  logs: string[];
  /**
   * CHỈ hướng dẫn chơi dùng — server KHÔNG BAO GIỜ gửi trường này.
   * "Ô đang được chọn" là state cục bộ trong BanCo, không nằm trong view, nên nếu thiếu
   * trường này thì kịch bản hướng dẫn không có đường nào bảo bàn cờ hiện sẵn chấm đích.
   * PHẢI dùng làm giá trị DỰ PHÒNG, không phải giá trị khởi tạo useState — xem BanCo.tsx.
   */
  moPhongChon?: number;
}

/** Dịch mã lý do sang câu tiếng Việt. Giao diện KHÔNG được so khớp chuỗi hiển thị. */
export const MO_TA_KET_THUC: Record<LyDoKetThuc, string> = {
  het_quan: 'ăn sạch quân đối phương',
  het_gio: 'đối phương hết giờ',
  roi_phong: 'đối phương rời phòng',
  het_nuoc_di: 'đối phương hết nước đi',
  lap_the: 'thế cờ lặp lại 3 lần',
  qua_dai: 'ván chạm 200 nước',
};

export const GIAY_MOI_NUOC = 60;
export const TEN_BEN: Record<BenCo, string> = { 1: 'Đen', 2: 'Trắng' };
