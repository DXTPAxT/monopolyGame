// ============================================================
// Kiểu view Hanabi — GƯƠNG của backend module.viewFor.
// ============================================================

export type MauLa = 'do' | 'vang' | 'xanhLa' | 'xanhDuong' | 'trang';

export const MOI_MAU: readonly MauLa[] = ['do', 'vang', 'xanhLa', 'xanhDuong', 'trang'];

export const TEN_MAU: Record<MauLa, string> = {
  do: 'Đỏ', vang: 'Vàng', xanhLa: 'Xanh lá', xanhDuong: 'Xanh dương', trang: 'Trắng',
};

/** Lớp Tailwind cho nền lá theo màu. */
export const LOP_MAU: Record<MauLa, string> = {
  do: 'bg-red-600 border-red-400',
  vang: 'bg-amber-500 border-amber-300',
  xanhLa: 'bg-emerald-600 border-emerald-400',
  xanhDuong: 'bg-sky-600 border-sky-400',
  trang: 'bg-slate-200 border-slate-400 text-slate-900',
};

export const SO_TRONG_BO: readonly number[] = [1, 2, 3, 4, 5];

/** Số xu manh mối tối đa — GƯƠNG của hằng `XU_TOI_DA` bên backend. */
export const XU_TOI_DA = 8;

export interface La {
  id: number;
  mau: MauLa;
  so: number;
}

export interface GhiChu {
  mauDung: MauLa | null;
  soDung: number | null;
  mauLoai: MauLa[];
  soLoai: number[];
}

export interface NguoiChoiView {
  id: string;
  name: string;
  color: string;
  /** `null` = đây là CHÍNH NGƯỜI ĐANG XEM. Backend cố ý giấu. */
  tay: La[] | null;
  soLaTrenTay: number;
  ghiChu: GhiChu[];
}

export interface KetQua {
  lyDo: 'hoan_hao' | 'het_bai' | 'chay_cau_chi';
  diem: number;
  danhHieu: string;
}

export interface HanabiViewState {
  roomCode: string;
  players: NguoiChoiView[];
  phaoHoa: Record<MauLa, number>;
  baiThai: La[];
  xuManhMoi: number;
  cauChiDaChay: number;
  luot: number;
  luotCuoiConLai: number | null;
  soLaConLai: number;
  ketQua: KetQua | null;
  logs: string[];
}

/**
 * Điểm neo cho hướng dẫn tương tác.
 *
 * Bảng hằng này dùng CHUNG giữa `HanabiView.tsx` và `tour.ts` — gõ sai một chữ là `tsc` đỏ.
 * Đây là cách chống gõ sai điểm neo bằng TẦNG BIÊN DỊCH thay vì bằng test, giống 4 game trước.
 */
export const NEO = {
  bangDieuKhien: 'hanabi-bang-dieu-khien',
  phaoHoa: 'hanabi-phao-hoa',
  tayDoiPhuong: 'hanabi-tay-doi-phuong',
  tayMinh: 'hanabi-tay-minh',
  boManhMoi: 'hanabi-bo-manh-moi',
  nutHanhDong: 'hanabi-nut-hanh-dong',
} as const;

/**
 * Gộp ghi chú thành thứ hiển thị được.
 *
 * ĐƯỢC PHÉP suy ra "loại trừ hết 4 màu thì là màu còn lại" — đó là CÙNG MỘT thông tin, chỉ
 * trình bày gọn hơn.
 *
 * ⚠️ TUYỆT ĐỐI KHÔNG đối chiếu với dây pháo hoa hay bãi thải để kết luận "lá này đánh được".
 * Vạch đó là ranh giới giữa "nhớ hộ" và "suy luận hộ" — xem spec §2.4. Phần đối chiếu với
 * tình hình trên bàn chính là game.
 */
export function docGhiChu(g: GhiChu): { mau: MauLa | null; so: number | null } {
  let mau = g.mauDung;
  if (!mau && g.mauLoai.length === MOI_MAU.length - 1) {
    mau = MOI_MAU.find((m) => !g.mauLoai.includes(m)) ?? null;
  }

  let so = g.soDung;
  if (!so && g.soLoai.length === SO_TRONG_BO.length - 1) {
    so = SO_TRONG_BO.find((n) => !g.soLoai.includes(n)) ?? null;
  }

  return { mau, so };
}

/**
 * Các vị trí (0-based) mà một manh mối sẽ trỏ vào.
 * Dùng để TÔ SÁNG trước khi gửi — dạy đúng luật: manh mối luôn trỏ vào TẤT CẢ lá khớp.
 */
export function viTriKhop(
  tay: La[], kieu: 'mau' | 'so', giaTri: MauLa | number,
): number[] {
  const ds: number[] = [];
  tay.forEach((la, i) => {
    if (kieu === 'mau' ? la.mau === giaTri : la.so === giaTri) ds.push(i);
  });
  return ds;
}
