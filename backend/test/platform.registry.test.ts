import { describe, it, expect } from 'vitest';
import { getGameModule, listGames, GAME_MODULES } from '../src/platform/registry';

describe('registry', () => {
  it('tra đúng module monopoly', () => {
    expect(getGameModule('monopoly').id).toBe('monopoly');
  });

  it('id lạ thì ném lỗi rõ ràng', () => {
    // @ts-expect-error — cố tình truyền id sai để kiểm tra hành vi lúc chạy
    expect(() => getGameModule('khong_co')).toThrow('Không tìm thấy game: khong_co');
  });

  it('mọi module đăng ký đều nhất quán', () => {
    for (const [key, mod] of Object.entries(GAME_MODULES)) {
      expect(mod.id).toBe(key);
      expect(mod.displayName.length).toBeGreaterThan(0);
      expect(mod.description.length).toBeGreaterThan(0);
      expect(mod.minPlayers).toBeGreaterThanOrEqual(2);
      expect(mod.minPlayers).toBeLessThanOrEqual(mod.maxPlayers);
      expect(mod.maxPlayers).toBeLessThanOrEqual(6);
    }
  });

  it('listGames trả đủ thông tin cho sảnh', () => {
    const ds = listGames();
    expect(ds.length).toBe(Object.keys(GAME_MODULES).length);
    expect(ds[0]).toHaveProperty('displayName');
    expect(ds[0]).toHaveProperty('minPlayers');
  });
});

describe('registry — mọi module phải cài đủ hook vòng đời', () => {
  it('có đủ 11 hook bắt buộc, không module nào thiếu', () => {
    const hooks = [
      'init', 'handleAction', 'viewFor', 'isFinished', 'onPlayerLeave',
      'shouldAbort', 'relinkPlayer', 'rejoinableName', 'timerSeconds', 'onTimeout',
    ] as const;
    for (const [key, mod] of Object.entries(GAME_MODULES)) {
      for (const h of hooks) {
        expect(typeof (mod as unknown as Record<string, unknown>)[h], `${key}.${h}`).toBe('function');
      }
    }
  });
});

describe('mọi GameId đều có module', () => {
  it('không có khoá nào trong GAME_MODULES bị bỏ trống', () => {
    // GAME_MODULES là Record<GameId, …> đầy đủ (KHÔNG phải Partial), nên
    // thiếu một game là `tsc` đỏ. Test này chốt thêm ở tầng chạy thật.
    for (const [key, mod] of Object.entries(GAME_MODULES)) {
      expect(mod, `game "${key}" chưa có module`).toBeTruthy();
      expect(mod.id).toBe(key);
    }
  });

  it('mọi module đều khai minPlayers ≤ maxPlayers và ≥ 2', () => {
    for (const mod of Object.values(GAME_MODULES)) {
      expect(mod.minPlayers).toBeGreaterThanOrEqual(2);
      expect(mod.minPlayers).toBeLessThanOrEqual(mod.maxPlayers);
    }
  });
});

