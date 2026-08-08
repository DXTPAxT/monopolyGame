// ============================================================
// Hàm thuần của Coup.
// KHÔNG gọi Math.random() trong thân hàm — chỉ được dùng làm giá trị mặc định của tham số.
// ============================================================

import { CoupActionKind, CoupPlayer, CoupRole, CoupState } from './types';

export const CAC_VAI: CoupRole[] = ['duke', 'assassin', 'ambassador', 'captain', 'contessa'];

export const TEN_VAI: Record<CoupRole, string> = {
  duke: 'Công Tước',
  assassin: 'Sát Thủ',
  ambassador: 'Đại Sứ',
  captain: 'Đội Trưởng',
  contessa: 'Nữ Bá Tước',
};

export const TEN_HANH_DONG: Record<CoupActionKind, string> = {
  income: 'Thu nhập',
  foreign_aid: 'Viện trợ',
  coup: 'Đảo chính',
  tax: 'Thuế',
  assassinate: 'Ám sát',
  steal: 'Cướp',
  exchange: 'Đổi bài',
};

/** Xáo mảng TẠI CHỖ bằng Fisher-Yates. */
export function xaoBai(deck: CoupRole[], rng: () => number): void {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tam = deck[i];
    deck[i] = deck[j];
    deck[j] = tam;
  }
}

/** Bộ 15 lá: 3 lá mỗi vai, đã xáo. */
export function buildDeck(rng: () => number): CoupRole[] {
  const deck: CoupRole[] = [];
  for (const vai of CAC_VAI) deck.push(vai, vai, vai);
  xaoBai(deck, rng);
  return deck;
}

/** Các lá còn úp (chưa lật) của một người. */
export function laUp(p: CoupPlayer) {
  return p.influences.filter((i) => !i.revealed);
}

/** Người này có ĐANG GIỮ (còn úp) vai đó không. Lá đã lật KHÔNG tính. */
export function coVai(p: CoupPlayer, vai: CoupRole): boolean {
  return laUp(p).some((i) => i.role === vai);
}

export function alivePlayers(state: CoupState): CoupPlayer[] {
  return state.players.filter((p) => !p.eliminated);
}

/** Chỉ số người còn sống kế tiếp sau `from` (quay vòng). */
export function nextAliveIndex(state: CoupState, from: number): number {
  const n = state.players.length;
  for (let b = 1; b <= n; b++) {
    const i = (from + b) % n;
    if (!state.players[i].eliminated) return i;
  }
  return from;
}

/** Vai mà hành động này tuyên bố. null = không tuyên bố vai nào (không thách được). */
export function vaiTuyenBo(kind: CoupActionKind): CoupRole | null {
  switch (kind) {
    case 'tax': return 'duke';
    case 'assassinate': return 'assassin';
    case 'steal': return 'captain';
    case 'exchange': return 'ambassador';
    default: return null;
  }
}

/** Các vai chặn được hành động này. Mảng rỗng = không chặn được. */
export function vaiChanDuoc(kind: CoupActionKind): CoupRole[] {
  switch (kind) {
    case 'foreign_aid': return ['duke'];
    case 'assassinate': return ['contessa'];
    case 'steal': return ['captain', 'ambassador'];
    default: return [];
  }
}

/**
 * Ai được quyền chặn hành động này.
 * Viện trợ: CẢ BÀN chặn được. Ám sát / Cướp: CHỈ mục tiêu.
 */
export function nguoiDuocChan(
  state: CoupState,
  kind: CoupActionKind,
  actorId: string,
  targetId: string | null,
): string[] {
  if (vaiChanDuoc(kind).length === 0) return [];
  if (kind === 'foreign_aid') {
    return alivePlayers(state).filter((p) => p.id !== actorId).map((p) => p.id);
  }
  if (!targetId) return [];
  const t = state.players.find((p) => p.id === targetId);
  return t && !t.eliminated ? [t.id] : [];
}

/** Số xu phải trả NGAY khi tuyên bố hành động (không bao giờ hoàn lại). */
export function giaHanhDong(kind: CoupActionKind): number {
  if (kind === 'coup') return 7;
  if (kind === 'assassinate') return 3;
  return 0;
}

/** Id người thắng ván, hoặc null nếu chưa xong. */
export function checkGameOver(state: CoupState): string[] | null {
  const song = alivePlayers(state);
  if (song.length === 1) return [song[0].id];
  return null;
}
