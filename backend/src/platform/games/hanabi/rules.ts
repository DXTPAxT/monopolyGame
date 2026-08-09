// ============================================================
// Hàm thuần của Hanabi. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp,
// và KHÔNG hàm nào được sửa tham số đầu vào.
// Spec: docs/superpowers/specs/2026-08-09-game-hanabi-design.md §2.3
// ============================================================

import {
  GhiChu, HanabiState, La, MauLa, MOI_MAU, PHAN_BO_SO, TEN_MAU, XU_TOI_DA,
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

/**
 * Áp một manh mối lên tay MỘT người. Trả mảng ghi chú MỚI kèm danh sách vị trí khớp.
 *
 * HÀM THUẦN: không sửa `ghiChu` truyền vào, và không dùng chung mảng con với nó.
 *
 * Đây là chỗ hiện thực hoá quyết định "ghi cả manh mối phủ định" (spec §2.3):
 *  - lá KHỚP  → ghi khẳng định (`mauDung` / `soDung`)
 *  - lá KHÔNG khớp → ghi phủ định (`mauLoai` / `soLoai`)
 *
 * Manh mối màu chỉ đụng tới màu; manh mối số chỉ đụng tới số.
 */
export function apDungManhMoi(
  tay: readonly La[],
  ghiChu: readonly GhiChu[],
  kieu: 'mau' | 'so',
  giaTri: MauLa | number,
): { ghiChu: GhiChu[]; viTriKhop: number[] } {
  const viTriKhop: number[] = [];

  const moi = tay.map((la, i) => {
    const cu = ghiChu[i];
    // Sao chép sâu một tầng — mảng con phải là mảng MỚI, nếu không hai state dùng chung.
    const g: GhiChu = {
      mauDung: cu.mauDung,
      soDung: cu.soDung,
      mauLoai: [...cu.mauLoai],
      soLoai: [...cu.soLoai],
    };

    const khop = kieu === 'mau' ? la.mau === giaTri : la.so === giaTri;
    if (khop) viTriKhop.push(i);

    if (kieu === 'mau') {
      const m = giaTri as MauLa;
      if (khop) g.mauDung = m;
      else if (!g.mauLoai.includes(m)) g.mauLoai.push(m);
    } else {
      const n = giaTri as number;
      if (khop) g.soDung = n;
      else if (!g.soLoai.includes(n)) g.soLoai.push(n);
    }

    return g;
  });

  return { ghiChu: moi, viTriKhop };
}

/** Một hành động hợp lệ, dạng dữ liệu thuần. */
export interface HanhDong {
  type: 'danh' | 'bo' | 'manhMoi';
  viTri?: number;
  toiId?: string;
  kieu?: 'mau' | 'so';
  giaTri?: MauLa | number;
}

/**
 * MỌI hành động hợp lệ của người đang tới lượt.
 *
 * Phục vụ hai việc: lái ván ngẫu nhiên trong `hanabi.batBien.test.ts`, và khẳng định bất biến
 * chống treo ván ở spec §1.5b — danh sách này KHÔNG BAO GIỜ rỗng khi ván chưa kết thúc.
 *
 * Chứng minh (spec §1.5b): tay bài không bao giờ rỗng · `bo` khả dụng khi xu < 8 ·
 * `manhMoi` khả dụng khi xu ≥ 1 · `danh` luôn khả dụng. Ba điều đó phủ kín mọi mức xu.
 */
export function hanhDongKhaDung(state: HanabiState): HanhDong[] {
  if (state.ketQua) return [];
  const p = state.players[state.luot];
  if (!p) return [];

  const ds: HanhDong[] = [];

  p.tay.forEach((_, i) => ds.push({ type: 'danh', viTri: i }));

  if (state.xuManhMoi < XU_TOI_DA) {
    p.tay.forEach((_, i) => ds.push({ type: 'bo', viTri: i }));
  }

  if (state.xuManhMoi >= 1) {
    for (const toi of state.players) {
      if (toi.id === p.id) continue;
      // Chỉ liệt kê màu/số THẬT SỰ có trong tay họ — manh mối trỏ vào 0 lá là không hợp lệ.
      const mau = new Set<MauLa>(toi.tay.map((l) => l.mau));
      const so = new Set<number>(toi.tay.map((l) => l.so));
      mau.forEach((m) => ds.push({ type: 'manhMoi', toiId: toi.id, kieu: 'mau', giaTri: m }));
      so.forEach((n) => ds.push({ type: 'manhMoi', toiId: toi.id, kieu: 'so', giaTri: n }));
    }
  }

  return ds;
}
