import { useEffect, useRef } from 'react';
import { useRoom } from './useRoom';
import type { GameState } from '../types/game';
import {
  playDiceSound, playCoinsSound, playPaySound, playSadSound,
  playBuildHouseSound, playBuildHotelSound,
} from '../utils/sound';

/**
 * Hook dành riêng cho Cờ Tỷ Phú. Bọc useRoom và giữ nguyên API cũ để App.tsx / Board.tsx
 * không phải sửa. Mọi hành động nay đi qua sự kiện chung `game_action`.
 */
export function useSocket() {
  const room = useRoom();
  const a = room.sendAction;

  // Tiếng xu lúc vào trận. Trước refactor tiếng này nằm trong handler `game_started`
  // của useSocket; nay handler đó chuyển sang useRoom (game-agnostic) nên phải phát ở đây,
  // đúng một lần khi ván Cờ Tỷ Phú bắt đầu.
  const daKeu = useRef(false);
  useEffect(() => {
    if (room.gameId === 'monopoly' && room.gameStarted) {
      if (!daKeu.current) { daKeu.current = true; playCoinsSound(); }
    } else {
      daKeu.current = false;
    }
  }, [room.gameId, room.gameStarted]);

  // Âm thanh Cờ Tỷ Phú — phân tích dòng log cuối. Chỉ chạy khi đang chơi Cờ Tỷ Phú.
  useEffect(() => {
    if (room.gameId !== 'monopoly') return;
    const logs = room.gameView?.logs;
    if (!logs || logs.length === 0) return;
    const lastLog = logs[logs.length - 1];
    if (lastLog.includes('đã xây')) {
      if (lastLog.includes('Khách Sạn')) playBuildHotelSound(); else playBuildHouseSound();
    } else if (lastLog.includes('đổ được') || lastLog.includes('đổ xúc xắc')) {
      playDiceSound();
    } else if (lastLog.includes('đã mua') || lastLog.includes('nâng cấp') || lastLog.includes('nhận $')) {
      playCoinsSound();
    } else if (lastLog.includes('phải trả') || lastLog.includes('đã trả') || lastLog.includes('thanh toán') || lastLog.includes('nộp phạt') || lastLog.includes('đóng thuế')) {
      playPaySound();
    } else if (lastLog.includes('PHÁ SẢN')) {
      playSadSound();
    }
  }, [room.gameView, room.gameId]);

  return {
    ...room,
    // Cờ Tỷ Phú dùng gameView như GameState cũ.
    gameState: room.gameId === 'monopoly' ? (room.gameView as unknown as GameState | null) : null,

    rollTurnOrder:     () => a('roll_turn_order'),
    rollDice:          () => a('roll_dice'),
    buyProperty:       () => a('buy_property'),
    buildHouse:        (tileId: number) => a('build_house', { tileId }),
    endTurn:           () => a('end_turn'),
    confirmLanding:    () => a('confirm_landing'),
    declareBankruptcy: () => { playSadSound(); a('declare_bankruptcy'); },
    upgradeHotel:      () => a('upgrade_hotel'),
    passUpgradeHotel:  () => a('pass_upgrade_hotel'),
    goChooseBonus:     (choiceType: 'money' | 'upgrade', tileId?: number) => a('go_choose_bonus', { choiceType, tileId }),
    takeFlight:        (tileId: number) => a('take_flight', { tileId }),
    skipFlight:        () => a('skip_flight'),
    sellHouse:         (tileId: number) => a('sell_house', { tileId }),
    mortgageTile:      (tileId: number) => a('mortgage_tile', { tileId }),
    unmortgageTile:    (tileId: number) => a('unmortgage_tile', { tileId }),
    sellDeed:          (tileId: number) => a('sell_deed', { tileId }),
    jailAction:        (method: 'pay' | 'use_card') => a('jail_action', { method }),
    settleFunds:       () => a('settle_funds'),
    declineBuy:        () => a('decline_buy'),
    finishBuild:       () => a('finish_build'),
  };
}
