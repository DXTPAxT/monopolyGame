// ============================================================
// Hợp đồng chung cho mọi game chạy trên nền tảng này.
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §A1
// ============================================================

import { RoomSettings, Player } from '../game/types';

export type GameId = 'monopoly' | 'nothanks' | 'skull' | 'coup' | 'coganh' | 'hanabi';

/** Hành động client gửi lên. `type` bắt buộc, phần còn lại tuỳ game. */
export interface GameAction {
  type: string;
  [key: string]: unknown;
}

/** Kết quả xử lý một hành động. State được sửa TẠI CHỖ (mutate). */
export type ActionResult =
  | { ok: true; event: string }
  | { ok: false; error: string };

/** Mọi state game phải có mảng log — platform dùng nó để gửi log tăng dần. */
export interface BaseGameState {
  logs: string[];
}

export interface GameModule<S extends BaseGameState = BaseGameState> {
  id: GameId;
  displayName: string;
  /** Một dòng mô tả hiện ở sảnh. */
  description: string;
  minPlayers: number;
  maxPlayers: number;

  /**
   * Tạo state mới.
   * `players` là danh sách thành viên phòng (kiểu `Player` sẵn có). Kiểu này có vài trường
   * mang hơi hướng Cờ Tỷ Phú (money/position/inJail…) nhưng nó chính là "thành viên phòng"
   * dùng ở sảnh, nên giữ nguyên để khỏi sửa dây chuyền.
   * Game mới CHỈ đọc `id`, `name`, `color` — bỏ qua phần còn lại.
   */
  init(roomCode: string, players: Player[], settings: RoomSettings): S;

  /** Xử lý 1 hành động. Được phép mutate `state`. */
  handleAction(state: S, playerId: string, action: GameAction): ActionResult;

  /** Lọc state theo người xem. Game công khai thì trả nguyên `state`. */
  viewFor(state: S, playerId: string): BaseGameState & Record<string, unknown>;

  isFinished(state: S): boolean;

  /** Người chơi rời phòng giữa ván (mutate state). Trả mô tả, hoặc null nếu không cần log. */
  onPlayerLeave(state: S, playerId: string): string | null;

  /** true = ván không thể tiếp tục, phòng phải quay về sảnh. */
  shouldAbort(state: S): boolean;

  /** Đổi id cũ → id mới bên trong state khi người chơi reconnect. */
  relinkPlayer(state: S, oldId: string, newId: string): void;

  /**
   * Người này rớt mạng thì có đáng chờ để vào lại không?
   * Trả TÊN HIỂN THỊ nếu có (platform dùng để ghi log), hoặc null nếu không đáng chờ
   * (đã phá sản / bị loại / không còn trong ván).
   *
   * Có hook này thì `index.ts` mới không phải ép kiểu về `GameState` để đọc
   * `winnerId`/`isBankrupt` — hai trường chỉ Cờ Tỷ Phú mới có.
   */
  rejoinableName(state: S, playerId: string): string | null;

  /** Số giây đồng hồ lượt, hoặc null nếu game không dùng đồng hồ. */
  timerSeconds(state: S): number | null;

  /** Được gọi khi đồng hồ lượt hết giờ. Trả mô tả sự kiện, hoặc null nếu bỏ qua. */
  onTimeout(state: S): string | null;
}
