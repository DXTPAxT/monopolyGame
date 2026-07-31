import { describe, it, expect } from 'vitest';
import { initializeGame, buildHouse } from '../src/game/gameEngine';
import { DEFAULT_ROOM_SETTINGS, Player } from '../src/game/types';

function makePlayers(): Player[] {
  return [
    { id: 'p1', name: 'A', money: 2000, position: 0, isBankrupt: false, inJail: false,
      jailTurns: 0, color: '#f00', getOutOfJailCards: 0, tokenSkin: 'default' },
    { id: 'p2', name: 'B', money: 2000, position: 0, isBankrupt: false, inJail: false,
      jailTurns: 0, color: '#00f', getOutOfJailCards: 0, tokenSkin: 'default' },
  ];
}

describe('buildHouse — báo lỗi thay vì thất bại âm thầm', () => {
  it('trả ok=false khi không đứng trên ô', () => {
    const state = initializeGame('TEST', makePlayers(), DEFAULT_ROOM_SETTINGS);
    state.tiles.find((t) => t.id === 16)!.ownerId = 'p1';
    state.players[0].position = 0; // đứng ở GO, không phải ô 16

    const res = buildHouse(state, 16);

    expect(res.ok).toBe(false);
    expect(res.event).toContain('Chỉ được xây khi đang đứng trên ô của bạn');
  });

  it('trả ok=true khi xây hợp lệ', () => {
    const state = initializeGame('TEST', makePlayers(), DEFAULT_ROOM_SETTINGS);
    const ts = state.tiles.find((t) => t.id === 16)!;
    ts.ownerId = 'p1';
    ts.ownerVisits = 1;
    state.players[0].position = 16;

    const res = buildHouse(state, 16);

    expect(res.ok).toBe(true);
    expect(state.tiles.find((t) => t.id === 16)!.houses).toBe(1);
  });
});
