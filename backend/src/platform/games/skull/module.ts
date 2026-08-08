// ============================================================
// Adapter Skull cho tầng nền tảng.
// ĐIỂM QUAN TRỌNG NHẤT: viewFor() phải giấu loại thẻ của người khác.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { SkullCard, SkullState } from './types';
import { placeFirst, place, bid, raise, pass, reveal, nextRound } from './engine';
import { alivePlayers, checkGameOver } from './rules';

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
    p.eliminated = true;
    p.hasPassed = true;

    // Nếu người rời đang giữ lượt, chuyển lượt sang người còn sống kế tiếp.
    if (state.players[state.activePlayerIndex]?.id === playerId) {
      const song = alivePlayers(state);
      if (song.length > 0) {
        state.activePlayerIndex = state.players.findIndex((x) => x.id === song[0].id);
      }
    }

    const ketQua = checkGameOver(state);
    if (ketQua) {
      state.finished = true;
      state.phase = 'finished';
      state.winnerIds = ketQua;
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
