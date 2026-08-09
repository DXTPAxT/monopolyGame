import { describe, it, expect } from 'vitest';
import { createRoom, joinRoom, startGame, getRoom, leaveRoom } from '../src/game/gameManager';

describe('gameManager đi qua registry', () => {
  it('startGame khởi tạo state bằng module của gameId trong settings', () => {
    const { room } = createRoom('Host', 'sock_host');
    joinRoom(room.roomCode, 'Khach', 'sock_khach');
    const res = startGame(room.roomCode, 'sock_host');
    expect('gameState' in res).toBe(true);
    if ('gameState' in res) {
      // Monopoly là mặc định → state phải có mảng tiles của bàn cờ.
      expect((res.gameState as { tiles: unknown[] }).tiles.length).toBe(40);
      expect(res.gameState.logs.length).toBeGreaterThan(0);
    }
    leaveRoom('sock_host'); leaveRoom('sock_khach');
  });

  it('startGame từ chối khi chưa đủ minPlayers của module', () => {
    const { room } = createRoom('Host2', 'sock_h2');
    const res = startGame(room.roomCode, 'sock_h2');
    expect('error' in res).toBe(true);
    if ('error' in res) expect(res.error).toContain('Cần ít nhất 2 người chơi');
    leaveRoom('sock_h2');
  });

  it('joinRoom chặn theo maxPlayers của module', () => {
    const { room } = createRoom('H', 's0');
    for (let i = 1; i <= 5; i++) joinRoom(room.roomCode, `P${i}`, `s${i}`);
    const res = joinRoom(room.roomCode, 'ThuaNguoi', 's6');
    expect('error' in res).toBe(true);
    for (let i = 0; i <= 5; i++) leaveRoom(`s${i}`);
  });

  it('leaveRoom giữa ván không làm sập server', () => {
    const { room } = createRoom('A', 'sa');
    joinRoom(room.roomCode, 'B', 'sb');
    startGame(room.roomCode, 'sa');
    const r = getRoom(room.roomCode)!;
    r.gameState!.logs.length; // chạm vào state để chắc chắn nó tồn tại
    expect(() => leaveRoom('sb')).not.toThrow();
    leaveRoom('sa');
  });
});
