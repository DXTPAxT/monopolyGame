import { describe, it, expect } from 'vitest';
import { DEFAULT_ROOM_SETTINGS } from '../src/game/types';

describe('RoomSettings.gameId', () => {
  it('mặc định là monopoly', () => {
    expect(DEFAULT_ROOM_SETTINGS.gameId).toBe('monopoly');
  });

  it('không làm mất trường cũ nào', () => {
    expect(DEFAULT_ROOM_SETTINGS.startingMoney).toBe(2000);
    expect(DEFAULT_ROOM_SETTINGS.gameMode).toBe('classic');
    expect(DEFAULT_ROOM_SETTINGS.boardSkin).toBe('neon');
    expect(DEFAULT_ROOM_SETTINGS.diceSkin).toBe('neon');
    expect(DEFAULT_ROOM_SETTINGS.houseRules.airportMode).toBe(true);
  });
});
