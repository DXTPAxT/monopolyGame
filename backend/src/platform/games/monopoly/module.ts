// ============================================================
// Adapter Cờ Tỷ Phú cho tầng nền tảng.
// KHÔNG chứa luật chơi — luật vẫn nằm nguyên ở game/gameEngine.ts và game/engine/*.
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §A6
// ============================================================

import { GameModule, GameAction, ActionResult, BaseGameState } from '../../types';
import { GameState, Player, RoomSettings } from '../../../game/types';
import {
  initializeGame, rollDiceAndMove, buyProperty, buildHouse, endTurn, confirmLanding,
  declareBankruptcy, upgradeHotel, handleGoBonus, sellHouse, mortgageTile, unmortgageTile,
  sellDeedTile, leaveJail, settleRaisedFunds, passBuy, finishBuild, takeFlight, skipFlight,
} from '../../../game/gameEngine';
import { rollForTurnOrder, removeFromTurnOrder } from '../../../game/engine/turnOrder';
import { pushLog } from '../../../utils/helpers';

const LOI_KHONG_PHAI_LUOT = 'Không phải lượt chơi của bạn!';

/** true nếu `playerId` đang tới lượt. */
function laNguoiDangLuot(state: GameState, playerId: string): boolean {
  const active = state.players[state.activePlayerIndex];
  return !!active && active.id === playerId;
}

function handleAction(state: GameState, playerId: string, action: GameAction): ActionResult {
  const t = action.type;

  // --- roll_turn_order: pha tiền trận, KHÔNG kiểm "đang tới lượt" ---
  if (t === 'roll_turn_order') {
    const res = rollForTurnOrder(state, playerId);
    if (!res.ok) return { ok: false, error: res.error || 'Không thể tung lúc này.' };
    res.events.forEach((e) => pushLog(state, e));
    return { ok: true, event: res.events[res.events.length - 1] ?? '' };
  }

  // --- Hai hành động từ chối IM LẶNG khi không phải lượt (giữ đúng hành vi cũ) ---
  if (t === 'skip_flight' || t === 'pass_upgrade_hotel') {
    if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: '' };
    if (t === 'skip_flight') {
      const { event } = skipFlight(state);
      return { ok: true, event };
    }
    // pass_upgrade_hotel không có hàm engine tương ứng — xử lý tại chỗ, y như index.ts cũ.
    const active = state.players[state.activePlayerIndex];
    state.currentActionRequired = 'none';
    state.activeModal = null;
    state.modalPayload = null;
    const event = `${active.name} từ chối nâng cấp lên Khách Sạn.`;
    pushLog(state, event);
    return { ok: true, event };
  }

  // --- Từ đây trở xuống đều yêu cầu đang tới lượt ---
  if (t === 'build_house') {
    if (!laNguoiDangLuot(state, playerId)) {
      return { ok: false, error: 'Chỉ người đang thực hiện lượt mới được xây nhà!' };
    }
    const { event, ok } = buildHouse(state, action.tileId as number);
    return ok ? { ok: true, event } : { ok: false, error: event };
  }

  if (!laNguoiDangLuot(state, playerId)) {
    return { ok: false, error: LOI_KHONG_PHAI_LUOT };
  }

  switch (t) {
    case 'roll_dice':
      return { ok: true, event: rollDiceAndMove(state).event };

    case 'buy_property': {
      if (state.currentActionRequired !== 'buy_or_pass') {
        return { ok: false, error: 'Bạn không thể thực hiện hành động này lúc này!' };
      }
      return { ok: true, event: buyProperty(state).event };
    }

    case 'take_flight': {
      const { event, ok } = takeFlight(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'upgrade_hotel':
      return { ok: true, event: upgradeHotel(state).event };

    case 'go_choose_bonus':
      return {
        ok: true,
        event: handleGoBonus(
          state,
          action.choiceType as 'money' | 'upgrade' | undefined,
          action.tileId as number | undefined,
        ).event,
      };

    case 'end_turn':
      return { ok: true, event: endTurn(state).event };

    case 'confirm_landing':
      return { ok: true, event: confirmLanding(state).event };

    case 'declare_bankruptcy': {
      if (state.currentActionRequired !== 'bankruptcy_decision') {
        return { ok: false, error: 'Bạn chưa rơi vào trạng thái phá sản nợ nần!' };
      }
      return { ok: true, event: declareBankruptcy(state).event };
    }

    case 'sell_house': {
      const { event, ok } = sellHouse(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'mortgage_tile': {
      const { event, ok } = mortgageTile(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'unmortgage_tile': {
      const { event, ok } = unmortgageTile(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'sell_deed': {
      const { event, ok } = sellDeedTile(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'jail_action':
      return { ok: true, event: leaveJail(state, action.method as 'pay' | 'use_card').event };

    case 'settle_funds':
      return { ok: true, event: settleRaisedFunds(state).event };

    case 'decline_buy': {
      if (state.currentActionRequired !== 'buy_or_pass') {
        return { ok: false, error: 'Không có tài sản nào để từ chối lúc này.' };
      }
      return { ok: true, event: passBuy(state).event };
    }

    case 'finish_build':
      return { ok: true, event: finishBuild(state).event };

    default:
      return { ok: false, error: 'Hành động không hợp lệ.' };
  }
}

export const monopolyModule: GameModule<GameState> = {
  id: 'monopoly',
  displayName: 'Cờ Tỷ Phú',
  description: 'Mua đất, xây nhà, làm phá sản đối thủ.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], settings: RoomSettings) =>
    initializeGame(roomCode, players, settings),

  handleAction,

  // Cờ Tỷ Phú công khai toàn bộ — không có gì phải giấu.
  // Ép kiểu qua `unknown`: GameState là interface đóng (không index signature) nên
  // TS không tự nhận nó khớp `Record<string, unknown>` dù cấu trúc thực tế thoả mãn.
  // Không đổi hành vi lúc chạy — vẫn trả về đúng object `state` truyền vào.
  viewFor: (state) => state as unknown as BaseGameState & Record<string, unknown>,

  isFinished: (state) => !!state.winnerId,

  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((pp) => pp.id === playerId);
    const ten = p ? p.name : 'Người chơi';

    // Tự đẩy log ở đây (rồi trả null) thay vì trả chuỗi cho gameManager đẩy hộ:
    // `declareBankruptcy` bên dưới cũng đẩy log của nó, nên dòng "[KẾT NỐI]" phải
    // vào TRƯỚC thì thứ tự hiển thị mới khớp hành vi trước refactor.
    if (state.phase === 'turn_order') {
      // Chưa vào trận thật — loại khỏi pha xếp lượt, KHÔNG tuyên bố phá sản.
      pushLog(state, `[KẾT NỐI] ${ten} đã thoát khi đang chọn thứ tự lượt.`);
      removeFromTurnOrder(state, playerId);
      return null;
    }

    if (p && !p.isBankrupt) {
      pushLog(state, `[KẾT NỐI] ${ten} đã thoát khỏi phòng.`);
      const idx = state.players.findIndex((pp) => pp.id === playerId);
      if (idx !== -1) {
        // Chuyển lượt tạm về người vừa thoát để thực hiện phá sản tự động.
        state.activePlayerIndex = idx;
        declareBankruptcy(state);
      }
      return null;
    }
    return null;
  },

  shouldAbort: (state) => state.phase === 'turn_order' && state.players.length < 2,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    state.tiles.forEach((t) => { if (t.ownerId === oldId) t.ownerId = newId; });
    if (state.pendingPayment) {
      if (state.pendingPayment.fromPlayerId === oldId) state.pendingPayment.fromPlayerId = newId;
      if (state.pendingPayment.toPlayerId === oldId) state.pendingPayment.toPlayerId = newId;
    }
  },

  rejoinableName: (state, playerId) => {
    const p = state.players.find((pp) => pp.id === playerId);
    // Đã phá sản thì không còn gì để quay lại.
    return p && !p.isBankrupt ? p.name : null;
  },

  timerSeconds: (state) => {
    // Pha xếp thứ tự lượt không có "lượt" để đếm giờ.
    if (state.phase !== 'playing' || state.winnerId) return null;
    const sec = state.settings.houseRules.turnTimerSec;
    // Timer tính theo "không hoạt động": mỗi lần armTurnTimer hỏi lại hàm này
    // (tức mỗi lần có broadcastState) là một lần lùi hạn giờ về hiện tại + sec.
    if (sec) state.turnDeadline = Date.now() + sec * 1000;
    return sec;
  },

  onTimeout: (state) => {
    if (state.winnerId) return null;
    let event = 'Hết giờ — tự động xử lý lượt.';
    try {
      if (!state.diceRolled && state.currentActionRequired === 'none'
          && !state.players[state.activePlayerIndex].inJail) {
        event = rollDiceAndMove(state).event;
      }
      if (state.currentActionRequired === 'none' || state.currentActionRequired === 'buy_or_pass') {
        endTurn(state);
      }
    } catch {
      // Bỏ qua — để người chơi tự xử lý các trạng thái phức tạp.
    }
    return event;
  },
};
