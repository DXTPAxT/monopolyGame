// ============================================================
// Adapter Coup cho tầng nền tảng.
// ĐIỂM QUAN TRỌNG NHẤT: viewFor() phải giấu ĐỦ BỐN nguồn —
//   1) deck  2) lá còn úp của người khác  3) exchangeDraw  4) lá mới rút sau khi thắng thách.
// Spec: docs/superpowers/specs/2026-08-08-game-coup-design.md §9
// ============================================================

import { GameModule, GameAction, ActionResult, BaseGameState } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { CoupActionKind, CoupRole, CoupState } from './types';
import { buildDeck, alivePlayers, checkGameOver, laUp, TEN_VAI } from './rules';
import {
  hanhDong, thach, chan, choQua, chonLaLat, chonBaiDoi,
  dongCuaSoKhongPhanUng, tienToiPhaTiepTheo, latLaNgauNhien,
  sangLuotKe, ketThucVan, timNguoi,
} from './engine';
import { boNguoiKhoiCuaSo } from './reactions';

/** Số giây cho MỌI pha chờ. Ngữ nghĩa là "20 giây không hoạt động" (xem spec §6.1). */
const GIAY_CHO = 20;

const CAC_KIND: CoupActionKind[] = [
  'income', 'foreign_aid', 'coup', 'tax', 'assassinate', 'steal', 'exchange',
];

export const coupModule: GameModule<CoupState> = {
  id: 'coup',
  displayName: 'Đảo Chính',
  description: 'Bịa vai, thách nhau, hạ bệ đối thủ. Nói dối bị bắt là mất bài.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): CoupState => {
    const deck = buildDeck(Math.random);
    return {
      roomCode,
      players: players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        coins: 2,
        influences: [
          { role: deck.pop() as CoupRole, revealed: false },
          { role: deck.pop() as CoupRole, revealed: false },
        ],
        eliminated: false,
      })),
      deck,
      activePlayerIndex: 0,
      phase: 'awaiting_action',
      pending: null,
      reaction: null,
      pendingLoss: [],
      choMoCuaSoChan: false,
      exchangeDraw: [],
      exchangePlayerId: null,
      winnerIds: [],
      finished: false,
      logs: [
        'Bắt đầu ván Đảo Chính — mỗi người 2 lá úp và 2 xu.',
        'Ai cũng được tuyên bố mình có vai bất kỳ. Nói dối bị bắt thì mất 1 lá!',
      ],
    };
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'act': {
        const kind = action.kind as CoupActionKind | undefined;
        if (!kind || !CAC_KIND.includes(kind)) {
          return { ok: false, error: 'Thiếu hoặc sai loại hành động.' };
        }
        const targetId = typeof action.targetId === 'string' ? action.targetId : null;
        return hanhDong(state, playerId, kind, targetId);
      }
      case 'challenge':
        return thach(state, playerId);
      case 'block': {
        const role = action.role as CoupRole | undefined;
        if (!role || !(role in TEN_VAI)) return { ok: false, error: 'Thiếu vai để chặn.' };
        return chan(state, playerId, role);
      }
      case 'allow':
        return choQua(state, playerId);
      case 'lose_influence': {
        const role = action.role as CoupRole | undefined;
        if (!role || !(role in TEN_VAI)) return { ok: false, error: 'Thiếu lá để lật.' };
        return chonLaLat(state, playerId, role);
      }
      case 'exchange_keep': {
        const keep = action.keep as CoupRole[] | undefined;
        if (!Array.isArray(keep)) return { ok: false, error: 'Thiếu danh sách lá giữ lại.' };
        return chonBaiDoi(state, playerId, keep);
      }
      default:
        return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  viewFor: (state, viewerId) => {
    // Bỏ hẳn deck và exchangeDraw khỏi object gốc rồi mới dựng lại có kiểm soát.
    const { deck, exchangeDraw, players, ...conLai } = state;
    return {
      ...conLai,
      deckCount: deck.length,
      // Nguồn rò rỉ #3 — hai lá Đại Sứ vừa rút. Không nằm trong `players` nên rất dễ quên.
      exchangeDraw: state.exchangePlayerId === viewerId ? [...exchangeDraw] : [],
      exchangeDrawCount: exchangeDraw.length,
      players: players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        coins: p.coins,
        eliminated: p.eliminated,
        // Lá ĐÃ LẬT thì ai cũng thấy. Lá còn úp chỉ chủ nhân thấy.
        influences: p.influences.map((inf) =>
          inf.revealed || p.id === viewerId
            ? { role: inf.role, revealed: inf.revealed }
            : { role: null, revealed: false },
        ),
        hiddenCount: laUp(p).length,
      })),
    } as unknown as BaseGameState & Record<string, unknown>;
  },

  isFinished: (state) => state.finished,

  onPlayerLeave: (state, playerId) => {
    const p = timNguoi(state, playerId);
    if (!p || p.eliminated || state.finished) return null;
    const ten = p.name;

    // 1. Loại họ khỏi ván, lật hết lá úp cho minh bạch.
    p.influences.forEach((i) => { i.revealed = true; });
    p.eliminated = true;
    state.logs.push(`🚪 ${ten} rời phòng — bị loại khỏi ván.`);

    // 2. Xoá khỏi hàng đợi mất ảnh hưởng.
    state.pendingLoss = state.pendingLoss.filter((id) => id !== playerId);

    // 3. Đang giữ pha đổi bài → trả 2 lá về bộ, huỷ pha.
    if (state.exchangePlayerId === playerId) {
      state.deck.push(...state.exchangeDraw);
      state.exchangeDraw = [];
      state.exchangePlayerId = null;
    }

    const dangCho = state.pending;
    const laChuHanhDong = !!dangCho
      && (dangCho.actorId === playerId || dangCho.blockerId === playerId);

    if (laChuHanhDong) {
      // Người tuyên bố hoặc người chặn biến mất → không còn gì để thách. Bỏ hành động.
      state.pending = null;
      state.reaction = null;
      state.choMoCuaSoChan = false;
      state.logs.push('Hành động đang dở bị huỷ.');
      const kq = checkGameOver(state);
      if (kq) { ketThucVan(state, kq); return `${ten} đã rời ván.`; }
      sangLuotKe(state);
      return `${ten} đã rời ván.`;
    }

    if (state.reaction) {
      const dayDu = boNguoiKhoiCuaSo(state.reaction, playerId);
      if (dayDu) dongCuaSoKhongPhanUng(state);
    } else if (
      state.phase === 'awaiting_lose_influence' || state.phase === 'awaiting_exchange'
    ) {
      // Người đang bị chờ có thể chính là người vừa rời — hàm này tự kiểm và đi tiếp.
      tienToiPhaTiepTheo(state);
    } else if (state.phase === 'awaiting_action') {
      const dangLuot = state.players[state.activePlayerIndex];
      if (!dangLuot || dangLuot.eliminated) sangLuotKe(state);
    }

    if (!state.finished) {
      const kq = checkGameOver(state);
      if (kq) ketThucVan(state, kq);
    }
    return `${ten} đã rời ván.`;
  },

  shouldAbort: (state) => alivePlayers(state).length < 2,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    state.pendingLoss = state.pendingLoss.map((id) => (id === oldId ? newId : id));
    state.winnerIds = state.winnerIds.map((id) => (id === oldId ? newId : id));
    if (state.exchangePlayerId === oldId) state.exchangePlayerId = newId;
    if (state.pending) {
      if (state.pending.actorId === oldId) state.pending.actorId = newId;
      if (state.pending.targetId === oldId) state.pending.targetId = newId;
      if (state.pending.blockerId === oldId) state.pending.blockerId = newId;
    }
    if (state.reaction) {
      state.reaction.eligibleIds = state.reaction.eligibleIds.map((id) => (id === oldId ? newId : id));
      state.reaction.respondedIds = state.reaction.respondedIds.map((id) => (id === oldId ? newId : id));
    }
  },

  rejoinableName: (state, playerId) => {
    if (state.finished) return null;
    const p = timNguoi(state, playerId);
    if (!p || p.eliminated) return null;
    return p.name;
  },

  timerSeconds: (state) => (state.finished ? null : GIAY_CHO),

  onTimeout: (state) => {
    if (state.finished) return null;

    switch (state.phase) {
      case 'awaiting_action': {
        const actor = state.players[state.activePlayerIndex];
        if (!actor || actor.eliminated) { sangLuotKe(state); return '⏱️ Hết giờ.'; }

        // ≥10 xu thì luật bắt buộc Đảo chính — nhắm người giàu nhất trong số còn lại.
        if (actor.coins >= 10) {
          const muc = alivePlayers(state)
            .filter((p) => p.id !== actor.id)
            .sort((a, b) => b.coins - a.coins)[0];
          if (muc) {
            hanhDong(state, actor.id, 'coup', muc.id);
            return `⏱️ Hết giờ — ${actor.name} buộc phải Đảo chính ${muc.name}.`;
          }
        }
        hanhDong(state, actor.id, 'income', null);
        return `⏱️ Hết giờ — ${actor.name} tự động Thu nhập.`;
      }

      case 'awaiting_challenge':
      case 'awaiting_block':
      case 'awaiting_block_challenge':
        dongCuaSoKhongPhanUng(state);
        return '⏱️ Hết giờ — coi như cả bàn cho qua.';

      case 'awaiting_lose_influence': {
        const id = state.pendingLoss[0];
        const p = timNguoi(state, id);
        state.pendingLoss.shift();
        if (!p) { tienToiPhaTiepTheo(state); return '⏱️ Hết giờ.'; }
        const vai = latLaNgauNhien(state, p, Math.random);
        tienToiPhaTiepTheo(state);
        return `⏱️ Hết giờ — ${p.name} bị lật ngẫu nhiên${vai ? ` ${TEN_VAI[vai]}` : ''}.`;
      }

      case 'awaiting_exchange': {
        // Giữ nguyên bài cũ, trả 2 lá rút về bộ.
        const ten = timNguoi(state, state.exchangePlayerId)?.name ?? '?';
        state.deck.push(...state.exchangeDraw);
        state.exchangeDraw = [];
        state.exchangePlayerId = null;
        tienToiPhaTiepTheo(state);
        return `⏱️ Hết giờ — ${ten} giữ nguyên bài.`;
      }

      default:
        return null;
    }
  },
};
