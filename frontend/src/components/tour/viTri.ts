// ============================================================
// Hàm THUẦN tính chỗ đặt thẻ chú thích và toạ độ đường chỉ.
// KHÔNG đọc `window` ở đây — mọi kích thước truyền vào bằng tham số, để test được.
// ============================================================

import type { HinhChuNhat, PhiaDat } from './types';

/** Chừa mép màn hình. */
export const LE = 8;
/** Khoảng hở giữa thẻ chú thích và vùng sáng. */
export const KHOANG_CACH = 16;
/** Bề rộng thẻ chú thích (bị thu lại khi màn hẹp). */
export const RONG_THE = 320;

export interface ViTriThe {
  top: number;
  left: number;
  phia: PhiaDat;
}

export interface DoanThang {
  x1: number; y1: number; x2: number; y2: number;
}

/** Kẹp `v` vào [min, max]. Khoảng rỗng (max < min) thì trả min — tránh sinh NaN. */
export function ganTrongKhoang(v: number, min: number, max: number): number {
  if (max < min) return min;
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

/** Chọn phía còn đủ chỗ để đặt thẻ. Ưu tiên dưới → trên → phải → trái. */
export function chonPhia(
  muc: HinhChuNhat, theW: number, theH: number, manW: number, manH: number,
): PhiaDat {
  const duoi = manH - (muc.y + muc.height);
  const tren = muc.y;
  const phai = manW - (muc.x + muc.width);
  const trai = muc.x;

  const canDoc = theH + KHOANG_CACH + LE;
  const canNgang = theW + KHOANG_CACH + LE;

  if (duoi >= canDoc) return 'duoi';
  if (tren >= canDoc) return 'tren';
  if (phai >= canNgang) return 'phai';
  if (trai >= canNgang) return 'trai';

  // Không phía nào đủ chỗ (mục tiêu quá to) — chọn phía rộng hơn rồi để bước kẹp lo phần còn lại.
  return duoi >= tren ? 'duoi' : 'tren';
}

export function tinhViTriThe(
  muc: HinhChuNhat, theW: number, theH: number, manW: number, manH: number,
): ViTriThe {
  const phia = chonPhia(muc, theW, theH, manW, manH);

  let top = 0;
  let left = 0;
  if (phia === 'duoi') {
    top = muc.y + muc.height + KHOANG_CACH;
    left = muc.x + muc.width / 2 - theW / 2;
  } else if (phia === 'tren') {
    top = muc.y - KHOANG_CACH - theH;
    left = muc.x + muc.width / 2 - theW / 2;
  } else if (phia === 'phai') {
    left = muc.x + muc.width + KHOANG_CACH;
    top = muc.y + muc.height / 2 - theH / 2;
  } else {
    left = muc.x - KHOANG_CACH - theW;
    top = muc.y + muc.height / 2 - theH / 2;
  }

  return {
    phia,
    top: ganTrongKhoang(top, LE, manH - theH - LE),
    left: ganTrongKhoang(left, LE, manW - theW - LE),
  };
}

/** Đoạn thẳng nối mép thẻ chú thích tới mép gần nhất của vùng sáng. */
export function tinhDuongChi(
  muc: HinhChuNhat, the: ViTriThe, theW: number, theH: number,
): DoanThang {
  const tamMucX = muc.x + muc.width / 2;
  const tamMucY = muc.y + muc.height / 2;
  const tamTheX = the.left + theW / 2;
  const tamTheY = the.top + theH / 2;

  if (the.phia === 'duoi') {
    return { x1: tamTheX, y1: the.top, x2: tamMucX, y2: muc.y + muc.height };
  }
  if (the.phia === 'tren') {
    return { x1: tamTheX, y1: the.top + theH, x2: tamMucX, y2: muc.y };
  }
  if (the.phia === 'phai') {
    return { x1: the.left, y1: tamTheY, x2: muc.x + muc.width, y2: tamMucY };
  }
  return { x1: the.left + theW, y1: tamTheY, x2: muc.x, y2: tamMucY };
}
