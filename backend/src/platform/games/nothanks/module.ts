// ============================================================
// Adapter No Thanks! cho tầng nền tảng.
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { Player, RoomSettings } from '../../../game/types';
import { NoThanksState } from './types';
import { buildDeck, startingChips } from './rules';
import { take, pass } from './engine';

export const noThanksModule: GameModule<NoThanksState> = {
  id: 'nothanks',
  displayName: 'Không, Cảm Ơn!',
  description: 'Né lá bài điểm cao. Luật 3 dòng, nghĩ mệt hơn tưởng.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], _settings: RoomSettings): NoThanksState => {
    const deck = buildDeck(Math.random);
    const chips = startingChips(players.length);
    const state: NoThanksState = {
      roomCode,
      players: players.map((p) => ({
        id: p.id, name: p.name, color: p.color, chips, cards: [], score: 0,
      })),
      deck,
      currentCard: deck.pop() ?? null,
      chipsOnCard: 0,
      activePlayerIndex: 0,
      finished: false,
      winnerIds: [],
      logs: [`Bắt đầu ván Không, Cảm Ơn! — mỗi người ${chips} chip, 24 lá bài.`],
    };
    return state;
  },

  handleAction: (state, playerId, action: GameAction): ActionResult => {
    switch (action.type) {
      case 'take': return take(state, playerId);
      case 'pass': return pass(state, playerId);
      default:     return { ok: false, error: 'Hành động không hợp lệ.' };
    }
  },

  // Không có gì bí mật GIỮA người chơi, nhưng bộ bài chưa lật thì phải giấu.
  viewFor: (state) => {
    const { deck, ...conLai } = state;
    return { ...conLai, deckCount: deck.length };
  },

  isFinished: (state) => state.finished,

  onPlayerLeave: (state, playerId) => {
    const idx = state.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return null;
    const ten = state.players[idx].name;
    state.players.splice(idx, 1);

    // Giữ cho activePlayerIndex vẫn trỏ đúng người sau khi mảng ngắn lại.
    if (state.players.length === 0) {
      state.activePlayerIndex = 0;
    } else if (idx < state.activePlayerIndex) {
      state.activePlayerIndex -= 1;
    } else if (state.activePlayerIndex >= state.players.length) {
      state.activePlayerIndex = 0;
    }
    return `${ten} đã rời ván.`;
  },

  shouldAbort: (state) => state.players.length < 2,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    state.winnerIds = state.winnerIds.map((id) => (id === oldId ? newId : id));
  },

  rejoinableName: (state, playerId) => {
    // Ván đã xong thì không còn gì để quay lại.
    if (state.finished) return null;
    const p = state.players.find((pp) => pp.id === playerId);
    return p ? p.name : null;
  },

  // Game này không dùng đồng hồ lượt ở phiên bản đầu.
  timerSeconds: () => null,
  onTimeout: () => null,
};
