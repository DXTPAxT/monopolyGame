// ============================================================
// Adapter Skull cho tầng nền tảng.
// ĐIỂM QUAN TRỌNG NHẤT: viewFor() phải giấu loại thẻ của người khác.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { SkullCard, SkullState } from './types';
import { placeFirst, place, bid, raise, pass, reveal, nextRound, kiemTraXongDatTheDau, vaoPhaLat } from './engine';
import { alivePlayers, checkGameOver, nextAliveIndex, nextBidderIndex } from './rules';

export const skullModule: GameModule<SkullState> = {
  id: 'skull',
  displayName: 'Sọ & Hoa Hồng',
  description: 'Đặt thẻ úp, đấu giá, rồi lật. Trúng Sọ là mất thẻ.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): SkullState => ({
    roomCode,
    players: players.map((p) => ({
      id: p.id, name: p.name, color: p.color,
      hand: ['rose', 'rose', 'rose', 'skull'] as SkullCard[],
      stack: [], revealed: [], wins: 0,
      eliminated: false, hasPassed: false, placedFirst: false,
    })),
    phase: 'placing_first',
    activePlayerIndex: 0,
    currentBid: 0,
    highestBidderId: null,
    revealCount: 0,
    mustRevealOwnStack: false,
    roundStarterIndex: 0,
    winnerIds: [],
    finished: false,
    logs: ['Bắt đầu ván Sọ & Hoa Hồng — mỗi người 3 Hoa và 1 Sọ. Ai thắng 2 lần thầu thì thắng!'],
  }),

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'place_first': {
        const card = action.card as SkullCard | undefined;
        if (card !== 'rose' && card !== 'skull') return { ok: false, error: 'Thiếu loại thẻ.' };
        return placeFirst(state, playerId, card);
      }
      case 'place': {
        const card = action.card as SkullCard | undefined;
        if (card !== 'rose' && card !== 'skull') return { ok: false, error: 'Thiếu loại thẻ.' };
        return place(state, playerId, card);
      }
      case 'bid':
        return bid(state, playerId, Number(action.amount));
      case 'raise':
        return raise(state, playerId, Number(action.amount));
      case 'pass':
        return pass(state, playerId);
      case 'reveal':
        return reveal(state, playerId, String(action.targetPlayerId));
      case 'next_round':
        return nextRound(state);
      default:
        return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  /**
   * Lọc thông tin bí mật.
   * - `hand` / `stack`: chỉ CHỦ NHÂN thấy loại thẻ; người khác chỉ biết SỐ LƯỢNG.
   * - `revealed`: đã lật rồi nên ai cũng thấy.
   */
  viewFor: (state, viewerId) => ({
    ...state,
    players: state.players.map((p) => ({
      ...p,
      hand: p.id === viewerId ? p.hand : [],
      handCount: p.hand.length,
      stack: p.id === viewerId ? p.stack : [],
      stackCount: p.stack.length,
      revealed: p.revealed,
    })),
  }),

  isFinished: (state) => state.finished,

  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((x) => x.id === playerId);
    if (!p || p.eliminated) return null;

    // Ghi nhớ TRƯỚC khi đánh dấu loại: người rời có đang giữ lượt / đang thắng thầu không.
    const laNguoiDangLuot = state.players[state.activePlayerIndex]?.id === playerId;
    const laChuThau = state.highestBidderId === playerId;

    p.eliminated = true;
    p.hasPassed = true;

    // Người rời khiến ván kết thúc (vd chỉ còn 1 người sống) → chốt luôn, không cần lo phase.
    const ketQua = checkGameOver(state);
    if (ketQua) {
      state.finished = true;
      state.phase = 'finished';
      state.winnerIds = ketQua;
      return `${p.name} đã rời ván.`;
    }

    // Người thắng thầu rời giữa lúc đấu giá / lật thẻ → không còn ai có quyền lật nữa.
    // Huỷ vòng này (không tính thắng cho ai) để cả phòng có lối thoát qua "Vòng tiếp theo".
    if (laChuThau && (state.phase === 'bidding' || state.phase === 'revealing')) {
      state.phase = 'round_end';
      state.highestBidderId = null;
      state.mustRevealOwnStack = false;
      state.revealCount = 0;
      state.logs.push('Người thắng thầu đã rời ván — huỷ vòng này.');
      return `${p.name} đã rời ván.`;
    }

    switch (state.phase) {
      case 'placing_first':
        // Người rời có thể là người cuối cùng chưa đặt thẻ đầu — kiểm tra lại
        // xem đã đủ điều kiện sang pha `placing` chưa (dùng chung với placeFirst()).
        kiemTraXongDatTheDau(state);
        break;

      case 'placing':
        if (laNguoiDangLuot) {
          state.activePlayerIndex = nextAliveIndex(state, state.activePlayerIndex);
        }
        break;

      case 'bidding': {
        if (laNguoiDangLuot) {
          state.activePlayerIndex = nextBidderIndex(state, state.activePlayerIndex);
        }
        // Người rời không hasPassed trước đó có thể khiến chỉ còn ≤ 1 người
        // chưa bỏ qua — nếu vậy người đó thắng thầu, chuyển sang pha lật.
        const conLai = alivePlayers(state).filter((x) => !x.hasPassed);
        if (conLai.length <= 1) {
          if (conLai.length === 1) state.highestBidderId = conLai[0].id;
          vaoPhaLat(state);
        }
        break;
      }

      default:
        break;
    }

    return `${p.name} đã rời ván.`;
  },

  shouldAbort: (state) => alivePlayers(state).length < 2 && !state.finished,

  rejoinableName: (state, playerId) => {
    // Ván xong hoặc đã bị loại thì không đáng chờ 60s nữa.
    if (state.finished) return null;
    const p = state.players.find((x) => x.id === playerId);
    return p && !p.eliminated ? p.name : null;
  },

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    if (state.highestBidderId === oldId) state.highestBidderId = newId;
    state.winnerIds = state.winnerIds.map((id) => (id === oldId ? newId : id));
  },

  timerSeconds: () => null,
  onTimeout: () => null,
};
