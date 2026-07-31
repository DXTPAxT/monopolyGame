import { describe, it, expect } from 'vitest';
import { initializeGame } from '../src/game/gameEngine';
import { rollForTurnOrder, removeFromTurnOrder } from '../src/game/engine/turnOrder';
import { DEFAULT_ROOM_SETTINGS, Player } from '../src/game/types';

function mk(id: string, name: string): Player {
  return { id, name, money: 2000, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}

describe('pha xếp lượt — luồng đầy đủ', () => {
  it('chưa tung xong thì vẫn ở pha turn_order', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    expect(state.phase).toBe('turn_order');
    rollForTurnOrder(state, 'a');
    expect(state.phase).toBe('turn_order');
  });

  it('tung đủ thì chuyển sang playing và activePlayerIndex = 0', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    rollForTurnOrder(state, 'a');
    rollForTurnOrder(state, 'b');
    // Có thể hoà → tung lại tới khi chốt
    while (state.phase === 'turn_order') {
      for (const id of [...state.turnOrder!.pending]) rollForTurnOrder(state, id);
    }
    expect(state.phase).toBe('playing');
    expect(state.activePlayerIndex).toBe(0);
    expect(state.turnOrder!.finalOrder).toHaveLength(2);
    expect(state.players[0].id).toBe(state.turnOrder!.finalOrder![0]);
  });

  it('người chưa tung mà thoát thì KHÔNG treo pha xếp lượt', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    rollForTurnOrder(state, 'a');
    expect(state.turnOrder!.pending).toEqual(['b']);

    removeFromTurnOrder(state, 'b');

    expect(state.turnOrder!.pending).toEqual([]);
    expect(state.phase).toBe('playing');
  });

  it('từ chối tung hai lần trong cùng một vòng', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    rollForTurnOrder(state, 'a');
    const again = rollForTurnOrder(state, 'a');
    expect(again.ok).toBe(false);
  });
});
