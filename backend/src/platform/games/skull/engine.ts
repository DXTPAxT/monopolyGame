// ============================================================
// Máy trạng thái Skull. Mọi hàm MUTATE state tại chỗ (quy ước platform).
// ============================================================

import { ActionResult } from '../../types';
import { SkullCard, SkullState } from './types';
import { totalOnTable, alivePlayers, nextAliveIndex, nextBidderIndex, loseRandomCard, checkGameOver } from './rules';

const LOI_KHONG_PHAI_LUOT = 'Không phải lượt của bạn!';

function timNguoi(state: SkullState, playerId: string) {
  return state.players.find((p) => p.id === playerId);
}

function laNguoiDangLuot(state: SkullState, playerId: string): boolean {
  const p = state.players[state.activePlayerIndex];
  return !!p && p.id === playerId;
}

/**
 * Kiểm tra xem mọi người còn sống đã đặt xong thẻ đầu tiên chưa; nếu rồi thì
 * chuyển sang pha `placing` và đặt lượt về người mở vòng (nhảy sang người sống
 * kế tiếp nếu người mở vòng đã bị loại). Dùng chung cho cả placeFirst() và
 * onPlayerLeave() — tách ra để không chép lại logic.
 */
export function kiemTraXongDatTheDau(state: SkullState): void {
  if (state.phase !== 'placing_first') return;
  if (!alivePlayers(state).every((x) => x.placedFirst)) return;

  state.phase = 'placing';
  state.activePlayerIndex = state.players[state.roundStarterIndex]?.eliminated
    ? nextAliveIndex(state, state.roundStarterIndex)
    : state.roundStarterIndex;
  state.logs.push('Tất cả đã đặt thẻ — bắt đầu lượt đặt thêm / đấu giá.');
}

/** Chuyển vào pha lật thẻ cho người thắng thầu. */
export function vaoPhaLat(state: SkullState): void {
  state.phase = 'revealing';
  state.revealCount = 0;
  const winner = state.players.find((p) => p.id === state.highestBidderId);
  // Bắt buộc lật hết chồng của chính mình trước — chỉ áp dụng khi chồng đó còn thẻ.
  state.mustRevealOwnStack = !!winner && winner.stack.length > 0;
  state.logs.push(`${winner?.name ?? '?'} thắng thầu với ${state.currentBid} thẻ — bắt đầu lật!`);
}

/**
 * Dọn bàn và mở một vòng mới.
 * `batDauTuIndex` = chỉ số người mở vòng (nếu người đó đã bị loại thì tự nhảy sang người kế).
 */
export function khoiTaoVong(state: SkullState, batDauTuIndex: number): void {
  state.players.forEach((p) => {
    // Thẻ trên bàn và thẻ đã lật trở về tay chủ.
    p.hand = [...p.hand, ...p.stack, ...p.revealed];
    p.stack = [];
    p.revealed = [];
    p.hasPassed = false;
    p.placedFirst = false;
    if (p.hand.length === 0) p.eliminated = true;
  });

  const start = state.players[batDauTuIndex]?.eliminated
    ? nextAliveIndex(state, batDauTuIndex)
    : batDauTuIndex;

  state.roundStarterIndex = start;
  state.activePlayerIndex = start;
  state.phase = 'placing_first';
  state.currentBid = 0;
  state.highestBidderId = null;
  state.revealCount = 0;
  state.mustRevealOwnStack = false;
}

export function placeFirst(state: SkullState, playerId: string, card: SkullCard): ActionResult {
  if (state.phase !== 'placing_first') return { ok: false, error: 'Chưa tới lúc đặt thẻ đầu.' };
  const p = timNguoi(state, playerId);
  if (!p || p.eliminated) return { ok: false, error: 'Bạn không còn trong ván.' };
  if (p.placedFirst) return { ok: false, error: 'Bạn đã đặt thẻ đầu tiên rồi.' };

  const i = p.hand.indexOf(card);
  if (i === -1) return { ok: false, error: 'Bạn không còn thẻ loại này trên tay.' };

  p.hand.splice(i, 1);
  p.stack.push(card);
  p.placedFirst = true;

  const event = `${p.name} đã đặt thẻ đầu tiên.`;
  state.logs.push(event);

  // Mọi người còn sống đã đặt xong → sang pha theo lượt.
  kiemTraXongDatTheDau(state);
  return { ok: true, event };
}

export function place(state: SkullState, playerId: string, card: SkullCard): ActionResult {
  if (state.phase !== 'placing') return { ok: false, error: 'Không thể đặt thẻ lúc này.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const p = state.players[state.activePlayerIndex];
  if (p.hand.length === 0) return { ok: false, error: 'Bạn hết thẻ trên tay — phải mở đấu giá.' };

  const i = p.hand.indexOf(card);
  if (i === -1) return { ok: false, error: 'Bạn không còn thẻ loại này trên tay.' };

  p.hand.splice(i, 1);
  p.stack.push(card);
  state.activePlayerIndex = nextAliveIndex(state, state.activePlayerIndex);

  const event = `${p.name} đặt thêm một thẻ.`;
  state.logs.push(event);
  return { ok: true, event };
}

export function bid(state: SkullState, playerId: string, n: number): ActionResult {
  if (state.phase !== 'placing') return { ok: false, error: 'Không thể mở đấu giá lúc này.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const tran = totalOnTable(state);
  if (n < 1) return { ok: false, error: 'Giá phải từ 1 trở lên.' };
  if (n > tran) return { ok: false, error: `Giá tối đa là ${tran}.` };

  const p = state.players[state.activePlayerIndex];
  state.currentBid = n;
  state.highestBidderId = playerId;
  state.phase = 'bidding';
  state.players.forEach((x) => { x.hasPassed = false; });

  const event = `${p.name} khai lật ${n} thẻ.`;
  state.logs.push(event);

  if (n === tran) { vaoPhaLat(state); return { ok: true, event }; }

  state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
  return { ok: true, event };
}

export function raise(state: SkullState, playerId: string, n: number): ActionResult {
  if (state.phase !== 'bidding') return { ok: false, error: 'Không trong pha đấu giá.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const p = state.players[state.activePlayerIndex];
  if (p.hasPassed) return { ok: false, error: 'Bạn đã bỏ qua rồi.' };

  const tran = totalOnTable(state);
  if (n <= state.currentBid) return { ok: false, error: `Phải khai cao hơn ${state.currentBid}.` };
  if (n > tran) return { ok: false, error: `Giá tối đa là ${tran}.` };

  state.currentBid = n;
  state.highestBidderId = playerId;

  const event = `${p.name} nâng lên ${n} thẻ.`;
  state.logs.push(event);

  if (n === tran) { vaoPhaLat(state); return { ok: true, event }; }

  state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
  return { ok: true, event };
}

export function pass(state: SkullState, playerId: string): ActionResult {
  if (state.phase !== 'bidding') return { ok: false, error: 'Không trong pha đấu giá.' };
  if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  const p = state.players[state.activePlayerIndex];
  if (p.hasPassed) return { ok: false, error: 'Bạn đã bỏ qua rồi.' };
  if (playerId === state.highestBidderId) {
    return { ok: false, error: 'Bạn đang giữ giá cao nhất, không thể bỏ qua.' };
  }

  p.hasPassed = true;
  const event = `${p.name} bỏ qua.`;
  state.logs.push(event);

  // Chỉ còn đúng 1 người chưa bỏ qua → người đó thắng thầu.
  const conLai = alivePlayers(state).filter((x) => !x.hasPassed);
  if (conLai.length <= 1) {
    if (conLai.length === 1) state.highestBidderId = conLai[0].id;
    vaoPhaLat(state);
    return { ok: true, event };
  }

  state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
  return { ok: true, event };
}

/** Chốt ván: đặt cờ finished + winnerIds + log. */
function ketThucVan(state: SkullState, winnerIds: string[]): void {
  state.finished = true;
  state.phase = 'finished';
  state.winnerIds = winnerIds;
  const ten = state.players.filter((p) => winnerIds.includes(p.id)).map((p) => p.name).join(', ');
  state.logs.push(`🏆 ${ten} thắng chung cuộc!`);
}

export function reveal(state: SkullState, playerId: string, targetPlayerId: string): ActionResult {
  if (state.phase !== 'revealing') return { ok: false, error: 'Không trong pha lật thẻ.' };
  if (playerId !== state.highestBidderId) {
    return { ok: false, error: 'Chỉ người thắng thầu mới được lật thẻ.' };
  }
  if (state.mustRevealOwnStack && targetPlayerId !== playerId) {
    return { ok: false, error: 'Bạn phải lật hết chồng của mình trước!' };
  }

  const target = timNguoi(state, targetPlayerId);
  if (!target) return { ok: false, error: 'Không tìm thấy người chơi này.' };
  if (target.stack.length === 0) return { ok: false, error: 'Chồng này không còn thẻ.' };

  const winner = timNguoi(state, playerId)!;
  const card = target.stack.pop() as SkullCard;
  target.revealed.push(card);
  state.revealCount += 1;

  // Lật hết chồng của chính mình → được phép chọn chồng người khác.
  if (targetPlayerId === playerId && winner.stack.length === 0) {
    state.mustRevealOwnStack = false;
  }

  if (card === 'skull') {
    const mat = loseRandomCard(winner, Math.random);
    const event = `💀 ${winner.name} lật trúng Sọ của ${target.name} và mất 1 thẻ${mat ? ` (${mat === 'skull' ? 'Sọ' : 'Hoa'})` : ''}!`;
    state.logs.push(event);
    state.phase = 'round_end';

    const ketQua = checkGameOver(state);
    if (ketQua) ketThucVan(state, ketQua);
    return { ok: true, event };
  }

  // Hoa hồng.
  if (state.revealCount >= state.currentBid) {
    winner.wins += 1;
    const event = `🌹 ${winner.name} lật đủ ${state.currentBid} thẻ Hoa — thắng vòng này! (${winner.wins}/2)`;
    state.logs.push(event);
    state.phase = 'round_end';

    const ketQua = checkGameOver(state);
    if (ketQua) ketThucVan(state, ketQua);
    return { ok: true, event };
  }

  const event = `🌹 ${winner.name} lật được Hoa (${state.revealCount}/${state.currentBid}).`;
  state.logs.push(event);
  return { ok: true, event };
}

export function nextRound(state: SkullState): ActionResult {
  if (state.phase !== 'round_end') return { ok: false, error: 'Vòng chưa kết thúc.' };

  // Vòng mới bắt đầu từ người thắng thầu vòng vừa rồi.
  const idxThangThau = state.players.findIndex((p) => p.id === state.highestBidderId);
  khoiTaoVong(state, idxThangThau === -1 ? state.roundStarterIndex : idxThangThau);

  const ketQua = checkGameOver(state);
  if (ketQua) { ketThucVan(state, ketQua); return { ok: true, event: 'Ván kết thúc.' }; }

  const event = 'Vòng mới bắt đầu — mọi người đặt thẻ đầu tiên.';
  state.logs.push(event);
  return { ok: true, event };
}
