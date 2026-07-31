import { describe, it, expect } from 'vitest';
import { airportTargets, flyTo, AIRPORT_FEE } from '../src/game/engine/airport';
import { GameState, TileState, Player } from '../src/game/types';

function tile(id: number, ownerId: string | null = null): TileState {
  return { id, ownerId, houses: 0, hotel: false, mortgaged: false, ownerVisits: 0 };
}
function player(id: string, money: number, position = 20): Player {
  return { id, name: id, money, position, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}
function makeState(tiles: TileState[], money = 500): GameState {
  return { players: [player('p1', money)], activePlayerIndex: 0, tiles, logs: [] } as unknown as GameState;
}

describe('airportTargets — ô bay được', () => {
  it('gồm đất trống và đất của chính mình', () => {
    const state = makeState([tile(1, null), tile(3, 'p1'), tile(6, 'p2')]);
    const targets = airportTargets(state, 'p1');
    expect(targets).toContain(1);
    expect(targets).toContain(3);
    expect(targets).not.toContain(6); // đất đối thủ
  });

  it('gồm nhà ga và tiện ích', () => {
    const state = makeState([tile(5, null), tile(12, 'p1')]);
    const targets = airportTargets(state, 'p1');
    expect(targets).toContain(5);  // nhà ga
    expect(targets).toContain(12); // tiện ích
  });

  it('loại ô thuế, cơ hội, tù, GO', () => {
    const state = makeState([tile(0), tile(4), tile(7), tile(10), tile(30)]);
    expect(airportTargets(state, 'p1')).toEqual([]);
  });

  it('rỗng khi mọi đất đều của đối thủ', () => {
    const state = makeState([tile(1, 'p2'), tile(3, 'p2')]);
    expect(airportTargets(state, 'p1')).toEqual([]);
  });
});

describe('flyTo', () => {
  it('trừ đúng $100 và dịch chuyển', () => {
    const state = makeState([tile(1, null)], 500);
    const res = flyTo(state, 1);
    expect(res.ok).toBe(true);
    expect(state.players[0].position).toBe(1);
    expect(state.players[0].money).toBe(500 - AIRPORT_FEE);
  });

  it('từ chối khi không đủ tiền vé', () => {
    const state = makeState([tile(1, null)], 50);
    const res = flyTo(state, 1);
    expect(res.ok).toBe(false);
    expect(state.players[0].position).toBe(20);
  });

  it('từ chối bay vào đất đối thủ', () => {
    const state = makeState([tile(6, 'p2')], 500);
    expect(flyTo(state, 6).ok).toBe(false);
  });

  it('không cộng thưởng đi qua GO', () => {
    const state = makeState([tile(1, null)], 500);
    flyTo(state, 1);
    // bay từ ô 20 về ô 1 là "đi qua GO" nếu đi bộ, nhưng bay thì không thưởng
    expect(state.players[0].money).toBe(400);
  });
});
