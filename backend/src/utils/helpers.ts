export function generateRoomCode(length: number = 4): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function rollDice(): [number, number] {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  return [d1, d2];
}

const PLAYER_COLORS = [
  '#ef4444', // Đỏ (Red-500)
  '#3b82f6', // Xanh dương (Blue-500)
  '#10b981', // Xanh lá (Emerald-500)
  '#f59e0b', // Vàng cam (Amber-500)
  '#8b5cf6', // Tím (Violet-500)
  '#f97316'  // Cam (Orange-500)
];

export function getPlayerColor(index: number): string {
  return PLAYER_COLORS[index % PLAYER_COLORS.length];
}

import { LOG_CAP } from '../game/types';
import { BaseGameState } from '../platform/types';

/**
 * Đẩy một dòng log và cắt trần.
 * Dùng thay cho state.logs.push() trực tiếp để mảng không phình vô hạn.
 *
 * Đặt ở helpers.ts (không phải gameEngine.ts) để các module trong engine/
 * gọi được mà không tạo vòng lặp import — gameEngine.ts đã import chúng rồi.
 *
 * Nhận `BaseGameState` (không phải `GameState`) để mọi GameModule (Monopoly, và
 * các game sau này) đều gọi chung được — `GameState` là kiểu con của `BaseGameState`
 * nên mọi lệnh gọi cũ vẫn hợp lệ.
 */
export function pushLog(state: BaseGameState, message: string): void {
  state.logs.push(message);
  if (state.logs.length > LOG_CAP) {
    state.logs.splice(0, state.logs.length - LOG_CAP);
  }
}
