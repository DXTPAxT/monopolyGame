import { describe, it, expect } from 'vitest';
import { initializeGame } from '../src/game/gameEngine';
import { pushLog } from '../src/utils/helpers';
import { DEFAULT_ROOM_SETTINGS, LOG_CAP, Player } from '../src/game/types';

function mk(id: string): Player {
  return { id, name: id, money: 2000, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}

describe('pushLog — cắt trần chống rò bộ nhớ', () => {
  it('giữ nguyên khi chưa chạm trần', () => {
    const state = initializeGame('T', [mk('a'), mk('b')], DEFAULT_ROOM_SETTINGS);
    const before = state.logs.length;
    pushLog(state, 'xin chào');
    expect(state.logs.length).toBe(before + 1);
    expect(state.logs[state.logs.length - 1]).toBe('xin chào');
  });

  it('cắt bớt đầu mảng khi vượt trần', () => {
    const state = initializeGame('T', [mk('a'), mk('b')], DEFAULT_ROOM_SETTINGS);
    for (let i = 0; i < LOG_CAP + 50; i++) pushLog(state, 'dòng ' + i);

    expect(state.logs.length).toBe(LOG_CAP);
    // dòng cuối cùng phải là dòng mới nhất
    expect(state.logs[state.logs.length - 1]).toBe('dòng ' + (LOG_CAP + 49));
  });
});
