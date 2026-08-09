// ============================================================
// Kiểu dùng chung cho hướng dẫn chơi tương tác.
// Spec: docs/superpowers/specs/2026-08-09-huong-dan-choi-design.md §4
// ============================================================

/** Hình chữ nhật của phần tử được trỏ tới, theo toạ độ khung nhìn. */
export interface HinhChuNhat {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PhiaDat = 'tren' | 'duoi' | 'trai' | 'phai';

export interface TourStep {
  /**
   * Giá trị `data-tour` của phần tử cần tô sáng. Luôn lấy từ bảng NEO của game.
   *
   * BỎ TRỐNG = bước GIỚI THIỆU: không khoét lỗ sáng, không vẽ đường chỉ, thẻ chú thích nằm
   * giữa màn hình và ván giả hiện mờ phía sau làm nền. Dùng cho bước đầu mỗi kịch bản để
   * người học nhìn được toàn cảnh trước khi bị kéo vào từng chi tiết.
   */
  anchor?: string;
  title: string;
  body: string;
  /**
   * Ván GIẢ dùng cho riêng bước này — truyền thẳng vào component game.
   * Để `unknown` chứ KHÔNG để `Record<string, unknown>`: nhờ vậy mỗi kịch bản khai báo được
   * đúng kiểu view thật của game mình (interface không gán được vào Record<string, unknown>),
   * và object literal của ván giả được TypeScript kiểm tra đầy đủ.
   */
  view: unknown;
}

export interface TourScript {
  gameId: string;
  displayName: string;
  steps: TourStep[];
}

/** Id của "người xem" trong MỌI ván giả. Kịch bản nào cũng phải dùng hằng này. */
export const TOI = 'ban';
