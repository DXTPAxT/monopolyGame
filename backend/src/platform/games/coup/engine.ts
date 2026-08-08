// ============================================================
// Máy trạng thái Coup. Mọi hàm MUTATE state tại chỗ (quy ước platform).
// Phần A: chọn hành động + cửa sổ thách / chặn / thách-chặn.
// Spec: docs/superpowers/specs/2026-08-08-game-coup-design.md §5
// ============================================================

import { ActionResult } from '../../types';
import { CoupActionKind, CoupPlayer, CoupRole, CoupState, PendingAction } from './types';
import {
  moCuaSo, ghiNhanChoQua, daDayDu, duocPhanUng,
} from './reactions';
import {
  TEN_VAI, TEN_HANH_DONG, xaoBai, laUp, coVai, alivePlayers, nextAliveIndex,
  vaiTuyenBo, vaiChanDuoc, nguoiDuocChan, giaHanhDong, checkGameOver,
} from './rules';

const LOI_KHONG_PHAI_LUOT = 'Không phải lượt của bạn!';

export function timNguoi(state: CoupState, id: string | null): CoupPlayer | undefined {
  if (!id) return undefined;
  return state.players.find((p) => p.id === id);
}

function tenNguoi(state: CoupState, id: string | null): string {
  return timNguoi(state, id)?.name ?? '?';
}

// ------------------------------------------------------------
// Kết thúc ván / chuyển lượt
// ------------------------------------------------------------

export function ketThucVan(state: CoupState, winnerIds: string[]): void {
  state.finished = true;
  state.phase = 'finished';
  state.winnerIds = winnerIds;
  state.pending = null;
  state.reaction = null;
  state.pendingLoss = [];
  state.choMoCuaSoChan = false;
  const ten = state.players.filter((p) => winnerIds.includes(p.id)).map((p) => p.name).join(', ');
  state.logs.push(`🏆 ${ten} thắng chung cuộc!`);
}

export function sangLuotKe(state: CoupState): void {
  state.pending = null;
  state.reaction = null;
  state.choMoCuaSoChan = false;
  state.exchangeDraw = [];
  state.exchangePlayerId = null;
  state.activePlayerIndex = nextAliveIndex(state, state.activePlayerIndex);
  state.phase = 'awaiting_action';
  state.logs.push(`— Tới lượt ${state.players[state.activePlayerIndex]?.name ?? '?'}.`);
}

// ------------------------------------------------------------
// Mất ảnh hưởng
// ------------------------------------------------------------

/** Lật một lá úp cụ thể. Loại người chơi nếu hết lá úp. */
export function latLa(state: CoupState, p: CoupPlayer, vai: CoupRole): boolean {
  const la = p.influences.find((i) => !i.revealed && i.role === vai);
  if (!la) return false;
  la.revealed = true;
  state.logs.push(`🃏 ${p.name} lật ${TEN_VAI[vai]} — mất 1 ảnh hưởng.`);
  if (laUp(p).length === 0) {
    p.eliminated = true;
    state.logs.push(`☠️ ${p.name} đã bị loại khỏi ván.`);
  }
  return true;
}

/** Lật ngẫu nhiên một lá úp (dùng khi hết giờ hoặc người chơi rời phòng). */
export function latLaNgauNhien(
  state: CoupState, p: CoupPlayer, rng: () => number = Math.random,
): CoupRole | null {
  const up = laUp(p);
  if (up.length === 0) return null;
  const vai = up[Math.floor(rng() * up.length)].role;
  latLa(state, p, vai);
  return vai;
}

/**
 * Bắt một người mất 1 ảnh hưởng.
 * Còn đúng 1 lá úp thì LẬT LUÔN — không có gì để chọn, và bỏ được một đường treo.
 */
export function batMatLa(state: CoupState, playerId: string): void {
  const p = timNguoi(state, playerId);
  if (!p || p.eliminated) return;
  const up = laUp(p);
  if (up.length === 0) return;
  if (up.length === 1) { latLa(state, p, up[0].role); return; }
  state.pendingLoss.push(playerId);
}

// ------------------------------------------------------------
// Điều phối pha — TRÁI TIM CỦA CẢ ENGINE
// ------------------------------------------------------------

/**
 * Quyết định đi đâu tiếp sau mỗi lần giải quyết. Thứ tự ưu tiên là CỐ ĐỊNH:
 *   1. Còn ai phải chọn lá  → awaiting_lose_influence
 *   2. Còn nợ cửa sổ chặn   → mở cửa sổ chặn
 *   3. Còn ai phải đổi bài  → awaiting_exchange
 *   4. Còn 1 người sống     → kết thúc ván
 *   5. Ngược lại            → sang lượt kế
 *
 * BƯỚC 1 PHẢI ĐỨNG TRƯỚC BƯỚC 2: lá bị lật quyết định người đó có THẬT SỰ giữ vai
 * định chặn hay không. Đảo thứ tự là tạo ra lỗi luật rất khó thấy.
 */
export function tienToiPhaTiepTheo(state: CoupState): void {
  if (state.finished) return;

  // 1. Hàng đợi mất ảnh hưởng.
  while (state.pendingLoss.length > 0) {
    const p = timNguoi(state, state.pendingLoss[0]);
    if (!p || p.eliminated || laUp(p).length === 0) { state.pendingLoss.shift(); continue; }
    state.phase = 'awaiting_lose_influence';
    return;
  }

  // 2. Cửa sổ chặn còn nợ lại từ bước giải quyết thách.
  if (state.choMoCuaSoChan && state.pending) {
    state.choMoCuaSoChan = false;
    moCuaSoChan(state);
    return;
  }
  state.choMoCuaSoChan = false;

  // 3. Đổi bài.
  if (state.exchangePlayerId) { state.phase = 'awaiting_exchange'; return; }

  // 4. Hết ván?
  const ketQua = checkGameOver(state);
  if (ketQua) { ketThucVan(state, ketQua); return; }

  // 5. Lượt kế.
  sangLuotKe(state);
}

// ------------------------------------------------------------
// Áp dụng hiệu ứng
// ------------------------------------------------------------

export function apDungHieuUng(state: CoupState, p: PendingAction): void {
  const actor = timNguoi(state, p.actorId);
  if (!actor || actor.eliminated) return;   // người ra tay đã biến mất giữa chừng
  const target = timNguoi(state, p.targetId);

  switch (p.kind) {
    case 'income':
      actor.coins += 1;
      state.logs.push(`💰 ${actor.name} nhận 1 xu.`);
      break;

    case 'foreign_aid':
      actor.coins += 2;
      state.logs.push(`💰 ${actor.name} nhận 2 xu viện trợ.`);
      break;

    case 'tax':
      actor.coins += 3;
      state.logs.push(`💰 ${actor.name} thu 3 xu thuế.`);
      break;

    case 'coup':
    case 'assassinate':
      if (target && !target.eliminated) {
        state.logs.push(
          `🗡️ ${target.name} trúng ${TEN_HANH_DONG[p.kind]} — phải mất 1 ảnh hưởng.`,
        );
        batMatLa(state, target.id);
      }
      break;

    case 'steal': {
      if (!target || target.eliminated) break;
      const lay = Math.min(2, target.coins);
      target.coins -= lay;
      actor.coins += lay;
      state.logs.push(`💰 ${actor.name} cướp ${lay} xu của ${target.name}.`);
      break;
    }

    case 'exchange': {
      const rut: CoupRole[] = [];
      for (let i = 0; i < 2; i++) {
        const la = state.deck.pop();
        if (la) rut.push(la);
      }
      state.exchangeDraw = rut;
      state.exchangePlayerId = actor.id;
      state.logs.push(`🔄 ${actor.name} rút ${rut.length} lá để đổi bài.`);
      break;
    }
  }
}

// ------------------------------------------------------------
// Mở các cửa sổ phản ứng
// ------------------------------------------------------------

function moCuaSoThach(state: CoupState): void {
  const p = state.pending!;
  const eligible = alivePlayers(state).filter((x) => x.id !== p.actorId).map((x) => x.id);
  state.phase = 'awaiting_challenge';
  state.reaction = moCuaSo('challenge', eligible);
  state.logs.push(
    `❓ Ai muốn thách "${TEN_VAI[p.claimedRole!]}" của ${tenNguoi(state, p.actorId)}?`,
  );
  // Không còn ai đủ tư cách → đóng luôn, không treo.
  if (daDayDu(state.reaction)) dongCuaSoKhongPhanUng(state);
}

export function moCuaSoChan(state: CoupState): void {
  const p = state.pending!;
  const eligible = nguoiDuocChan(state, p.kind, p.actorId, p.targetId);
  if (eligible.length === 0) {
    // Không ai chặn được (mục tiêu đã bị loại chẳng hạn) → áp dụng luôn.
    apDungHieuUng(state, p);
    state.pending = null;
    tienToiPhaTiepTheo(state);
    return;
  }
  state.phase = 'awaiting_block';
  state.reaction = moCuaSo('block', eligible);
  state.logs.push(`❓ Ai muốn chặn ${TEN_HANH_DONG[p.kind]} của ${tenNguoi(state, p.actorId)}?`);
}

function moCuaSoThachChan(state: CoupState): void {
  const p = state.pending!;
  const eligible = alivePlayers(state).filter((x) => x.id !== p.blockerId).map((x) => x.id);
  state.phase = 'awaiting_block_challenge';
  state.reaction = moCuaSo('block_challenge', eligible);
  state.logs.push(
    `❓ Ai muốn thách "${TEN_VAI[p.blockRole!]}" của ${tenNguoi(state, p.blockerId)}?`,
  );
  if (daDayDu(state.reaction)) dongCuaSoKhongPhanUng(state);
}

/**
 * Đóng cửa sổ khi KHÔNG AI phản ứng (cả bàn cho qua, hoặc hết giờ, hoặc không còn ai).
 * Kết quả tuỳ loại cửa sổ.
 */
export function dongCuaSoKhongPhanUng(state: CoupState): void {
  const w = state.reaction;
  if (!w) return;
  state.reaction = null;

  const p = state.pending;
  if (!p) { tienToiPhaTiepTheo(state); return; }

  if (w.kind === 'challenge') {
    state.logs.push('Không ai thách.');
    // Thách xong vẫn có thể còn cửa sổ chặn (Ám sát / Cướp).
    if (vaiChanDuoc(p.kind).length > 0) { moCuaSoChan(state); return; }
    apDungHieuUng(state, p);
    state.pending = null;
    tienToiPhaTiepTheo(state);
    return;
  }

  if (w.kind === 'block') {
    state.logs.push('Không ai chặn.');
    apDungHieuUng(state, p);
    state.pending = null;
    tienToiPhaTiepTheo(state);
    return;
  }

  // block_challenge: không ai thách cú chặn → chặn thành công, hành động gốc thất bại.
  state.logs.push(`🛡️ Không ai thách — ${TEN_HANH_DONG[p.kind]} bị chặn.`);
  state.pending = null;
  tienToiPhaTiepTheo(state);
}

// ------------------------------------------------------------
// Hành động của người chơi
// ------------------------------------------------------------

export function hanhDong(
  state: CoupState, playerId: string, kind: CoupActionKind, targetId: string | null,
): ActionResult {
  if (state.finished) return { ok: false, error: 'Ván đã kết thúc.' };
  if (state.phase !== 'awaiting_action') return { ok: false, error: 'Chưa tới lúc chọn hành động.' };

  const actor = state.players[state.activePlayerIndex];
  if (!actor || actor.id !== playerId) return { ok: false, error: LOI_KHONG_PHAI_LUOT };

  // Từ 10 xu trở lên thì bắt buộc Đảo chính.
  if (actor.coins >= 10 && kind !== 'coup') {
    return { ok: false, error: 'Bạn có từ 10 xu trở lên — bắt buộc phải Đảo chính.' };
  }

  const gia = giaHanhDong(kind);
  if (actor.coins < gia) return { ok: false, error: `Không đủ xu — cần ${gia} xu.` };

  const canMucTieu = kind === 'coup' || kind === 'assassinate' || kind === 'steal';
  let target: CoupPlayer | undefined;
  if (canMucTieu) {
    if (!targetId) return { ok: false, error: 'Bạn phải chọn một người làm mục tiêu.' };
    if (targetId === playerId) return { ok: false, error: 'Không thể chọn chính mình.' };
    target = timNguoi(state, targetId);
    if (!target || target.eliminated) return { ok: false, error: 'Người này không còn trong ván.' };
    if (kind === 'steal' && target.coins === 0) {
      return { ok: false, error: 'Người này không còn xu để cướp.' };
    }
  } else if (targetId) {
    return { ok: false, error: 'Hành động này không có mục tiêu.' };
  }

  // Xu trừ NGAY khi tuyên bố và KHÔNG BAO GIỜ hoàn lại (spec §4.2).
  actor.coins -= gia;

  state.pending = {
    kind,
    actorId: playerId,
    targetId: target ? target.id : null,
    claimedRole: vaiTuyenBo(kind),
    blockerId: null,
    blockRole: null,
  };

  const moTa = target
    ? `${TEN_HANH_DONG[kind]} → ${target.name}`
    : TEN_HANH_DONG[kind];
  const event = `${actor.name}: ${moTa}.`;
  state.logs.push(event);

  if (state.pending.claimedRole) { moCuaSoThach(state); return { ok: true, event }; }
  if (vaiChanDuoc(kind).length > 0) { moCuaSoChan(state); return { ok: true, event }; }

  // Thu nhập / Đảo chính — không thách không chặn được, giải quyết ngay.
  apDungHieuUng(state, state.pending);
  state.pending = null;
  tienToiPhaTiepTheo(state);
  return { ok: true, event };
}

export function choQua(state: CoupState, playerId: string): ActionResult {
  const w = state.reaction;
  // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
  // người chơi không sai nên đừng hiện toast đỏ.
  if (!w) return { ok: false, error: '' };
  if (!w.eligibleIds.includes(playerId)) {
    // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
    // người chơi không sai nên đừng hiện toast đỏ.
    return { ok: false, error: '' };
  }
  // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
  // người chơi không sai nên đừng hiện toast đỏ.
  if (w.respondedIds.includes(playerId)) return { ok: false, error: '' };

  const dayDu = ghiNhanChoQua(w, playerId);
  const event = `${tenNguoi(state, playerId)} cho qua.`;
  state.logs.push(event);
  if (dayDu) dongCuaSoKhongPhanUng(state);
  return { ok: true, event };
}

export function chan(state: CoupState, playerId: string, vai: CoupRole): ActionResult {
  const w = state.reaction;
  // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
  // người chơi không sai nên đừng hiện toast đỏ.
  if (!w || w.kind !== 'block') return { ok: false, error: '' };
  // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
  // người chơi không sai nên đừng hiện toast đỏ.
  if (!duocPhanUng(w, playerId)) return { ok: false, error: '' };

  const p = state.pending;
  if (!p) return { ok: false, error: 'Không có hành động nào đang chờ.' };
  if (!vaiChanDuoc(p.kind).includes(vai)) {
    return { ok: false, error: `${TEN_VAI[vai]} không chặn được ${TEN_HANH_DONG[p.kind]}.` };
  }

  p.blockerId = playerId;
  p.blockRole = vai;
  state.reaction = null;

  const event = `🛡️ ${tenNguoi(state, playerId)} CHẶN bằng ${TEN_VAI[vai]}.`;
  state.logs.push(event);
  moCuaSoThachChan(state);
  return { ok: true, event };
}

export function thach(
  state: CoupState, playerId: string, rng: () => number = Math.random,
): ActionResult {
  const w = state.reaction;
  // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
  // người chơi không sai nên đừng hiện toast đỏ.
  if (!w || (w.kind !== 'challenge' && w.kind !== 'block_challenge')) {
    return { ok: false, error: '' };
  }
  // Chuỗi rỗng = từ chối im lặng: ca này xảy ra khi hai người bấm cùng lúc,
  // người chơi không sai nên đừng hiện toast đỏ.
  if (!duocPhanUng(w, playerId)) return { ok: false, error: '' };

  const p = state.pending;
  if (!p) return { ok: false, error: 'Không có hành động nào đang chờ.' };

  const laThachChan = w.kind === 'block_challenge';
  const vai = (laThachChan ? p.blockRole : p.claimedRole)!;
  const biThach = timNguoi(state, laThachChan ? p.blockerId : p.actorId);
  const nguoiThach = timNguoi(state, playerId);
  if (!biThach || !nguoiThach) return { ok: false, error: 'Không tìm thấy người chơi.' };

  state.reaction = null;
  const event = `⚔️ ${nguoiThach.name} THÁCH ${biThach.name} về ${TEN_VAI[vai]}!`;
  state.logs.push(event);

  const noiThat = coVai(biThach, vai);
  if (noiThat) {
    state.logs.push(`✅ ${biThach.name} đúng là có ${TEN_VAI[vai]}!`);
    doiLaSauKhiThangThach(state, biThach, vai, rng);
    batMatLa(state, nguoiThach.id);
  } else {
    state.logs.push(`❌ ${biThach.name} KHÔNG có ${TEN_VAI[vai]} — bịa đặt bị vạch trần!`);
    batMatLa(state, biThach.id);
  }

  if (laThachChan) {
    if (noiThat) {
      // Cú chặn có thật → hành động gốc thất bại.
      state.logs.push(`🛡️ ${TEN_HANH_DONG[p.kind]} bị chặn.`);
    } else {
      // Cú chặn là bịa → hành động gốc vẫn thành công.
      p.blockerId = null;
      p.blockRole = null;
      apDungHieuUng(state, p);
    }
    state.pending = null;
    tienToiPhaTiepTheo(state);
    return { ok: true, event };
  }

  if (noiThat) {
    // Tuyên bố có thật. Nhưng hành động vẫn có thể bị CHẶN (Ám sát / Cướp),
    // và cửa sổ chặn phải mở SAU khi người thua thách đã chọn lá.
    if (vaiChanDuoc(p.kind).length > 0) {
      state.choMoCuaSoChan = true;
      tienToiPhaTiepTheo(state);
      return { ok: true, event };
    }
    apDungHieuUng(state, p);
    state.pending = null;
    tienToiPhaTiepTheo(state);
    return { ok: true, event };
  }

  // Bịa → hành động thất bại. Xu đã trừ thì KHÔNG hoàn.
  state.pending = null;
  tienToiPhaTiepTheo(state);
  return { ok: true, event };
}

/** Thắng thách: lật lá thật cho cả bàn xem, trả vào bộ, xáo, rút lá mới. */
function doiLaSauKhiThangThach(
  state: CoupState, p: CoupPlayer, vai: CoupRole, rng: () => number,
): void {
  const inf = p.influences.find((i) => !i.revealed && i.role === vai);
  if (!inf) return;
  state.deck.push(vai);
  xaoBai(state.deck, rng);
  const moi = state.deck.pop();
  if (moi) inf.role = moi;
  state.logs.push(`🔁 ${p.name} trả ${TEN_VAI[vai]} vào bộ và rút lá mới.`);
}

// ------------------------------------------------------------
// Phần B: chọn lá để lật, đổi bài
// ------------------------------------------------------------

export function chonLaLat(state: CoupState, playerId: string, vai: CoupRole): ActionResult {
  if (state.phase !== 'awaiting_lose_influence') {
    return { ok: false, error: 'Chưa tới lúc chọn lá.' };
  }
  if (state.pendingLoss[0] !== playerId) {
    return { ok: false, error: 'Chưa tới lượt bạn chọn lá.' };
  }

  const p = timNguoi(state, playerId);
  if (!p) return { ok: false, error: 'Không tìm thấy người chơi.' };
  if (!laUp(p).some((i) => i.role === vai)) {
    return { ok: false, error: 'Bạn không có lá úp nào là vai này.' };
  }

  latLa(state, p, vai);            // hàm này tự đẩy log
  state.pendingLoss.shift();

  const event = `${p.name} lật ${TEN_VAI[vai]}.`;
  tienToiPhaTiepTheo(state);
  return { ok: true, event };
}

export function chonBaiDoi(
  state: CoupState, playerId: string, giuLai: CoupRole[], rng: () => number = Math.random,
): ActionResult {
  if (state.phase !== 'awaiting_exchange') return { ok: false, error: 'Chưa tới lúc đổi bài.' };
  if (state.exchangePlayerId !== playerId) {
    return { ok: false, error: 'Không phải bạn đang đổi bài.' };
  }

  const p = timNguoi(state, playerId);
  if (!p) return { ok: false, error: 'Không tìm thấy người chơi.' };

  const up = laUp(p);
  const soCanGiu = up.length;
  if (giuLai.length !== soCanGiu) {
    return { ok: false, error: `Bạn phải giữ đúng ${soCanGiu} lá.` };
  }

  // Kho được chọn = các lá còn úp + 2 lá vừa rút.
  // Dùng mảng `con` để trừ dần, nhờ vậy vai trùng nhau vẫn đếm đúng số lượng.
  const con: CoupRole[] = [...up.map((i) => i.role), ...state.exchangeDraw];
  for (const vai of giuLai) {
    const i = con.indexOf(vai);
    if (i === -1) return { ok: false, error: 'Lá bạn chọn không có trong nhóm được chọn.' };
    con.splice(i, 1);
  }

  // Gán lại các lá CÒN ÚP theo thứ tự; lá đã lật giữ nguyên.
  let k = 0;
  p.influences.forEach((inf) => { if (!inf.revealed) inf.role = giuLai[k++]; });

  // Phần không giữ trả về bộ rồi xáo.
  state.deck.push(...con);
  xaoBai(state.deck, rng);
  state.exchangeDraw = [];
  state.exchangePlayerId = null;

  const event = `🔄 ${p.name} đã đổi bài xong.`;
  state.logs.push(event);
  tienToiPhaTiepTheo(state);
  return { ok: true, event };
}

