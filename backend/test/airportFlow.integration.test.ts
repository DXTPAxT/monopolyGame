import { describe, it, expect } from 'vitest';
import { initializeGame, takeFlight, skipFlight, announceTileLanding } from '../src/game/gameEngine';
import { getTile } from '../src/game/board';
import { DEFAULT_ROOM_SETTINGS, Player } from '../src/game/types';

function mk(id: string, name: string): Player {
  return { id, name, money: 2000, position: 20, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}
function setup() {
  const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
  state.phase = 'playing';
  state.players[0].position = 20;
  return state;
}

describe('ô máy bay — luồng đầy đủ', () => {
  it('đáp ô 20 mở modal sân bay kèm danh sách ô bay được', () => {
    const state = setup();
    announceTileLanding(state, state.players[0], getTile(20));
    expect(state.activeModal).toBe('airport');
    expect(state.currentActionRequired).toBe('airport_choice');
    expect(state.modalPayload?.validTargets?.length).toBeGreaterThan(0);
    expect(state.modalPayload?.airportFee).toBe(100);
  });

  it('bay tới đất trống thì mở modal mua', () => {
    const state = setup();
    announceTileLanding(state, state.players[0], getTile(20));

    const res = takeFlight(state, 1);

    expect(res.ok).toBe(true);
    expect(state.players[0].position).toBe(1);
    expect(state.players[0].money).toBe(1900);
    expect(state.activeModal).toBe('buy_property');
  });

  it('bay về đất của mình thì mở modal xây và tăng ownerVisits', () => {
    const state = setup();
    const ts = state.tiles.find((t) => t.id === 1)!;
    ts.ownerId = 'a';
    ts.ownerVisits = 1;
    announceTileLanding(state, state.players[0], getTile(20));

    takeFlight(state, 1);

    expect(state.tiles.find((t) => t.id === 1)!.ownerVisits).toBe(2);
    expect(state.activeModal).toBe('build_houses');
  });

  it('không bay thì đóng modal, không mất tiền', () => {
    const state = setup();
    announceTileLanding(state, state.players[0], getTile(20));

    const res = skipFlight(state);

    expect(res.ok).toBe(true);
    expect(state.players[0].money).toBe(2000);
    expect(state.players[0].position).toBe(20);
    expect(state.currentActionRequired).toBe('none');
  });
});
