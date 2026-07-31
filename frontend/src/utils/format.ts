export function formatMoney(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

/**
 * Nhãn tiền thuê hiện trên ô cờ.
 * Ô đất/nhà ga trả về số tiền cố định → "Thuê $250".
 * Ô tiện ích trả về bội số xúc xắc (chuỗi '4x'/'10x') → "Thuê ×4 🎲",
 * KHÔNG được ghép ký hiệu $ vào vì đó không phải số tiền.
 */
export function rentLabel(rent: number | string): string {
  if (typeof rent === 'string') return `Thuê ×${rent.replace(/x$/i, '')} 🎲`;
  return `Thuê $${rent.toLocaleString('en-US')}`;
}

// Nhãn cấp công trình theo bậc (cosmetic)
export function buildingLabel(houses: number, hotel: boolean): string {
  if (hotel) return '🏨 Khách sạn';
  const icons = ['Đất trống', '🏠 1 nhà', '🏘️ 2 nhà', '🏘️ 3 nhà', '🏢 4 nhà'];
  return icons[houses] || `${houses} nhà`;
}
