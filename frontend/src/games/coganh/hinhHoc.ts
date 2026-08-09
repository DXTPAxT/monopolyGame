// ============================================================
// Hình học bàn cờ — HÀM THUẦN, và là thứ duy nhất của frontend test tự động được.
//
// Đây là BẢN SAO hình học của backend, và điều đó chấp nhận được vì nó CHỈ dùng để VẼ.
// Mọi quyết định về luật đến từ `goiY` mà server gửi xuống. Hai bên lệch nhau thì hậu quả
// xấu nhất là một nét vẽ sai, KHÔNG BAO GIỜ là một nước đi sai.
// ============================================================

export const CANH = 5;

/** Toạ độ của một giao điểm trong hệ 0..100, dùng cho cả SVG lẫn CSS phần trăm. */
export function toaDo(i: number): { x: number; y: number } {
  return { x: (i % CANH) * 25, y: Math.floor(i / CANH) * 25 };
}

export interface Net {
  x1: number; y1: number; x2: number; y2: number;
}

/**
 * 26 nét vẽ: 5 ngang + 5 dọc + 16 chéo.
 *
 * Mỗi ô vuông nhỏ có ĐÚNG MỘT đường chéo, xen kẽ nhau — đó chính là hình sao đặc trưng
 * của bàn Cờ Gánh. Ô vuông có góc trên-trái (h,c) lấy chéo CHÍNH khi (h+c) chẵn, chéo PHỤ
 * khi lẻ. Quy tắc này suy thẳng ra từ luật "điểm (h,c) có đường chéo khi (h+c) chẵn".
 */
export function duongKe(): Net[] {
  const nets: Net[] = [];

  for (let h = 0; h < CANH; h++) nets.push({ x1: 0, y1: h * 25, x2: 100, y2: h * 25 });
  for (let c = 0; c < CANH; c++) nets.push({ x1: c * 25, y1: 0, x2: c * 25, y2: 100 });

  for (let h = 0; h < CANH - 1; h++) {
    for (let c = 0; c < CANH - 1; c++) {
      const x = c * 25;
      const y = h * 25;
      if ((h + c) % 2 === 0) nets.push({ x1: x, y1: y, x2: x + 25, y2: y + 25 });
      else nets.push({ x1: x + 25, y1: y, x2: x, y2: y + 25 });
    }
  }

  return nets;
}
