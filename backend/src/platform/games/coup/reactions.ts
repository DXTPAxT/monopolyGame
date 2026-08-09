// ============================================================
// Cửa sổ phản ứng — cơ chế chờ NHIỀU người quyết định có can thiệp hay không.
// Spec: docs/superpowers/specs/2026-08-08-game-coup-design.md §6
//
// KHÔNG import gì từ Coup. Đây là cơ chế dùng chung; khi có game thứ hai cần,
// chuyển nguyên file này lên `backend/src/platform/` là xong.
// ============================================================

export interface ReactionWindow {
  /** Loại cửa sổ. Coup dùng: 'challenge' | 'block' | 'block_challenge'. */
  kind: string;
  /** Ai được quyền phản ứng. */
  eligibleIds: string[];
  /** Ai đã bấm "Cho qua". */
  respondedIds: string[];
}

export function moCuaSo(kind: string, eligibleIds: string[]): ReactionWindow {
  // Sao chép mảng — người gọi thường truyền vào mảng còn dùng tiếp.
  return { kind, eligibleIds: [...eligibleIds], respondedIds: [] };
}

/**
 * Đã đủ điều kiện đóng cửa sổ chưa: mọi người đủ tư cách đều đã bấm.
 * Danh sách RỖNG cũng tính là đủ — đây chính là đường thoát khi mọi người rời phòng.
 */
export function daDayDu(w: ReactionWindow): boolean {
  return w.eligibleIds.every((id) => w.respondedIds.includes(id));
}

export function duocPhanUng(w: ReactionWindow, playerId: string): boolean {
  return w.eligibleIds.includes(playerId) && !w.respondedIds.includes(playerId);
}

/** Ghi nhận một người bấm "Cho qua". Trả true nếu cửa sổ đã đủ điều kiện đóng. */
export function ghiNhanChoQua(w: ReactionWindow, playerId: string): boolean {
  if (w.eligibleIds.includes(playerId) && !w.respondedIds.includes(playerId)) {
    w.respondedIds.push(playerId);
  }
  return daDayDu(w);
}

/**
 * Xoá một người khỏi cửa sổ (rời phòng / bị loại giữa chừng).
 * Trả true nếu sau khi xoá thì cửa sổ đã đủ điều kiện đóng.
 */
export function boNguoiKhoiCuaSo(w: ReactionWindow, playerId: string): boolean {
  w.eligibleIds = w.eligibleIds.filter((id) => id !== playerId);
  w.respondedIds = w.respondedIds.filter((id) => id !== playerId);
  return daDayDu(w);
}
