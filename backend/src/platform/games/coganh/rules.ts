// ============================================================
// Hàm thuần của Cờ Gánh. KHÔNG hàm nào ở đây được gọi Math.random() trực tiếp.
// Spec: docs/superpowers/specs/2026-08-09-game-coganh-design.md §2, §4
// ============================================================

import { BenCo, CoGanhState, GoiYNuoc, Quan } from './types';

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

/**
 * Bốn TRỤC đường kẻ, mỗi trục là một cặp hướng đối xứng.
 * Khác `HUONG_THANG`/`HUONG_CHEO` ở trên: ở đây ta cần cặp đối nhau để tìm thế kẹp.
 */
const TRUC_THANG: [number, number][] = [[0, 1], [1, 0]];
const TRUC_CHEO: [number, number][] = [[1, 1], [1, -1]];
const TRUC_ALL: [number, number][] = [...TRUC_THANG, ...TRUC_CHEO];

/**
 * GÁNH — các ô địch bị kẹp hai đầu khi quân `ben` vừa tới `den`.
 * Tính đồng thời từ một ảnh chụp bàn; KHÔNG dây chuyền.
 */
export function timGanh(ban: Quan[], den: number, ben: BenCo): number[] {
  const h = Math.floor(den / CANH);
  const c = den % CANH;
  const doi = doiBen(ben);
  const truc = coDuongCheo(h, c) ? TRUC_ALL : TRUC_THANG;

  const an: number[] = [];
  for (const [dh, dc] of truc) {
    const h1 = h - dh, c1 = c - dc;
    const h2 = h + dh, c2 = c + dc;
    if (!trongBan(h1, c1) || !trongBan(h2, c2)) continue;
    const a = h1 * CANH + c1;
    const b = h2 * CANH + c2;
    if (ban[a] === doi && ban[b] === doi) an.push(a, b);
  }
  return an;
}

/**
 * VÂY — các ô thuộc nhóm quân màu `mau` không còn điểm trống nào liền kề.
 * Nhóm cỡ 1 chính là "chẹt", không phải luật riêng.
 *
 * Các nhóm độc lập với nhau nên không cần lặp tới khi ổn định: đổi màu một nhóm chỉ biến
 * quân địch thành quân ta, KHÔNG sinh ra điểm trống mới, mà khí đếm theo điểm trống.
 */
const DA_XET_BUF = new Uint8Array(SO_DIEM);

export function timNhomBiVay(ban: Quan[], mau: BenCo): number[] {
  DA_XET_BUF.fill(0);
  const daXet = DA_XET_BUF;
  const ketQua: number[] = [];

  for (let i = 0; i < SO_DIEM; i++) {
    if (ban[i] !== mau || daXet[i] === 1) continue;

    const nhom: number[] = [];
    const hangDoi: number[] = [i];
    daXet[i] = 1;
    let coKhi = false;

    while (hangDoi.length > 0) {
      const u = hangDoi.pop() as number;
      nhom.push(u);
      for (const v of KE[u]) {
        if (ban[v] === 0) coKhi = true;
        else if (ban[v] === mau && daXet[v] === 0) {
          daXet[v] = 1;
          hangDoi.push(v);
        }
      }
    }

    if (!coKhi) ketQua.push(...nhom);
  }
  return ketQua;
}

/**
 * Áp bước 1–3 của spec §2.6 lên `ban` (MUTATE tại chỗ). Trả danh sách ô vừa đổi màu.
 *
 * Đây là cài đặt DUY NHẤT của luật ăn quân. Nước đi thật và `tinhGoiY` đều gọi hàm này,
 * nên không thể có hai bản luật lệch nhau.
 */
export function apDungNuoc(ban: Quan[], tu: number, den: number, ben: BenCo): number[] {
  // 1 — di chuyển
  ban[den] = ben;
  ban[tu] = 0;

  // 2 — gánh (đồng thời, từ ảnh chụp sau bước 1)
  const anGanh = timGanh(ban, den, ben);
  for (let i = 0; i < anGanh.length; i++) ban[anGanh[i]] = ben;

  // 3 — vây, CHỈ xét nhóm của đối phương (xem spec §2.8)
  const anVay = timNhomBiVay(ban, doiBen(ben));
  for (let i = 0; i < anVay.length; i++) ban[anVay[i]] = ben;

  return [...anGanh, ...anVay];
}

/**
 * Mọi nước đi hợp lệ của bên đang tới lượt, kèm các ô sẽ đổi màu.
 *
 * Hàm này phục vụ BA việc: gợi ý nước đi cho giao diện, xem trước quân bị ăn, và trả lời
 * "còn nước đi không" (`Object.keys(...).length === 0`).
 */
export function tinhGoiY(state: CoGanhState): Record<number, GoiYNuoc[]> {
  const kq: Record<number, GoiYNuoc[]> = {};
  for (let tu = 0; tu < SO_DIEM; tu++) {
    if (state.ban[tu] !== state.luot) continue;
    for (const den of KE[tu]) {
      if (state.ban[den] !== 0) continue;
      const thu = state.ban.slice();
      const an = apDungNuoc(thu, tu, den, state.luot);
      if (!kq[tu]) kq[tu] = [];
      kq[tu].push({ den, an });
    }
  }
  return kq;
}
