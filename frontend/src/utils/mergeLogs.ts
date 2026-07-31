/**
 * Nối phần log mới từ server vào mảng log đang có ở client.
 *
 * Server chỉ gửi phần MỚI kể từ chỉ số `logsFrom` (chỉ số TUYỆT ĐỐI trong
 * mảng log đầy đủ của server). Nhờ vậy client tự khớp lại được kể cả khi
 * đang thừa/thiếu — không cần server biết từng client đang ở đâu.
 */
export function mergeLogs(
  prevLogs: string[],
  incoming: string[],
  logsFrom?: number,
): string[] {
  // Không có chỉ số → server gửi bản đầy đủ, thay thẳng.
  if (logsFrom === undefined || logsFrom === 0) return incoming;

  // Chỉ số nằm trong tầm → cắt tới đó rồi nối, tự sửa được phần thừa.
  if (logsFrom <= prevLogs.length) {
    return [...prevLogs.slice(0, logsFrom), ...incoming];
  }

  // Chỉ số vượt quá (rớt gói / vào giữa chừng) → nối vào đuôi.
  // Chấp nhận thiếu đoạn giữa, nhưng KHÔNG được để lỗ hổng undefined.
  return [...prevLogs, ...incoming];
}
