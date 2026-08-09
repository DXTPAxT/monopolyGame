# Nền tảng đa game — Plan 1/3: Refactor Platform

> **Cho agent thực thi:** SUB-SKILL BẮT BUỘC: dùng `superpowers:subagent-driven-development`
> hoặc `superpowers:executing-plans` để làm từng task một. Các bước dùng checkbox `- [ ]`.

**Goal:** Biến Cờ Tỷ Phú thành module #1 của một tầng nền tảng đa game, **không đổi một chút
hành vi nào** của game hiện tại.

**Architecture:** Thêm tầng `backend/src/platform/` định nghĩa hợp đồng `GameModule`
(init / handleAction / viewFor / isFinished / onPlayerLeave / shouldAbort / relinkPlayer).
Cờ Tỷ Phú được bọc bằng một adapter mỏng gọi thẳng `game/gameEngine.ts` sẵn có — **luật game
không di chuyển đi đâu cả**. 20 socket handler riêng của Monopoly gộp thành một sự kiện
`game_action`. `game_state_update` chuyển từ broadcast sang **gửi riêng từng socket** qua
`viewFor()`.

**Tech Stack:** Node 18+, TypeScript 5.5, Socket.IO 4.7, Vitest 4.1 (backend);
React 19, Vite 5, TailwindCSS 3, Vitest 3 (frontend).

**Spec:** `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (phần A).

---

## Global Constraints

Áp dụng cho **mọi** task, không nhắc lại ở từng task:

1. **TUYỆT ĐỐI KHÔNG SỬA** các file sau (được phép **đọc**, và được phép **thêm** trường mới
   vào `types.ts` nhưng không đổi/xoá trường cũ):
   `backend/src/game/gameEngine.ts`, `backend/src/game/engine/*`, `backend/src/game/board.ts`,
   `backend/src/game/cards/*`, `backend/src/data/board.json`.
2. **`cd backend && npm test` phải cho ≥ 191 test xanh** sau mỗi task. Nếu tụt xuống dưới 191
   → đã làm hỏng thứ gì đó, **dừng lại và sửa**, không đi tiếp.
3. Mọi thông báo lỗi gửi cho người chơi phải **giữ nguyên từng chữ tiếng Việt** như code hiện
   tại (kể cả những chỗ dùng từ không nhất quán).
4. Ngôn ngữ comment trong code: **tiếng Việt**, giống phần code sẵn có.
5. Không thêm thư viện npm mới. Không sửa `package.json`.
6. Không đổi luật chơi, không đổi giao diện Cờ Tỷ Phú.
7. Không dùng `any` trừ chỗ spec ghi rõ (`GAME_MODULES: Record<GameId, GameModule<any>>`).

**Lệnh kiểm tra chuẩn** (gọi là "CỔNG CHẤT LƯỢNG" ở các task bên dưới):

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

---

## File Structure

**Tạo mới:**

| File | Trách nhiệm |
|---|---|
| `backend/src/platform/types.ts` | Hợp đồng `GameModule`, `GameAction`, `ActionResult`, `BaseGameState`, `GameId` |
| `backend/src/platform/registry.ts` | Bảng tra `GameId → GameModule` + `listGames()` |
| `backend/src/platform/games/monopoly/module.ts` | Adapter Cờ Tỷ Phú (không chứa luật) |
| `backend/test/monopoly.module.test.ts` | Test 20 hành động của adapter |
| `backend/test/platform.registry.test.ts` | Test registry |
| `backend/test/gameManager.platform.test.ts` | Test `startGame`/`joinRoom` qua registry |
| `frontend/src/hooks/useRoom.ts` | Socket game-agnostic: phòng, chat, view, `sendAction` |
| `frontend/src/components/lobby/GamePicker.tsx` | Chủ phòng chọn game |

**Sửa:**

| File | Sửa gì |
|---|---|
| `backend/src/game/types.ts` | **Thêm** `gameId` vào `RoomSettings` + `DEFAULT_ROOM_SETTINGS`; đổi `Room.gameState` sang `BaseGameState \| null` |
| `backend/src/game/gameManager.ts` | `startGame`/`joinRoom`/`leaveRoom`/`relinkPlayer` đi qua registry |
| `backend/src/index.ts` | Xoá 20 handler, thêm `game_action`, `broadcastState` per-socket, `armTurnTimer` generic |
| `frontend/src/types/game.ts` | Thêm `gameId` vào `RoomSettings` |
| `frontend/src/hooks/useSocket.ts` | Giữ nguyên API xuất, ruột chuyển sang `sendAction` |
| `frontend/src/components/GameLobby.tsx` | Nhúng `GamePicker` |

---

### Task 0: Tạo nhánh làm việc

- [ ] **Bước 1: Kiểm tra cây làm việc sạch**

```bash
cd "c:/Users/PC ASUS/OneDrive/Máy tính/game/Cờ tỉ phú" && git status --short
```

Kỳ vọng: không in ra gì (ngoài các file `docs/superpowers/` mới).

- [ ] **Bước 2: Tạo nhánh**

```bash
git checkout -b feat/multi-game-platform
```

- [ ] **Bước 3: Chạy CỔNG CHẤT LƯỢNG để ghi mốc ban đầu**

```bash
cd backend && npm test
```

Kỳ vọng: **191 test xanh**. Ghi lại con số này — mọi task sau phải ≥ con số này.

---

### Task 1: Hợp đồng `GameModule` + `RoomSettings.gameId`

**Files:**
- Create: `backend/src/platform/types.ts`
- Modify: `backend/src/game/types.ts` (thêm `gameId`, đổi `Room.gameState`)
- Test: `backend/test/platform.types.test.ts`

**Interfaces:**
- Produces: `GameId`, `GameAction`, `ActionResult`, `BaseGameState`, `GameModule<S>` — mọi task
  sau đều import từ `../src/platform/types`.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/platform.types.test.ts`:

```ts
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
```

- [ ] **Bước 2: Chạy test cho thất bại**

```bash
cd backend && npx vitest run test/platform.types.test.ts
```

Kỳ vọng: FAIL — `expected undefined to be 'monopoly'`.

- [ ] **Bước 3: Tạo `backend/src/platform/types.ts`**

```ts
// ============================================================
// Hợp đồng chung cho mọi game chạy trên nền tảng này.
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §A1
// ============================================================

import { RoomSettings, Player } from '../game/types';

export type GameId = 'monopoly' | 'nothanks' | 'skull';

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

  /** Số giây đồng hồ lượt, hoặc null nếu game không dùng đồng hồ. */
  timerSeconds(state: S): number | null;

  /** Được gọi khi đồng hồ lượt hết giờ. Trả mô tả sự kiện, hoặc null nếu bỏ qua. */
  onTimeout(state: S): string | null;
}
```

- [ ] **Bước 4: Sửa `backend/src/game/types.ts`**

Thêm import ở đầu file (sau dòng comment header):

```ts
import type { GameId, BaseGameState } from '../platform/types';
```

Trong `interface RoomSettings`, **thêm dòng đầu tiên**:

```ts
export interface RoomSettings {
  gameId: GameId;     // MỚI — game đang chọn cho phòng
  startingMoney: number;
  // …giữ nguyên phần còn lại…
}
```

Trong `DEFAULT_ROOM_SETTINGS`, **thêm dòng đầu tiên**:

```ts
export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  gameId: 'monopoly',
  startingMoney: 2000,
  // …giữ nguyên phần còn lại…
};
```

Trong `interface Room`, đổi **đúng một dòng**:

```ts
  gameState: BaseGameState | null;   // trước là: GameState | null
```

Và cho `GameState` kế thừa `BaseGameState` (nó đã có `logs: string[]` nên không đổi gì thêm):

```ts
export interface GameState extends BaseGameState {
  roomCode: string;
  // …giữ nguyên toàn bộ phần còn lại, KỂ CẢ dòng `logs: string[];`…
}
```

> ⚠️ Import vòng: `game/types.ts` import từ `platform/types.ts`, còn `platform/types.ts` import
> từ `game/types.ts`. Vì **cả hai đều chỉ import kiểu** (`import type` một chiều, `interface`
> chiều kia), TypeScript xoá hết lúc biên dịch nên không tạo vòng lặp runtime. Nếu `tsc` vẫn
> kêu, đổi import trong `platform/types.ts` thành `import type { RoomSettings, Player } from '../game/types';`.

- [ ] **Bước 5: Chạy test cho xanh**

```bash
cd backend && npx vitest run test/platform.types.test.ts && npx tsc --noEmit
```

Kỳ vọng: 2 test PASS, `tsc` không lỗi.

> `tsc` **sẽ** báo lỗi ở `gameManager.ts` và `index.ts` vì `Room.gameState` giờ là
> `BaseGameState`. Đó là dự kiến — Task 4 và Task 5 sẽ xử lý. Nếu muốn `tsc` sạch ngay từ
> task này, tạm thời ép kiểu ở các chỗ đó bằng `as GameState`, và Task 4/5 sẽ gỡ ra.

- [ ] **Bước 6: Commit**

```bash
git add backend/src/platform/types.ts backend/src/game/types.ts backend/test/platform.types.test.ts
git commit -m "feat(platform): them hop dong GameModule va RoomSettings.gameId"
```

---

### Task 2: Adapter Monopoly

**Files:**
- Create: `backend/src/platform/games/monopoly/module.ts`
- Test: `backend/test/monopoly.module.test.ts`

**Interfaces:**
- Consumes: `GameModule`, `GameAction`, `ActionResult` từ `platform/types` (Task 1).
- Produces: `monopolyModule: GameModule<GameState>` — Task 3 (registry) import cái này.

Đây là task **quan trọng nhất về mặt đúng/sai**: nếu bảng ánh xạ sai một guard, một tính năng
Cờ Tỷ Phú sẽ hỏng âm thầm.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/monopoly.module.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { monopolyModule } from '../src/platform/games/monopoly/module';
import { GameState, Player, DEFAULT_ROOM_SETTINGS } from '../src/game/types';

function basePlayer(id: string): Player {
  return {
    id, name: id, money: 1500, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
  };
}

/** Tạo state đã ở pha 'playing', p1 đang tới lượt. */
function playingState(): GameState {
  const s = monopolyModule.init('ROOM', [basePlayer('p1'), basePlayer('p2')], DEFAULT_ROOM_SETTINGS);
  s.phase = 'playing';
  s.turnOrder = null;
  s.activePlayerIndex = 0;
  return s;
}

describe('monopolyModule — metadata', () => {
  it('khai báo đúng id và số người chơi', () => {
    expect(monopolyModule.id).toBe('monopoly');
    expect(monopolyModule.minPlayers).toBe(2);
    expect(monopolyModule.maxPlayers).toBe(6);
    expect(monopolyModule.minPlayers).toBeLessThanOrEqual(monopolyModule.maxPlayers);
  });

  it('viewFor trả nguyên state (Cờ Tỷ Phú công khai toàn bộ)', () => {
    const s = playingState();
    expect(monopolyModule.viewFor(s, 'p1')).toBe(s);
    expect(monopolyModule.viewFor(s, 'p2')).toBe(s);
  });

  it('isFinished bám theo winnerId', () => {
    const s = playingState();
    expect(monopolyModule.isFinished(s)).toBe(false);
    s.winnerId = 'p1';
    expect(monopolyModule.isFinished(s)).toBe(true);
  });
});

describe('monopolyModule — chặn người không phải tới lượt', () => {
  // p1 đang tới lượt → p2 gọi gì cũng phải bị từ chối.
  const cauLoiChuan = 'Không phải lượt chơi của bạn!';

  const bangGuard: Array<[string, string, Record<string, unknown>]> = [
    ['roll_dice',          cauLoiChuan, {}],
    ['buy_property',       cauLoiChuan, {}],
    ['build_house',        'Chỉ người đang thực hiện lượt mới được xây nhà!', { tileId: 1 }],
    ['take_flight',        cauLoiChuan, { tileId: 5 }],
    ['upgrade_hotel',      cauLoiChuan, {}],
    ['go_choose_bonus',    cauLoiChuan, { choiceType: 'money' }],
    ['end_turn',           cauLoiChuan, {}],
    ['confirm_landing',    cauLoiChuan, {}],
    ['declare_bankruptcy', cauLoiChuan, {}],
    ['sell_house',         cauLoiChuan, { tileId: 1 }],
    ['mortgage_tile',      cauLoiChuan, { tileId: 1 }],
    ['unmortgage_tile',    cauLoiChuan, { tileId: 1 }],
    ['sell_deed',          cauLoiChuan, { tileId: 1 }],
    ['jail_action',        cauLoiChuan, { method: 'pay' }],
    ['settle_funds',       cauLoiChuan, {}],
    ['decline_buy',        cauLoiChuan, {}],
    ['finish_build',       cauLoiChuan, {}],
  ];

  bangGuard.forEach(([type, cauLoi, payload]) => {
    it(`${type} bị từ chối với đúng câu lỗi`, () => {
      const s = playingState();
      const r = monopolyModule.handleAction(s, 'p2', { type, ...payload });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toBe(cauLoi);
    });
  });

  it('skip_flight và pass_upgrade_hotel từ chối IM LẶNG (chuỗi lỗi rỗng)', () => {
    const s = playingState();
    for (const type of ['skip_flight', 'pass_upgrade_hotel']) {
      const r = monopolyModule.handleAction(s, 'p2', { type });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toBe('');
    }
  });
});

describe('monopolyModule — guard theo currentActionRequired', () => {
  it('buy_property cần currentActionRequired = buy_or_pass', () => {
    const s = playingState();
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'buy_property' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn không thể thực hiện hành động này lúc này!');
  });

  it('decline_buy cần currentActionRequired = buy_or_pass', () => {
    const s = playingState();
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'decline_buy' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Không có tài sản nào để từ chối lúc này.');
  });

  it('declare_bankruptcy cần currentActionRequired = bankruptcy_decision', () => {
    const s = playingState();
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'declare_bankruptcy' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Bạn chưa rơi vào trạng thái phá sản nợ nần!');
  });
});

describe('monopolyModule — đường thành công', () => {
  it('roll_dice của người đúng lượt chạy được và đổi state', () => {
    const s = playingState();
    const r = monopolyModule.handleAction(s, 'p1', { type: 'roll_dice' });
    expect(r.ok).toBe(true);
    expect(s.diceRolled).toBe(true);
  });

  it('end_turn của người đúng lượt chuyển sang p2', () => {
    const s = playingState();
    monopolyModule.handleAction(s, 'p1', { type: 'roll_dice' });
    s.currentActionRequired = 'none';
    const r = monopolyModule.handleAction(s, 'p1', { type: 'end_turn' });
    expect(r.ok).toBe(true);
    expect(s.players[s.activePlayerIndex].id).toBe('p2');
  });

  it('pass_upgrade_hotel dọn modal và ghi log', () => {
    const s = playingState();
    s.currentActionRequired = 'upgrade_hotel_decision';
    s.activeModal = 'upgrade_hotel';
    const truocLog = s.logs.length;
    const r = monopolyModule.handleAction(s, 'p1', { type: 'pass_upgrade_hotel' });
    expect(r.ok).toBe(true);
    expect(s.currentActionRequired).toBe('none');
    expect(s.activeModal).toBe(null);
    expect(s.modalPayload).toBe(null);
    expect(s.logs.length).toBe(truocLog + 1);
  });
});

describe('monopolyModule — hành động lạ', () => {
  it('trả lỗi thay vì ném exception', () => {
    const s = playingState();
    const r = monopolyModule.handleAction(s, 'p1', { type: 'khong_ton_tai' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('Hành động không hợp lệ.');
  });
});

describe('monopolyModule — vòng đời', () => {
  it('shouldAbort đúng khi pha turn_order còn dưới 2 người', () => {
    const s = playingState();
    s.phase = 'turn_order';
    expect(monopolyModule.shouldAbort(s)).toBe(false);
    s.players = [basePlayer('p1')];
    expect(monopolyModule.shouldAbort(s)).toBe(true);
  });

  it('relinkPlayer đổi id ở players, tiles và pendingPayment', () => {
    const s = playingState();
    s.tiles[1].ownerId = 'p1';
    s.pendingPayment = { fromPlayerId: 'p1', toPlayerId: 'p2', amount: 50, purpose: 'rent' };
    monopolyModule.relinkPlayer(s, 'p1', 'p1_moi');
    expect(s.players.find((p) => p.id === 'p1_moi')).toBeTruthy();
    expect(s.tiles[1].ownerId).toBe('p1_moi');
    expect(s.pendingPayment!.fromPlayerId).toBe('p1_moi');
  });

  it('timerSeconds trả null khi chưa vào pha playing', () => {
    const s = playingState();
    s.phase = 'turn_order';
    expect(monopolyModule.timerSeconds(s)).toBe(null);
  });

  it('timerSeconds trả số giây theo house rule', () => {
    const s = playingState();
    s.settings.houseRules.turnTimerSec = 30;
    expect(monopolyModule.timerSeconds(s)).toBe(30);
  });
});
```

- [ ] **Bước 2: Chạy test cho thất bại**

```bash
cd backend && npx vitest run test/monopoly.module.test.ts
```

Kỳ vọng: FAIL — không tìm thấy module `../src/platform/games/monopoly/module`.

- [ ] **Bước 3: Tạo `backend/src/platform/games/monopoly/module.ts`**

```ts
// ============================================================
// Adapter Cờ Tỷ Phú cho tầng nền tảng.
// KHÔNG chứa luật chơi — luật vẫn nằm nguyên ở game/gameEngine.ts và game/engine/*.
// Spec: docs/superpowers/specs/2026-08-08-multi-game-platform-design.md §A6
// ============================================================

import { GameModule, GameAction, ActionResult } from '../../types';
import { GameState, Player, RoomSettings } from '../../../game/types';
import {
  initializeGame, rollDiceAndMove, buyProperty, buildHouse, endTurn, confirmLanding,
  declareBankruptcy, upgradeHotel, handleGoBonus, sellHouse, mortgageTile, unmortgageTile,
  sellDeedTile, leaveJail, settleRaisedFunds, passBuy, finishBuild, takeFlight, skipFlight,
} from '../../../game/gameEngine';
import { rollForTurnOrder, removeFromTurnOrder } from '../../../game/engine/turnOrder';
import { pushLog } from '../../../utils/helpers';

const LOI_KHONG_PHAI_LUOT = 'Không phải lượt chơi của bạn!';

/** true nếu `playerId` đang tới lượt. */
function laNguoiDangLuot(state: GameState, playerId: string): boolean {
  const active = state.players[state.activePlayerIndex];
  return !!active && active.id === playerId;
}

function handleAction(state: GameState, playerId: string, action: GameAction): ActionResult {
  const t = action.type;

  // --- roll_turn_order: pha tiền trận, KHÔNG kiểm "đang tới lượt" ---
  if (t === 'roll_turn_order') {
    const res = rollForTurnOrder(state, playerId);
    if (!res.ok) return { ok: false, error: res.error || 'Không thể tung lúc này.' };
    res.events.forEach((e) => pushLog(state, e));
    return { ok: true, event: res.events[res.events.length - 1] ?? '' };
  }

  // --- Hai hành động từ chối IM LẶNG khi không phải lượt (giữ đúng hành vi cũ) ---
  if (t === 'skip_flight' || t === 'pass_upgrade_hotel') {
    if (!laNguoiDangLuot(state, playerId)) return { ok: false, error: '' };
    if (t === 'skip_flight') {
      const { event } = skipFlight(state);
      return { ok: true, event };
    }
    // pass_upgrade_hotel không có hàm engine tương ứng — xử lý tại chỗ, y như index.ts cũ.
    const active = state.players[state.activePlayerIndex];
    state.currentActionRequired = 'none';
    state.activeModal = null;
    state.modalPayload = null;
    const event = `${active.name} từ chối nâng cấp lên Khách Sạn.`;
    pushLog(state, event);
    return { ok: true, event };
  }

  // --- Từ đây trở xuống đều yêu cầu đang tới lượt ---
  if (t === 'build_house') {
    if (!laNguoiDangLuot(state, playerId)) {
      return { ok: false, error: 'Chỉ người đang thực hiện lượt mới được xây nhà!' };
    }
    const { event, ok } = buildHouse(state, action.tileId as number);
    return ok ? { ok: true, event } : { ok: false, error: event };
  }

  if (!laNguoiDangLuot(state, playerId)) {
    return { ok: false, error: LOI_KHONG_PHAI_LUOT };
  }

  switch (t) {
    case 'roll_dice':
      return { ok: true, event: rollDiceAndMove(state).event };

    case 'buy_property': {
      if (state.currentActionRequired !== 'buy_or_pass') {
        return { ok: false, error: 'Bạn không thể thực hiện hành động này lúc này!' };
      }
      return { ok: true, event: buyProperty(state).event };
    }

    case 'take_flight': {
      const { event, ok } = takeFlight(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'upgrade_hotel':
      return { ok: true, event: upgradeHotel(state).event };

    case 'go_choose_bonus':
      return {
        ok: true,
        event: handleGoBonus(
          state,
          action.choiceType as 'money' | 'upgrade' | undefined,
          action.tileId as number | undefined,
        ).event,
      };

    case 'end_turn':
      return { ok: true, event: endTurn(state).event };

    case 'confirm_landing':
      return { ok: true, event: confirmLanding(state).event };

    case 'declare_bankruptcy': {
      if (state.currentActionRequired !== 'bankruptcy_decision') {
        return { ok: false, error: 'Bạn chưa rơi vào trạng thái phá sản nợ nần!' };
      }
      return { ok: true, event: declareBankruptcy(state).event };
    }

    case 'sell_house': {
      const { event, ok } = sellHouse(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'mortgage_tile': {
      const { event, ok } = mortgageTile(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'unmortgage_tile': {
      const { event, ok } = unmortgageTile(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'sell_deed': {
      const { event, ok } = sellDeedTile(state, action.tileId as number);
      return ok ? { ok: true, event } : { ok: false, error: event };
    }

    case 'jail_action':
      return { ok: true, event: leaveJail(state, action.method as 'pay' | 'use_card').event };

    case 'settle_funds':
      return { ok: true, event: settleRaisedFunds(state).event };

    case 'decline_buy': {
      if (state.currentActionRequired !== 'buy_or_pass') {
        return { ok: false, error: 'Không có tài sản nào để từ chối lúc này.' };
      }
      return { ok: true, event: passBuy(state).event };
    }

    case 'finish_build':
      return { ok: true, event: finishBuild(state).event };

    default:
      return { ok: false, error: 'Hành động không hợp lệ.' };
  }
}

export const monopolyModule: GameModule<GameState> = {
  id: 'monopoly',
  displayName: 'Cờ Tỷ Phú',
  description: 'Mua đất, xây nhà, làm phá sản đối thủ.',
  minPlayers: 2,
  maxPlayers: 6,

  init: (roomCode: string, players: Player[], settings: RoomSettings) =>
    initializeGame(roomCode, players, settings),

  handleAction,

  // Cờ Tỷ Phú công khai toàn bộ — không có gì phải giấu.
  viewFor: (state) => state,

  isFinished: (state) => !!state.winnerId,

  onPlayerLeave: (state, playerId) => {
    const p = state.players.find((pp) => pp.id === playerId);
    const ten = p ? p.name : 'Người chơi';

    // Tự đẩy log ở đây (rồi trả null) thay vì trả chuỗi cho gameManager đẩy hộ:
    // `declareBankruptcy` bên dưới cũng đẩy log của nó, nên dòng "[KẾT NỐI]" phải
    // vào TRƯỚC thì thứ tự hiển thị mới khớp hành vi trước refactor.
    if (state.phase === 'turn_order') {
      // Chưa vào trận thật — loại khỏi pha xếp lượt, KHÔNG tuyên bố phá sản.
      pushLog(state, `[KẾT NỐI] ${ten} đã thoát khi đang chọn thứ tự lượt.`);
      removeFromTurnOrder(state, playerId);
      return null;
    }

    if (p && !p.isBankrupt) {
      pushLog(state, `[KẾT NỐI] ${ten} đã thoát khỏi phòng.`);
      const idx = state.players.findIndex((pp) => pp.id === playerId);
      if (idx !== -1) {
        // Chuyển lượt tạm về người vừa thoát để thực hiện phá sản tự động.
        state.activePlayerIndex = idx;
        declareBankruptcy(state);
      }
      return null;
    }
    return null;
  },

  shouldAbort: (state) => state.phase === 'turn_order' && state.players.length < 2,

  relinkPlayer: (state, oldId, newId) => {
    state.players.forEach((p) => { if (p.id === oldId) p.id = newId; });
    state.tiles.forEach((t) => { if (t.ownerId === oldId) t.ownerId = newId; });
    if (state.pendingPayment) {
      if (state.pendingPayment.fromPlayerId === oldId) state.pendingPayment.fromPlayerId = newId;
      if (state.pendingPayment.toPlayerId === oldId) state.pendingPayment.toPlayerId = newId;
    }
  },

  timerSeconds: (state) => {
    // Pha xếp thứ tự lượt không có "lượt" để đếm giờ.
    if (state.phase !== 'playing' || state.winnerId) return null;
    return state.settings.houseRules.turnTimerSec;
  },

  onTimeout: (state) => {
    if (state.winnerId) return null;
    let event = 'Hết giờ — tự động xử lý lượt.';
    try {
      if (!state.diceRolled && state.currentActionRequired === 'none'
          && !state.players[state.activePlayerIndex].inJail) {
        event = rollDiceAndMove(state).event;
      }
      if (state.currentActionRequired === 'none' || state.currentActionRequired === 'buy_or_pass') {
        endTurn(state);
      }
    } catch {
      // Bỏ qua — để người chơi tự xử lý các trạng thái phức tạp.
    }
    return event;
  },
};
```

- [ ] **Bước 4: Chạy test cho xanh**

```bash
cd backend && npx vitest run test/monopoly.module.test.ts
```

Kỳ vọng: **toàn bộ PASS**. Nếu một guard nào sai câu lỗi → sửa `module.ts` cho khớp đúng
từng chữ với `index.ts` gốc, **không** sửa test.

- [ ] **Bước 5: Chạy toàn bộ test cũ VÀ kiểm kiểu**

```bash
cd backend && npm test && npx tsc --noEmit
```

Kỳ vọng: ≥ 191 + số test mới, **không có test nào đỏ**.

> ⚠️ **Bắt buộc chạy `tsc` ở bước này, không được bỏ.** `viewFor` của module trả
> `GameState`, mà `GameState` là interface đóng (không có index signature) nên TypeScript
> KHÔNG tự nhận nó khớp `BaseGameState & Record<string, unknown>` — dù cấu trúc thực tế thoả
> mãn hoàn toàn. Sửa bằng ép kiểu qua `unknown`:
> ```ts
> viewFor: (state) => state as unknown as BaseGameState & Record<string, unknown>,
> ```
> Nếu chỉ chạy `npm test` mà bỏ `tsc`, lỗi này lọt sang tận Task 4 mới lộ.

- [ ] **Bước 6: Commit**

```bash
git add backend/src/platform/games/monopoly/module.ts backend/test/monopoly.module.test.ts
git commit -m "feat(platform): boc Co Ty Phu thanh GameModule dau tien"
```

---

### Task 3: Registry

**Files:**
- Create: `backend/src/platform/registry.ts`
- Test: `backend/test/platform.registry.test.ts`

**Interfaces:**
- Consumes: `monopolyModule` (Task 2).
- Produces: `getGameModule(id): GameModule<any>`, `listGames()`, `GAME_MODULES` — Task 4, 5 dùng.

> Ở plan này registry **chỉ có `monopoly`**. Plan 2 thêm `nothanks`, plan 3 thêm `skull`.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/platform.registry.test.ts`:

```ts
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
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/platform.registry.test.ts
```

Kỳ vọng: FAIL — không tìm thấy `../src/platform/registry`.

- [ ] **Bước 3: Tạo `backend/src/platform/registry.ts`**

```ts
// ============================================================
// Bảng tra game. Thêm game mới = thêm đúng 1 dòng vào GAME_MODULES.
// ============================================================

import { GameId, GameModule } from './types';
import { monopolyModule } from './games/monopoly/module';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_MODULES: Partial<Record<GameId, GameModule<any>>> = {
  monopoly: monopolyModule,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameModule(id: GameId): GameModule<any> {
  const mod = GAME_MODULES[id];
  if (!mod) throw new Error(`Không tìm thấy game: ${id}`);
  return mod;
}

export interface GameInfo {
  id: GameId;
  displayName: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
}

export function listGames(): GameInfo[] {
  return Object.values(GAME_MODULES)
    .filter((m): m is GameModule<never> => !!m)
    .map((m) => ({
      id: m.id,
      displayName: m.displayName,
      description: m.description,
      minPlayers: m.minPlayers,
      maxPlayers: m.maxPlayers,
    }));
}
```

- [ ] **Bước 4: Chạy cho xanh**

```bash
cd backend && npx vitest run test/platform.registry.test.ts && npm test
```

Kỳ vọng: tất cả PASS, tổng ≥ 191 + test mới.

- [ ] **Bước 5: Commit**

```bash
git add backend/src/platform/registry.ts backend/test/platform.registry.test.ts
git commit -m "feat(platform): them registry tra cuu game"
```

---

### Task 4: `gameManager.ts` đi qua registry

**Files:**
- Modify: `backend/src/game/gameManager.ts`
- Test: `backend/test/gameManager.platform.test.ts`

**Interfaces:**
- Consumes: `getGameModule` (Task 3).
- Produces: `startGame` trả `{ gameState: BaseGameState } | { error }`; `leaveRoom` không còn
  gọi thẳng `declareBankruptcy`.

- [ ] **Bước 1: Viết test thất bại**

Tạo `backend/test/gameManager.platform.test.ts`:

```ts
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
```

- [ ] **Bước 2: Chạy cho thất bại**

```bash
cd backend && npx vitest run test/gameManager.platform.test.ts
```

Kỳ vọng: FAIL (hoặc lỗi biên dịch kiểu) — `gameState` vẫn là `GameState` cứng.

- [ ] **Bước 3: Sửa `backend/src/game/gameManager.ts`**

Đổi khối import ở đầu file thành:

```ts
import { Room, Player, DEFAULT_ROOM_SETTINGS } from './types';
import type { BaseGameState } from '../platform/types';
import { generateRoomCode, getPlayerColor, pushLog } from '../utils/helpers';
import { getGameModule } from '../platform/registry';
```

> Đã bỏ `GameState`, `initializeGame`, `declareBankruptcy`, `removeFromTurnOrder` — giờ đi
> qua module.

Trong `joinRoom`, đổi kiểm tra sức chứa (dòng ~60):

```ts
  const mod = getGameModule(room.settings.gameId);
  if (room.players.length >= mod.maxPlayers) {
    return { error: `Phòng đã đầy (tối đa ${mod.maxPlayers} người chơi)!` };
  }
```

Trong `startGame`, đổi phần kiểm số người + khởi tạo (dòng ~88–95):

```ts
  const mod = getGameModule(room.settings.gameId);
  if (room.players.length < mod.minPlayers) {
    return { error: `Cần ít nhất ${mod.minPlayers} người chơi để bắt đầu trận đấu!` };
  }
  if (room.players.length > mod.maxPlayers) {
    return { error: `Game này chỉ chơi được tối đa ${mod.maxPlayers} người!` };
  }

  room.gameStarted = true;
  room.gameState = mod.init(code, room.players, room.settings);

  return { gameState: room.gameState };
```

Đổi chữ ký `startGame`:

```ts
export function startGame(roomCode: string, hostSocketId: string):
  { gameState: BaseGameState } | { error: string } {
```

Đổi `relinkPlayer` (dòng ~135–143) — phần game giao cho module:

```ts
  const gs = room.gameState;
  if (gs) {
    getGameModule(room.settings.gameId).relinkPlayer(gs, oldId, newId);
  }
```

Đổi `leaveRoom` — thay **toàn bộ** khối dòng ~170–200 bằng:

```ts
  // Nếu game đã bắt đầu, để module tự quyết cách xử lý người rời đi
  // (Cờ Tỷ Phú: phá sản; game khác: loại khỏi ván…).
  let gameStateUpdate: BaseGameState | null = null;
  if (room.gameStarted && room.gameState) {
    const mod = getGameModule(room.settings.gameId);
    const moTa = mod.onPlayerLeave(room.gameState, socketId);
    if (moTa) pushLog(room.gameState as never, moTa);
    gameStateUpdate = room.gameState;

    // Ván không thể tiếp tục → cả phòng về sảnh.
    if (mod.shouldAbort(room.gameState)) {
      room.gameStarted = false;
      room.gameState = null;
      gameStateUpdate = null;
    }
  }
```

> `pushLog` nhận `GameState`; ở đây ta chỉ dùng nó để đẩy vào `state.logs`, nên ép
> `as never` là an toàn. Nếu muốn sạch hơn: đổi chữ ký `pushLog(state: BaseGameState, …)`
> trong `utils/helpers.ts` — được phép, vì `helpers.ts` **không** nằm trong danh sách cấm sửa.
> **Chọn cách này** cho gọn: sửa `pushLog` nhận `BaseGameState`.

Đổi kiểu trả về của `leaveRoom`: `gameStateUpdate?: BaseGameState | null`.

- [ ] **Bước 4: Sửa `backend/src/utils/helpers.ts`**

```ts
import { BaseGameState } from '../platform/types';

export function pushLog(state: BaseGameState, message: string): void {
  state.logs.push(message);
  if (state.logs.length > LOG_CAP) {
    state.logs.splice(0, state.logs.length - LOG_CAP);
  }
}
```

Giữ nguyên import `LOG_CAP` từ `../game/types`.

- [ ] **Bước 5: Chạy cho xanh**

```bash
cd backend && npx vitest run test/gameManager.platform.test.ts && npm test
```

Kỳ vọng: tất cả PASS.

- [ ] **Bước 6: Commit**

```bash
git add backend/src/game/gameManager.ts backend/src/utils/helpers.ts backend/test/gameManager.platform.test.ts
git commit -m "refactor(platform): gameManager di qua registry thay vi goi thang Monopoly"
```

---

### Task 5: `index.ts` — router hành động + phát state per-socket

**Files:**
- Modify: `backend/src/index.ts`

**Interfaces:**
- Consumes: `getGameModule` (Task 3), `startGame` kiểu mới (Task 4).
- Produces: sự kiện socket `game_action` (C→S); `game_started` / `game_state_update` gửi
  **riêng từng socket** kèm trường `gameId`.

> ⚠️ **Đây là task nguy hiểm nhất của cả plan.** File 725 dòng, không có unit test.
> Làm đúng thứ tự các bước, và **bắt buộc kiểm thử tay ở Bước 8**.

- [ ] **Bước 1: Sửa `broadcastState` thành per-socket**

Thay **toàn bộ** hàm `broadcastState` (dòng ~107–126):

```ts
/**
 * Phát state cho từng người chơi (mỗi người một view riêng) VÀ lùi hạn giờ lượt.
 * Đây là NƠI DUY NHẤT trong file được phép emit 'game_state_update'.
 */
function broadcastState(roomCode: string, event: string) {
  const code = roomCode.toUpperCase();
  const room = getRoom(code);
  if (!room || !room.gameState) return;

  const mod = getGameModule(room.settings.gameId);
  const total = room.gameState.logs.length;
  const sent = logCursor.get(code) ?? 0;
  // Nếu server đã cắt trần log thì `sent` có thể lớn hơn total — gửi lại từ đầu.
  const from = sent > total ? 0 : sent;

  for (const p of room.players) {
    const view = mod.viewFor(room.gameState, p.id);
    io.to(p.id).emit('game_state_update', {
      gameId: mod.id,
      // Chỉ kèm phần log MỚI; FE tự nối vào mảng cục bộ.
      gameState: { ...view, logs: view.logs.slice(from) },
      lastEvent: event,
      logsFrom: from,
      logsTotal: total,
    });
  }
  logCursor.set(code, total);
  armTurnTimer(code);
}
```

- [ ] **Bước 2: Sửa `armTurnTimer` thành generic**

Thay **toàn bộ** hàm (dòng ~68–100):

```ts
function armTurnTimer(roomCode: string) {
  const code = roomCode.toUpperCase();
  const old = turnTimers.get(code);
  if (old) { clearTimeout(old); turnTimers.delete(code); }

  const room = getRoom(code);
  if (!room || !room.gameState) return;

  const mod = getGameModule(room.settings.gameId);
  if (mod.isFinished(room.gameState)) return;

  const sec = mod.timerSeconds(room.gameState);
  if (!sec) return;

  const timer = setTimeout(() => {
    const r = getRoom(code);
    if (!r || !r.gameState) return;
    const m = getGameModule(r.settings.gameId);
    if (m.isFinished(r.gameState)) return;

    const event = m.onTimeout(r.gameState);
    io.to(code).emit('turn_timeout', {});
    broadcastState(code, event ?? 'Hết giờ.');
  }, sec * 1000);
  turnTimers.set(code, timer);
}
```

> **`turnDeadline`** (FE dùng để vẽ thanh đếm ngược) giờ do module tự đặt, vì `timerSeconds`
> là hàm duy nhất biết `sec`. Đặt nó trong `timerSeconds` của `monopolyModule`, **ngay trước
> câu `return sec`** — tức là CHỈ đặt khi timer thật sự bật, không đặt ở nhánh trả `null`:
>
> ```ts
> timerSeconds: (state) => {
>   if (state.phase !== 'playing' || state.winnerId) return null;
>   const sec = state.settings.houseRules.turnTimerSec;
>   if (!sec) return null;
>   state.turnDeadline = Date.now() + sec * 1000;   // chỉ khi timer thật sự bật
>   return sec;
> },
> ```

- [ ] **Bước 3: Thêm import và router `game_action`**

Ở đầu file, **xoá** khối import 20 hàm từ `./game/gameEngine` và `rollForTurnOrder`, thay bằng:

```ts
import { getGameModule } from './platform/registry';
```

(giữ nguyên các import `gameManager`, `RoomSettings`, `ReconnectRegistry`, `pushLog`).

Thêm handler mới, đặt ngay sau handler `start_game`:

```ts
  // ---- Router hành động trong ván: MỌI game dùng chung một sự kiện ----
  socket.on('game_action', ({ roomCode, action }: { roomCode: string; action: { type: string } }) => {
    const room = getRoom(roomCode);
    if (!room || !room.gameState || !room.gameStarted) {
      socket.emit('error_message', { message: 'Trận đấu chưa bắt đầu hoặc không tồn tại phòng!' });
      return;
    }
    if (!action || typeof action.type !== 'string') return;

    const mod = getGameModule(room.settings.gameId);
    const res = mod.handleAction(room.gameState, socket.id, action);

    if (!res.ok) {
      // error rỗng = từ chối im lặng (giữ đúng hành vi cũ của skip_flight / pass_upgrade_hotel).
      if (res.error) socket.emit('error_message', { message: res.error });
      return;
    }
    broadcastState(roomCode, res.event);
  });
```

- [ ] **Bước 4: Xoá 20 handler cũ**

Xoá **hoàn toàn** các `socket.on(...)` sau, kể cả helper `requireActive`:

`roll_turn_order`, `roll_dice`, `buy_property`, `build_house`, `take_flight`, `skip_flight`,
`upgrade_hotel`, `pass_upgrade_hotel`, `go_choose_bonus`, `end_turn`, `confirm_landing`,
`declare_bankruptcy`, `sell_house`, `mortgage_tile`, `unmortgage_tile`, `sell_deed`,
`jail_action`, `settle_funds`, `decline_buy`, `finish_build`.

**Giữ nguyên:** `create_room`, `join_room`, `start_game`, `send_chat`, `restart_game`,
`update_room_settings`, `select_skin`, `rejoin`, `disconnect`.

Kiểm tra:

```bash
cd backend && grep -c "socket.on(" src/index.ts    # phải in ra: 10
```

- [ ] **Bước 5: Sửa `start_game` phát per-socket**

```ts
  socket.on('start_game', ({ roomCode }) => {
    const result = startGame(roomCode, socket.id);
    if ('error' in result) {
      socket.emit('error_message', { message: result.error });
      return;
    }
    const code = roomCode.toUpperCase();
    const room = getRoom(code)!;
    const mod = getGameModule(room.settings.gameId);

    for (const p of room.players) {
      io.to(p.id).emit('game_started', {
        gameId: mod.id,
        gameState: mod.viewFor(result.gameState, p.id),
      });
    }
    logCursor.set(code, result.gameState.logs.length);
    armTurnTimer(code);
    console.log(`Game started in Room ${code} (${mod.id})`);
  });
```

- [ ] **Bước 6: Chặn đổi `gameId` giữa ván + diệt 4 chỗ phát state thô**

Trong `update_room_settings`, guard `room.gameStarted` đã có sẵn — **không cần thêm gì**.
Chỉ cần bảo đảm `gameId` được gộp vào (nó nằm trong `...settings` nên tự động vào).

Trong handler `rejoin`:

```ts
    const mod = getGameModule(room.settings.gameId);
    socket.emit('rejoined', {
      roomCode: code,
      playerId: socket.id,
      players: room.players,
      gameId: mod.id,
      // Người vào lại chưa có log cũ → gửi TOÀN BỘ log, không cắt.
      gameState: room.gameState ? mod.viewFor(room.gameState, socket.id) : null,
    });
    io.to(code).emit('room_state_update', {
      players: room.players, hostId: room.hostId, gameStarted: room.gameStarted, settings: room.settings,
    });
    if (room.gameState) {
      logCursor.set(code, room.gameState.logs.length);
      broadcastState(code, 'Một người chơi đã vào lại phòng.');
    }
```

Trong handler `disconnect`, thay **cả 3 chỗ** `io.to(...).emit('game_state_update', …)` bằng
`broadcastState(<roomCode>, '<mô tả cũ>')`. Ví dụ chỗ mất kết nối:

```ts
          broadcastState(liveRoom.roomCode, `${p.name} mất kết nối.`);
```

> ⚠️ **Nhánh grace-period trong `disconnect` còn đọc `winnerId`, `players`, `isBankrupt`** —
> đều là trường riêng của Cờ Tỷ Phú, không tồn tại trên `BaseGameState`, nên `tsc` sẽ báo lỗi.
> Cách xử lý ở phạm vi plan này: thêm `import { GameState } from './game/types';` và ép kiểu
> **cục bộ tại đúng chỗ đó**, kèm comment giải thích:
>
> ```ts
> // GameModule chưa có hook tổng quát cho "người này còn được phép vào lại không".
> // Tạm ép kiểu về GameState — chỉ Cờ Tỷ Phú mới dùng grace-period ở phiên bản này.
> const gs = liveRoom.gameState as GameState;
> ```
>
> Đây là **giới hạn kiến trúc đã biết**, không phải lỗi. Nếu sau này No Thanks!/Skull cũng cần
> grace-period, hãy bổ sung hook `canRejoin(state, playerId): boolean` vào `GameModule`.

- [ ] **Bước 7: Xác minh bằng máy**

```bash
cd backend && grep -c "emit('game_state_update'" src/index.ts
```

Kỳ vọng: **đúng `1`**. Nếu > 1 → còn chỗ phát state thô, quay lại Bước 6.

```bash
cd backend && npx tsc --noEmit && npm test && npm run build && timeout 8 node dist/index.js
```

Kỳ vọng: `tsc` sạch, ≥ 191 test xanh, server in `Server is running on port 5000`.

- [ ] **Bước 8: KIỂM THỬ TAY — bắt buộc, không được bỏ**

Backend vẫn chạy, frontend **chưa** sửa nên **sẽ hỏng** — đó là dự kiến (FE còn emit
`roll_dice` cũ). **Chưa kiểm thử tay được ở task này.** Ghi chú lại và làm ở Task 6 Bước 5.

- [ ] **Bước 9: Commit**

```bash
git add backend/src/index.ts
git commit -m "refactor(platform): gop 20 handler thanh game_action, phat state theo tung socket"
```

---

### Task 6: Frontend — tách `useRoom`, giữ nguyên API `useSocket`

**Files:**
- Create: `frontend/src/hooks/useRoom.ts`
- Modify: `frontend/src/hooks/useSocket.ts`, `frontend/src/types/game.ts`

**Interfaces:**
- Consumes: sự kiện `game_action` / `game_started` / `game_state_update` (Task 5).
- Produces: `useRoom()` trả `{ connected, playerId, roomCode, players, hostId, gameStarted,
  gameId, gameView, chats, errorMsg, roomSettings, lastEvent, sendAction, ... }`.
  `useSocket()` **giữ nguyên toàn bộ tên hàm đang xuất** để `App.tsx`/`Board.tsx` không phải sửa.

- [ ] **Bước 1: Thêm `gameId` vào FE types**

`frontend/src/types/game.ts` — trong `interface RoomSettings` thêm dòng đầu:

```ts
  gameId: 'monopoly' | 'nothanks' | 'skull';
```

- [ ] **Bước 2: Tạo `frontend/src/hooks/useRoom.ts`**

Chuyển **nguyên xi** phần kết nối/phòng/chat/reconnect từ `useSocket.ts` sang, và thêm
`gameId` + `sendAction`:

```ts
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Player, ChatMessage, RoomSettings } from '../types/game';
import { playClickSound } from '../utils/sound';
import { mergeLogs } from '../utils/mergeLogs';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export type GameId = 'monopoly' | 'nothanks' | 'skull';

/** State game đã lọc theo người xem. Hình dạng cụ thể tuỳ từng game. */
export interface GameView {
  logs: string[];
  [key: string]: unknown;
}

export function useRoom() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [hostId, setHostId] = useState('');
  const [gameStarted, setGameStarted] = useState(false);
  const [gameId, setGameId] = useState<GameId | null>(null);
  const [gameView, setGameView] = useState<GameView | null>(null);
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [roomSettings, setRoomSettings] = useState<RoomSettings | null>(null);
  const [lastEvent, setLastEvent] = useState<string | null>(null);

  useEffect(() => {
    const socket = io(BACKEND_URL, { autoConnect: true, transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setPlayerId(socket.id || '');
      try {
        const token = localStorage.getItem('ctp_token');
        if (token) socket.emit('rejoin', { playerToken: token });
      } catch { /* ignore */ }
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('room_created', ({ roomCode, playerId, playerToken }) => {
      setRoomCode(roomCode); setPlayerId(playerId);
      if (playerToken) {
        try { localStorage.setItem('ctp_token', playerToken); localStorage.setItem('ctp_room', roomCode); } catch { /* ignore */ }
      }
      setErrorMsg(null);
    });

    socket.on('room_joined', ({ roomCode, playerId, players, playerToken }) => {
      setRoomCode(roomCode); setPlayerId(playerId); setPlayers(players);
      if (playerToken) {
        try { localStorage.setItem('ctp_token', playerToken); localStorage.setItem('ctp_room', roomCode); } catch { /* ignore */ }
      }
      setErrorMsg(null);
    });

    socket.on('room_state_update', ({ players, hostId, gameStarted, settings }) => {
      setPlayers(players); setHostId(hostId); setGameStarted(gameStarted);
      if (settings) setRoomSettings(settings);
    });

    socket.on('game_started', ({ gameId, gameState }) => {
      setGameId(gameId); setGameView(gameState); setGameStarted(true); setChats([]);
    });

    socket.on('game_state_update', ({ gameId, gameState, lastEvent, logsFrom }) => {
      setGameId(gameId);
      setGameView((prev) => ({
        ...gameState,
        logs: mergeLogs(prev?.logs ?? [], gameState.logs, logsFrom),
      }));
      if (lastEvent) setLastEvent(lastEvent);
    });

    socket.on('chat_message', (chat: ChatMessage) => setChats((prev) => [...prev, chat]));

    socket.on('game_restarted', () => {
      setGameView(null); setGameStarted(false); setGameId(null);
    });

    socket.on('rejoined', ({ roomCode, playerId, players, gameId, gameState }) => {
      setRoomCode(roomCode); setPlayerId(playerId); setPlayers(players);
      if (gameState) { setGameId(gameId); setGameView(gameState); setGameStarted(true); }
      setErrorMsg(null);
    });

    socket.on('error_message', ({ message }) => {
      setErrorMsg(message);
      setTimeout(() => setErrorMsg((prev) => (prev === message ? null : prev)), 5000);
    });

    return () => { socket.disconnect(); };
  }, []);

  /** Gửi một hành động trong ván. Dùng cho MỌI game. */
  const sendAction = (type: string, payload: Record<string, unknown> = {}) => {
    if (!roomCode) return;
    playClickSound();
    socketRef.current?.emit('game_action', { roomCode, action: { type, ...payload } });
  };

  const emitRoom = (event: string, payload: Record<string, unknown> = {}) => {
    playClickSound();
    socketRef.current?.emit(event, { roomCode, ...payload });
  };

  return {
    connected, playerId, roomCode, players, hostId, gameStarted, gameId, gameView,
    chats, errorMsg, roomSettings, lastEvent,
    sendAction,
    createRoom: (playerName: string) => { playClickSound(); socketRef.current?.emit('create_room', { playerName }); },
    joinRoom: (code: string, playerName: string) => { playClickSound(); socketRef.current?.emit('join_room', { roomCode: code, playerName }); },
    startGame: () => emitRoom('start_game'),
    restartGame: () => emitRoom('restart_game'),
    sendChat: (message: string) => { if (message.trim()) emitRoom('send_chat', { message }); },
    updateRoomSettings: (settings: Partial<RoomSettings>) => emitRoom('update_room_settings', { settings }),
    selectSkin: (tokenSkin: string) => emitRoom('select_skin', { tokenSkin }),
    clearError: () => setErrorMsg(null),
  };
}
```

- [ ] **Bước 3: Viết lại ruột `frontend/src/hooks/useSocket.ts`**

**Giữ nguyên 100% danh sách tên hàm đang `return`** — chỉ đổi cách chúng gửi lệnh:

```ts
import { useEffect, useRef } from 'react';
import { useRoom } from './useRoom';
import type { GameState } from '../types/game';
import {
  playDiceSound, playCoinsSound, playPaySound, playSadSound,
  playBuildHouseSound, playBuildHotelSound,
} from '../utils/sound';

/**
 * Hook dành riêng cho Cờ Tỷ Phú. Bọc useRoom và giữ nguyên API cũ để App.tsx / Board.tsx
 * không phải sửa. Mọi hành động nay đi qua sự kiện chung `game_action`.
 */
export function useSocket() {
  const room = useRoom();
  const a = room.sendAction;

  // Tiếng xu lúc vào trận. Trước refactor tiếng này nằm trong handler `game_started`
  // của useSocket; nay handler đó chuyển sang useRoom (game-agnostic) nên PHẢI phát lại
  // ở đây, nếu không là mất tiếng — một hồi quy dễ lọt vì không test nào bắt được.
  const daKeu = useRef(false);
  useEffect(() => {
    if (room.gameId === 'monopoly' && room.gameStarted) {
      if (!daKeu.current) { daKeu.current = true; playCoinsSound(); }
    } else {
      daKeu.current = false;
    }
  }, [room.gameId, room.gameStarted]);

  // Âm thanh Cờ Tỷ Phú — phân tích dòng log cuối. Chỉ chạy khi đang chơi Cờ Tỷ Phú.
  useEffect(() => {
    if (room.gameId !== 'monopoly') return;
    const logs = room.gameView?.logs;
    if (!logs || logs.length === 0) return;
    const lastLog = logs[logs.length - 1];
    if (lastLog.includes('đã xây')) {
      if (lastLog.includes('Khách Sạn')) playBuildHotelSound(); else playBuildHouseSound();
    } else if (lastLog.includes('đổ được') || lastLog.includes('đổ xúc xắc')) {
      playDiceSound();
    } else if (lastLog.includes('đã mua') || lastLog.includes('nâng cấp') || lastLog.includes('nhận $')) {
      playCoinsSound();
    } else if (lastLog.includes('phải trả') || lastLog.includes('đã trả') || lastLog.includes('thanh toán') || lastLog.includes('nộp phạt') || lastLog.includes('đóng thuế')) {
      playPaySound();
    } else if (lastLog.includes('PHÁ SẢN')) {
      playSadSound();
    }
  }, [room.gameView, room.gameId]);

  return {
    ...room,
    // Cờ Tỷ Phú dùng gameView như GameState cũ.
    gameState: room.gameId === 'monopoly' ? (room.gameView as unknown as GameState | null) : null,

    rollTurnOrder:     () => a('roll_turn_order'),
    rollDice:          () => a('roll_dice'),
    buyProperty:       () => a('buy_property'),
    buildHouse:        (tileId: number) => a('build_house', { tileId }),
    endTurn:           () => a('end_turn'),
    confirmLanding:    () => a('confirm_landing'),
    declareBankruptcy: () => { playSadSound(); a('declare_bankruptcy'); },
    upgradeHotel:      () => a('upgrade_hotel'),
    passUpgradeHotel:  () => a('pass_upgrade_hotel'),
    goChooseBonus:     (choiceType: 'money' | 'upgrade', tileId?: number) => a('go_choose_bonus', { choiceType, tileId }),
    takeFlight:        (tileId: number) => a('take_flight', { tileId }),
    skipFlight:        () => a('skip_flight'),
    sellHouse:         (tileId: number) => a('sell_house', { tileId }),
    mortgageTile:      (tileId: number) => a('mortgage_tile', { tileId }),
    unmortgageTile:    (tileId: number) => a('unmortgage_tile', { tileId }),
    sellDeed:          (tileId: number) => a('sell_deed', { tileId }),
    jailAction:        (method: 'pay' | 'use_card') => a('jail_action', { method }),
    settleFunds:       () => a('settle_funds'),
    declineBuy:        () => a('decline_buy'),
    finishBuild:       () => a('finish_build'),
  };
}
```

- [ ] **Bước 4: Biên dịch**

```bash
cd frontend && npx tsc -b && npm run build
```

Kỳ vọng: không lỗi, `vite build` exit 0.
Nếu `App.tsx` báo thiếu `playerToken` → thêm `playerToken` vào giá trị trả về của `useRoom`
(giữ state như bản cũ), **không** sửa `App.tsx`.

- [ ] **Bước 5: KIỂM THỬ TAY — Cờ Tỷ Phú phải chạy y như trước**

Mở 2 terminal: `cd backend && npm run dev`, `cd frontend && npm run dev`.
Mở 2 tab trình duyệt. Đánh dấu từng mục:

- [ ] Tạo phòng, vào phòng bằng mã, chat trong sảnh
- [ ] Bắt đầu trận → màn xếp thứ tự lượt, cả 2 tung được
- [ ] Tung xúc xắc, quân di chuyển, xúc xắc 3D hiện đúng số
- [ ] Mua đất, từ chối mua
- [ ] Xây nhà (đáp lại ô của mình), nâng khách sạn
- [ ] Cầm cố + chuộc đất
- [ ] Vào tù, nộp phạt $50 ra tù
- [ ] Rút thẻ Cơ Hội / Khí Vận
- [ ] Ô Sân Bay (ô 20) — bay và bỏ qua
- [ ] Trả tiền thuê cho đối thủ
- [ ] **F5 giữa ván** → vào lại đúng phòng, thấy đúng state, log không mất
- [ ] Đóng hẳn 1 tab → tab kia thấy người đó phá sản, server không sập
- [ ] Chat trong ván

**Bất kỳ mục nào hỏng → dừng, sửa, không sang Task 7.**

- [ ] **Bước 6: Commit**

```bash
git add frontend/src/hooks/useRoom.ts frontend/src/hooks/useSocket.ts frontend/src/types/game.ts
git commit -m "refactor(fe): tach useRoom game-agnostic, useSocket giu nguyen API cu"
```

---

### Task 7: Sảnh chọn game

**Files:**
- Create: `frontend/src/components/lobby/GamePicker.tsx`
- Modify: `frontend/src/components/GameLobby.tsx`

**Interfaces:**
- Consumes: `roomSettings.gameId`, `updateRoomSettings` (Task 6).
- Produces: giao diện chọn game ở sảnh. Plan 2 và 3 chỉ cần **thêm 1 phần tử vào mảng
  `DANH_SACH_GAME`** trong file này.

- [ ] **Bước 1: Tạo `frontend/src/components/lobby/GamePicker.tsx`**

```tsx
import { Users } from 'lucide-react';

export interface GameInfo {
  id: 'monopoly' | 'nothanks' | 'skull';
  displayName: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  emoji: string;
}

/**
 * Danh sách game hiện có. Thêm game mới = thêm 1 phần tử vào đây
 * (phải khớp với GAME_MODULES bên backend).
 */
export const DANH_SACH_GAME: GameInfo[] = [
  {
    id: 'monopoly',
    displayName: 'Cờ Tỷ Phú',
    description: 'Mua đất, xây nhà, làm phá sản đối thủ.',
    minPlayers: 2, maxPlayers: 6, emoji: '🏠',
  },
];

interface Props {
  gameId: string;
  playerCount: number;
  isHost: boolean;
  onChange: (id: GameInfo['id']) => void;
}

export function GamePicker({ gameId, playerCount, isHost, onChange }: Props) {
  const dangChon = DANH_SACH_GAME.find((g) => g.id === gameId) ?? DANH_SACH_GAME[0];
  const duNguoi = playerCount >= dangChon.minPlayers && playerCount <= dangChon.maxPlayers;

  return (
    <section className="w-full" aria-labelledby="chon-game-heading">
      <h3 id="chon-game-heading" className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
        Chọn game
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {DANH_SACH_GAME.map((g) => {
          const active = g.id === gameId;
          return (
            <button
              key={g.id}
              type="button"
              disabled={!isHost}
              onClick={() => onChange(g.id)}
              aria-pressed={active}
              className={`text-left p-3 rounded-2xl border transition-all active:scale-[0.98] ${
                active
                  ? 'bg-indigo-950/60 border-indigo-500/60 shadow-[0_0_24px_rgba(99,102,241,0.15)]'
                  : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
              } ${!isHost ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xl" aria-hidden="true">{g.emoji}</span>
                <span className="text-sm font-extrabold text-slate-100">{g.displayName}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">{g.description}</p>
              <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
                <Users size={11} aria-hidden="true" /> {g.minPlayers}–{g.maxPlayers} người
              </p>
            </button>
          );
        })}
      </div>

      {!duNguoi && (
        <p role="alert" className="mt-2 text-[11px] font-semibold text-amber-400">
          {dangChon.displayName} cần {dangChon.minPlayers}–{dangChon.maxPlayers} người.
          Phòng đang có {playerCount}.
        </p>
      )}
      {!isHost && (
        <p className="mt-2 text-[10px] text-slate-500">Chỉ chủ phòng được chọn game.</p>
      )}
    </section>
  );
}

/** Dùng ở GameLobby để khoá nút Bắt Đầu. */
export function duSoNguoiChoGame(gameId: string, playerCount: number): boolean {
  const g = DANH_SACH_GAME.find((x) => x.id === gameId) ?? DANH_SACH_GAME[0];
  return playerCount >= g.minPlayers && playerCount <= g.maxPlayers;
}
```

- [ ] **Bước 2: Nhúng vào `GameLobby.tsx`**

1. Thêm import:
   ```tsx
   import { GamePicker, duSoNguoiChoGame } from './lobby/GamePicker';
   ```
2. Đặt `<GamePicker>` **ngay phía trên** khối cấu hình house-rules hiện có:
   ```tsx
   <GamePicker
     gameId={roomSettings?.gameId ?? 'monopoly'}
     playerCount={players.length}
     isHost={playerId === hostId}
     onChange={(id) => updateRoomSettings({ gameId: id })}
   />
   ```
3. Bọc khối cấu hình house-rules Cờ Tỷ Phú trong điều kiện:
   ```tsx
   {(roomSettings?.gameId ?? 'monopoly') === 'monopoly' && ( /* …khối cũ… */ )}
   ```
4. Nút **Bắt Đầu Trận Đấu** thêm điều kiện `disabled`:
   ```tsx
   disabled={!duSoNguoiChoGame(roomSettings?.gameId ?? 'monopoly', players.length)}
   ```

- [ ] **Bước 3: CỔNG CHẤT LƯỢNG**

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

- [ ] **Bước 4: Kiểm thử tay**

- [ ] Sảnh hiện thẻ "Cờ Tỷ Phú" và nó đang được chọn
- [ ] Người không phải chủ phòng không bấm được thẻ game
- [ ] Chỉ có 1 người trong phòng → nút Bắt Đầu bị khoá, có cảnh báo "cần 2–6 người"
- [ ] Đủ 2 người → bấm Bắt Đầu chạy bình thường

- [ ] **Bước 5: Commit**

```bash
git add frontend/src/components/lobby/GamePicker.tsx frontend/src/components/GameLobby.tsx
git commit -m "feat(fe): them man chon game o sanh"
```

---

### Task 8: Chốt sổ

- [ ] **Bước 1: Chạy CỔNG CHẤT LƯỢNG lần cuối**

```bash
cd backend  && npm test && npx tsc --noEmit && npm run build
cd frontend && npx tsc -b && npm run build && npm test
```

- [ ] **Bước 2: Xác minh bằng máy — không còn dấu vết đường cũ**

```bash
cd backend
grep -c "socket.on("               src/index.ts   # = 10
grep -c "emit('game_state_update'" src/index.ts   # = 1
grep -c "from './game/gameEngine'" src/index.ts   # = 0
```

- [ ] **Bước 3: Cập nhật `docs/PROGRESS.md`**

Thêm mục mới ở cuối, theo đúng văn phong các mục sẵn có:

```markdown
## ĐÃ XONG THÊM (2026-08-08, đợt "nền tảng đa game")
Spec: `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md`
Plan: `docs/superpowers/plans/2026-08-08-platform-refactor.md`

- **Tầng platform:** `backend/src/platform/{types,registry}.ts` + hợp đồng `GameModule`
  (init/handleAction/viewFor/isFinished/onPlayerLeave/shouldAbort/relinkPlayer/timerSeconds/onTimeout).
- **Cờ Tỷ Phú thành module #1:** `platform/games/monopoly/module.ts` — adapter mỏng,
  luật vẫn nguyên ở `game/gameEngine.ts` (KHÔNG sửa file đó).
- **20 socket handler gộp thành 1 sự kiện `game_action`.** `index.ts` còn 10 `socket.on`.
- **`game_state_update` chuyển sang gửi RIÊNG từng socket qua `viewFor()`** — nền cho game
  có thông tin bí mật (Skull). Chỉ còn đúng 1 chỗ emit sự kiện này trong cả file.
- **FE:** tách `hooks/useRoom.ts` (game-agnostic); `useSocket.ts` giữ nguyên API xuất nên
  `App.tsx`/`Board.tsx` không phải sửa. Sảnh có `GamePicker`.
- Backend: `tsc` sạch, ≥191 test xanh. FE: `tsc -b` + `vite build` exit 0.
```

- [ ] **Bước 4: Commit**

```bash
git add docs/PROGRESS.md
git commit -m "docs: ghi lai dot refactor nen tang da game"
```

---

## Self-Review

**Spec coverage (phần A):**

| Mục spec | Task |
|---|---|
| A1 hợp đồng `GameModule` | Task 1 |
| A2 registry | Task 3 |
| A3 giao thức socket | Task 5 |
| A4 `RoomSettings.gameId` | Task 1 + Task 7 |
| A5 `gameManager` | Task 4 |
| A5.1 diệt emit state thô | Task 5 bước 1/6/7 |
| A5.2 `shouldAbort` | Task 1 (khai báo) + Task 2 (Monopoly) + Task 4 (dùng) |
| A6 module Monopoly + bảng 20 hành động | Task 2 |
| A6.1–A6.4 guard / onPlayerLeave / relink / timer | Task 2 |
| A7.1 tách `useSocket` | Task 6 |
| A7.2 rẽ nhánh theo game | **Plan 2** (chưa có game thứ 2 để rẽ) |
| A7.3 file FE mới (`games/`, `MiniGameScreen`) | **Plan 2** |
| A7.4 sảnh chọn game | Task 7 |
| E1 cổng chất lượng | Mọi task |
| E2 test mới (registry, monopoly.module) | Task 2, 3, 4 |
| E3 kiểm thử tay | Task 6 bước 5, Task 7 bước 4 |

Hai mục A7.2/A7.3 cố ý đẩy sang Plan 2 vì ở plan này chưa tồn tại game thứ hai — thêm nhánh
rẽ trống là code chết.

**Quét placeholder:** không có "TBD"/"TODO"/"tương tự Task N". Mọi bước có lệnh chạy được và
kết quả kỳ vọng cụ thể.

**Nhất quán kiểu:** `getGameModule` (Task 3) — dùng ở Task 4, 5 cùng tên. `sendAction(type,
payload)` (Task 6) — dùng đúng tên ở Task 6 bước 3. `duSoNguoiChoGame` (Task 7) — khai báo và
dùng trong cùng task. `BaseGameState` (Task 1) — dùng ở Task 4 với đúng tên.

**Một mâu thuẫn đã sửa:** Task 5 Bước 2 ban đầu bỏ mất `turnDeadline` (FE dùng để vẽ thanh
đếm ngược). Đã ghi rõ cách xử lý: đặt trong `timerSeconds` của `monopolyModule`.
