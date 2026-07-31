// ============================================================
// Pha xếp thứ tự lượt — mọi người tung xúc xắc, cao nhất đi đầu.
// Hoà → chỉ nhóm hoà tung lại ở vòng sau, giữ nguyên khối thứ hạng.
// ============================================================
import { GameState, TurnOrderRoll, TurnOrderState } from '../types';
import { rollDice } from '../../utils/helpers';

export function createTurnOrder(playerIds: string[]): TurnOrderState {
  return { round: 1, pending: [...playerIds], rolls: [], finalOrder: null };
}

/**
 * Xếp `ids` thành các khối theo hạng giảm dần, dựa trên lịch sử tung từ `round`.
 * Khối 1 người = đã phân định. Khối nhiều người = còn hoà, cần tung vòng tiếp.
 */
export function rankBlock(ids: string[], round: number, rolls: TurnOrderRoll[]): string[][] {
  const totalOf = (id: string) =>
    rolls.find((r) => r.playerId === id && r.round === round)?.total;

  // Thiếu dữ liệu vòng này → chưa phân định được, giữ nguyên cả khối
  if (ids.some((id) => totalOf(id) === undefined)) return [ids];

  const byTotal = new Map<number, string[]>();
  for (const id of ids) {
    const t = totalOf(id)!;
    if (!byTotal.has(t)) byTotal.set(t, []);
    byTotal.get(t)!.push(id);
  }

  const out: string[][] = [];
  for (const t of [...byTotal.keys()].sort((a, b) => b - a)) {
    const group = byTotal.get(t)!;
    if (group.length === 1) out.push(group);
    else out.push(...rankBlock(group, round + 1, rolls));
  }
  return out;
}

/** Một người tung xúc xắc trong pha xếp lượt. */
export function rollForTurnOrder(
  state: GameState,
  playerId: string,
): { ok: boolean; error?: string; events: string[] } {
  if (state.phase !== 'turn_order' || !state.turnOrder) {
    return { ok: false, error: 'Không ở pha chọn thứ tự lượt.', events: [] };
  }
  const to = state.turnOrder;
  if (!to.pending.includes(playerId)) {
    return { ok: false, error: 'Bạn đã tung rồi hoặc không thuộc lượt tung này.', events: [] };
  }

  const player = state.players.find((p) => p.id === playerId);
  const dice = rollDice();
  const total = dice[0] + dice[1];
  to.rolls.push({ playerId, dice, total, round: to.round });
  to.pending = to.pending.filter((id) => id !== playerId);

  const events = [`${player?.name ?? playerId} tung được ${dice[0]} + ${dice[1]} = ${total}.`];

  if (to.pending.length === 0) {
    events.push(...resolveTurnOrder(state));
  }
  return { ok: true, events };
}

/**
 * Cả vòng đã tung xong → thử chốt thứ tự.
 * Còn khối hoà → mở vòng mới cho đúng những người đó.
 */
function resolveTurnOrder(state: GameState): string[] {
  const to = state.turnOrder!;
  const ids = state.players.filter((p) => !p.isBankrupt).map((p) => p.id);
  const blocks = rankBlock(ids, 1, to.rolls);
  const unresolved = blocks.filter((b) => b.length > 1);

  if (unresolved.length > 0) {
    to.round += 1;
    to.pending = unresolved.flat();
    const names = to.pending
      .map((id) => state.players.find((p) => p.id === id)?.name ?? id)
      .join(', ');
    return [`Hoà điểm! ${names} tung lại để phân định.`];
  }

  const order = blocks.flat();
  to.finalOrder = order;

  // Sắp lại mảng players theo đúng thứ tự vừa chốt.
  // An toàn: mọi tham chiếu khác đều theo playerId, không theo index.
  state.players.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  state.activePlayerIndex = 0;
  state.phase = 'playing';

  const names = order
    .map((id, i) => `${i + 1}. ${state.players.find((p) => p.id === id)?.name ?? id}`)
    .join(' · ');
  return [`Đã chốt thứ tự lượt: ${names}`, `${state.players[0].name} đi trước!`];
}

/**
 * Người chơi rời phòng giữa pha xếp lượt: loại khỏi pending và rolls,
 * rồi thử chốt lại. Nếu không làm, pending không bao giờ rỗng → treo game.
 */
export function removeFromTurnOrder(state: GameState, playerId: string): void {
  if (state.phase !== 'turn_order' || !state.turnOrder) return;
  const to = state.turnOrder;
  to.pending = to.pending.filter((id) => id !== playerId);
  to.rolls = to.rolls.filter((r) => r.playerId !== playerId);
  // Người đã rời phòng không còn tham gia xếp hạng
  state.players = state.players.filter((p) => p.id !== playerId);
  if (to.pending.length === 0 && state.players.length > 0) resolveTurnOrder(state);
}
