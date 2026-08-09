// ============================================================
// Ghi nhớ "đã xem hướng dẫn game này chưa" — CHỈ để ẩn chấm báo ở sảnh.
// Tuyệt đối KHÔNG dùng để tự động mở tour.
// ============================================================

function khoa(gameId: string): string {
  return `huongdan-daxem-${gameId}`;
}

export function daXemTour(gameId: string): boolean {
  try {
    return localStorage.getItem(khoa(gameId)) === '1';
  } catch {
    return false;   // trình duyệt chặn localStorage thì coi như chưa xem
  }
}

export function danhDauDaXem(gameId: string): void {
  try {
    localStorage.setItem(khoa(gameId), '1');
  } catch {
    /* chặn thì thôi, không phải lỗi đáng báo */
  }
}
