# SPEC — Nền tảng đa game + No Thanks! + Skull

> Ngày: 2026-08-08
> Trạng thái: đã duyệt thiết kế, chờ triển khai.
> Đọc kèm: `docs/PROGRESS.md`, `docs/RULES.md` (luật Cờ Tỷ Phú hiện hành).

## 1. Mục tiêu

Biến dự án từ "một game Cờ Tỷ Phú" thành **nền tảng nhiều game** dùng chung sảnh, mã
phòng, chat và cơ chế reconnect. Người chơi vào phòng, chủ phòng chọn game, cả phòng chơi
game đó.

Đợt này làm **3 việc**, theo đúng thứ tự:

| Phần | Nội dung | Kết quả kiểm chứng |
|---|---|---|
| **A** | Tầng nền tảng (platform): Monopoly trở thành module #1 | 191 test cũ vẫn xanh, Cờ Tỷ Phú chơi y như trước |
| **B** | Game #2: **No Thanks!** (Không, Cảm Ơn!) | Chơi được 2–6 người |
| **C** | Game #3: **Skull** (Sọ & Hoa Hồng) | Chơi được 2–6 người, có thông tin bí mật |

Phần B cố tình chọn game **không có thông tin bí mật** để kiểm chứng khung nền tảng trước.
Phần C mới dùng tới `viewFor()` — cơ chế lọc state theo người xem.

## 2. Nguyên tắc bất di bất dịch

Đây là các ràng buộc chặn rủi ro. Vi phạm bất kỳ điều nào = làm lại.

1. **KHÔNG sửa** `backend/src/game/engine/*`, `backend/src/game/gameEngine.ts`,
   `backend/src/game/board.ts`, `backend/src/game/cards/*`, `backend/src/game/types.ts`
   (trừ việc **thêm** trường mới, không đổi/xoá trường cũ).
   Lý do: toàn bộ 191 test đang bám vào đúng các file này. Đã kiểm chứng bằng cách liệt kê
   import của cả 24 file test — **không test nào chạm `index.ts` hay `gameManager.ts`**.
2. **`npm test` ở `backend/` phải luôn ≥ 191 test xanh** sau mỗi bước. Đây là cổng chất lượng
   tự động, không phải khuyến nghị.
3. Rủi ro thật nằm ở `backend/src/index.ts` (725 dòng) và `frontend/src/hooks/useSocket.ts`
   (331 dòng) — hai file **hiện không có một test nào**. Spec này yêu cầu bổ sung test
   integration cho bộ định tuyến hành động mới ở đúng chỗ đó.
4. **Giữ nguyên tên sự kiện socket `game_started` và `game_state_update`, giữ nguyên tên
   trường `gameState` trong payload.** Nhờ vậy `App.tsx` (301 dòng) và `Board.tsx` (901 dòng)
   gần như không phải sửa.

---

# PHẦN A — Tầng nền tảng

## A1. Hợp đồng `GameModule`

File mới: `backend/src/platform/types.ts`

```ts
import { RoomSettings, Player } from '../game/types';

export type GameId = 'monopoly' | 'nothanks' | 'skull';

/** Hành động client gửi lên. `type` là bắt buộc, phần còn lại tuỳ game. */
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
  description: string;       // 1 dòng hiển thị ở sảnh
  minPlayers: number;
  maxPlayers: number;

  /**
   * Tạo state mới.
   * `players` là `Player[]` của phòng (kiểu sẵn có trong `game/types.ts`). Kiểu này có vài
   * trường mang hơi hướng Cờ Tỷ Phú (`money`, `position`, `inJail`…) nhưng nó chính là
   * "thành viên phòng" dùng ở sảnh, nên giữ nguyên để khỏi phải sửa dây chuyền.
   * Hai game mới **chỉ đọc `id`, `name`, `color`**, bỏ qua phần còn lại.
   */
  init(roomCode: string, players: Player[], settings: RoomSettings): S;

  /** Xử lý 1 hành động. Được phép mutate `state`. */
  handleAction(state: S, playerId: string, action: GameAction): ActionResult;

  /** Lọc state theo người xem. Game công khai thì trả nguyên `state`. */
  viewFor(state: S, playerId: string): BaseGameState & Record<string, unknown>;

  isFinished(state: S): boolean;

  /** Xử lý khi một người rời phòng giữa ván (mutate state). Trả về mô tả, hoặc null. */
  onPlayerLeave(state: S, playerId: string): string | null;

  /** true = ván không thể tiếp tục nữa, phòng phải quay về sảnh (xem A5.2). */
  shouldAbort(state: S): boolean;

  /** Đổi id cũ → id mới bên trong state khi người chơi reconnect (xem A6.3). */
  relinkPlayer(state: S, oldId: string, newId: string): void;

  /**
   * Người rớt mạng này có đáng chờ 60s để vào lại không?
   * Trả TÊN HIỂN THỊ nếu có (platform dùng ghi log), null nếu không (phá sản / bị loại /
   * ván đã xong). Nhờ hook này mà handler `disconnect` không phải ép kiểu về `GameState`
   * để đọc `winnerId`/`isBankrupt` — hai trường chỉ Cờ Tỷ Phú mới có.
   */
  rejoinableName(state: S, playerId: string): string | null;

  /** Số giây đồng hồ lượt, hoặc null nếu game không dùng. */
  timerSeconds?(state: S): number | null;

  /** Được gọi khi đồng hồ lượt hết giờ. Trả về mô tả sự kiện, hoặc null nếu bỏ qua. */
  onTimeout?(state: S): string | null;
}
```

**Quyết định thiết kế: `handleAction` mutate state tại chỗ.**
Engine Cờ Tỷ Phú hiện tại đã mutate (`rollDiceAndMove(gs)` trả `{state, event}` với
`state === gs`). Ép sang immutable là viết lại engine — không đáng. Hai game mới **cũng
mutate** cho nhất quán.

## A2. Registry

File mới: `backend/src/platform/registry.ts`

```ts
export const GAME_MODULES: Record<GameId, GameModule<any>> = {
  monopoly: monopolyModule,
  nothanks: noThanksModule,
  skull: skullModule,
};

export function getGameModule(id: GameId): GameModule<any>;   // ném lỗi nếu id lạ
export function listGames(): { id, displayName, description, minPlayers, maxPlayers }[];
```

## A3. Giao thức socket sau refactor

**Sự kiện game-agnostic — GIỮ NGUYÊN, không đổi gì:**
`create_room`, `join_room`, `send_chat`, `restart_game`, `update_room_settings`,
`select_skin`, `rejoin`, `disconnect`, `room_created`, `room_joined`, `room_state_update`,
`chat_message`, `game_restarted`, `rejoined`, `error_message`, `turn_timeout`.

**Client → Server, sự kiện MỚI duy nhất:**

```
game_action   { roomCode: string, action: { type: string, ...payload } }
```

**Server → Client, GIỮ TÊN CŨ, chỉ thêm trường `gameId`:**

```
game_started       { gameId, gameState }                              (broadcast phòng)
game_state_update  { gameId, gameState, lastEvent, logsFrom, logsTotal }  (GỬI RIÊNG TỪNG SOCKET)
```

`gameState` trong payload = kết quả `viewFor(state, playerId)`, đã cắt log tăng dần.

**Thay đổi cốt lõi:** thay vì `io.to(roomCode).emit(...)`, platform lặp qua từng người:

```ts
function broadcastState(roomCode: string, event: string) {
  const room = getRoom(roomCode.toUpperCase());
  if (!room || !room.gameState) return;
  const mod = getGameModule(room.settings.gameId);

  const total = room.gameState.logs.length;
  const sent = logCursor.get(code) ?? 0;
  const from = sent > total ? 0 : sent;

  for (const p of room.players) {
    const view = mod.viewFor(room.gameState, p.id);
    io.to(p.id).emit('game_state_update', {
      gameId: mod.id,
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

`io.to(socketId)` hợp lệ vì Socket.IO tự cho mỗi socket vào một room trùng id của nó.

**20 sự kiện Monopoly cũ bị XOÁ** khỏi `index.ts` và chuyển thành `action.type`:
`roll_turn_order`, `roll_dice`, `buy_property`, `build_house`, `take_flight`, `skip_flight`,
`upgrade_hotel`, `pass_upgrade_hotel`, `go_choose_bonus`, `end_turn`, `confirm_landing`,
`declare_bankruptcy`, `sell_house`, `mortgage_tile`, `unmortgage_tile`, `sell_deed`,
`jail_action`, `settle_funds`, `decline_buy`, `finish_build`.

## A4. `RoomSettings.gameId`

Thêm vào `backend/src/game/types.ts` (**chỉ thêm trường, không đổi trường cũ**):

```ts
export interface RoomSettings {
  gameId: GameId;        // MỚI — mặc định 'monopoly'
  startingMoney: number;
  gameMode: GameMode;
  houseRules: HouseRules;
  boardSkin: string;
  diceSkin: string;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  gameId: 'monopoly',
  ...
};
```

Lý do đặt trong `RoomSettings` chứ không phải `Room`: `RoomSettings` đã tự động chảy ra
frontend qua `room_state_update`, và đã có sẵn handler `update_room_settings` cho chủ phòng.
Thêm game vào sảnh gần như không cần plumbing mới.

**Ràng buộc:** `update_room_settings` phải từ chối đổi `gameId` khi `room.gameStarted === true`
(đã có sẵn guard này cho toàn bộ settings).

## A5. Thay đổi `gameManager.ts`

| Hàm | Thay đổi |
|---|---|
| `startGame` | Thay `initializeGame(...)` bằng `getGameModule(room.settings.gameId).init(...)`. Kiểm `minPlayers`/`maxPlayers` **theo module** thay vì hằng số 2/6. |
| `joinRoom` | Trần người chơi lấy từ `getGameModule(room.settings.gameId).maxPlayers` thay vì hằng số `6`. |
| `restartGame` | Giữ nguyên (đã reset `gameState = null`). |
| `relinkPlayer` | **Vẫn còn phần Monopoly-specific** (`gs.tiles`, `gs.pendingPayment`). Chuyển phần đó thành hook `GameModule.relinkPlayer?(state, oldId, newId)`; phần chung (`room.players`, `room.hostId`, `socketToRoomMap`) ở lại. |
| `leaveRoom` | **Cạm bẫy chính.** Hiện gọi thẳng `declareBankruptcy()` của Monopoly ở dòng 188. Thay bằng `getGameModule(...).onPlayerLeave(state, socketId)`. Nếu không sửa, server sẽ crash khi có người thoát giữa ván No Thanks!/Skull. |

`Room` đổi kiểu `gameState`:

```ts
export interface Room {
  roomCode: string;
  players: Player[];
  hostId: string;
  gameStarted: boolean;
  gameState: BaseGameState | null;   // trước là GameState | null
  settings: RoomSettings;
}
```

Kéo theo: `startGame()` đổi kiểu trả về thành `{ gameState: BaseGameState } | { error: string }`.

### A5.1 Diệt sạch chỗ còn phát state THÔ — bắt buộc

Đây là **lỗ rò thông tin nghiêm trọng nhất** của cả đợt refactor. Hiện `index.ts` có **4 chỗ**
phát thẳng `room.gameState` mà không qua `viewFor`. Với Monopoly thì vô hại (state công khai),
nhưng với **Skull thì lộ toàn bộ thẻ úp của mọi người** — game mất sạch ý nghĩa.

| Dòng hiện tại | Chỗ | Phải đổi thành |
|---|---|---|
| ~95–96 | `armTurnTimer` hết giờ: `emit('turn_timeout')` + `emit('game_state_update', { gameState: gs })` | Giữ `turn_timeout` broadcast; thay emit state bằng `broadcastState(code, event)` |
| ~651 | handler `rejoin`: `socket.emit('rejoined', { …, gameState: room.gameState })` | `gameState: mod.viewFor(room.gameState, socket.id)` — **và gửi TOÀN BỘ log** (người vào lại chưa có log cũ), rồi đặt `logCursor` về `logs.length` |
| ~656 | handler `rejoin`: `io.to(code).emit('game_state_update', { gameState: room.gameState, … })` | `broadcastState(code, 'Một người chơi đã vào lại phòng.')` |
| ~675, ~685, ~709 | handler `disconnect`: 3 chỗ `emit('game_state_update', { gameState: … })` | `broadcastState(…)` |

Sau refactor, chuỗi `emit('game_state_update'` **chỉ được xuất hiện ĐÚNG MỘT LẦN** trong toàn
bộ `index.ts` — bên trong `broadcastState`. Lệnh tự kiểm:

```bash
cd backend && grep -c "emit('game_state_update'" src/index.ts   # phải in ra: 1
```

`game_started` (dòng ~208) cũng phải per-socket:

```ts
for (const p of room.players)
  io.to(p.id).emit('game_started', { gameId, gameState: mod.viewFor(result.gameState, p.id) });
```

### A5.2 Đoạn Monopoly-specific còn sót trong `leaveRoom`

Ngoài dòng 188 (`declareBankruptcy`), còn **dòng 196**:

```ts
if (room.gameStarted && room.gameState?.phase === 'turn_order' && room.gameState.players.length < 2) {
  room.gameStarted = false; room.gameState = null;
}
```

`phase` và `players` không tồn tại trên `BaseGameState`. Thay bằng hook mới trong `GameModule`:

```ts
/** true = ván không thể tiếp tục, phòng phải quay về sảnh. */
shouldAbort(state: S): boolean;
```

- Monopoly: `state.phase === 'turn_order' && state.players.length < 2`
- No Thanks!: số người còn lại `< 2`
- Skull: số người chưa bị loại `< 2`

## A6. Module Monopoly

File mới: `backend/src/platform/games/monopoly/module.ts` — **lớp adapter mỏng, không chứa
luật**. Toàn bộ luật vẫn ở `game/gameEngine.ts` và `game/engine/*` (không đụng vào).

```ts
export const monopolyModule: GameModule<GameState> = {
  id: 'monopoly',
  displayName: 'Cờ Tỷ Phú',
  description: 'Mua đất, xây nhà, làm phá sản đối thủ.',
  minPlayers: 2,
  maxPlayers: 6,
  init: (roomCode, players, settings) => initializeGame(roomCode, players as Player[], settings),
  handleAction,          // xem bảng A6.1
  viewFor: (state) => state,     // Monopoly công khai toàn bộ
  isFinished: (state) => !!state.winnerId,
  onPlayerLeave,         // xem A6.2
  relinkPlayer,          // xem A6.3
  timerSeconds,          // xem A6.4
  onTimeout,             // xem A6.4
};
```

### A6.1 Bảng ánh xạ 20 hành động

Cột "Guard" phải **giữ nguyên từng chữ** thông báo lỗi hiện có, kể cả các chỗ không nhất quán.

| `action.type` | Guard | Gọi | Ghi chú |
|---|---|---|---|
| `roll_turn_order` | *(không có)* | `rollForTurnOrder(gs, playerId)` | Trả `{ok, error, events}`; push từng dòng `events` vào log |
| `roll_dice` | active, lỗi `Không phải lượt chơi của bạn!` | `rollDiceAndMove(gs)` | |
| `buy_property` | active + `currentActionRequired === 'buy_or_pass'`, lỗi `Bạn không thể thực hiện hành động này lúc này!` | `buyProperty(gs)` | |
| `build_house` | active, lỗi **`Chỉ người đang thực hiện lượt mới được xây nhà!`** | `buildHouse(gs, tileId)` | Trả `ok`; `!ok` → lỗi |
| `take_flight` | active, lỗi `Không phải lượt chơi của bạn!` | `takeFlight(gs, tileId)` | Trả `ok` |
| `skip_flight` | active — **im lặng, KHÔNG gửi lỗi** | `skipFlight(gs)` | |
| `upgrade_hotel` | active, lỗi `Không phải lượt chơi của bạn!` | `upgradeHotel(gs)` | |
| `pass_upgrade_hotel` | active — **im lặng** | *(inline)* đặt `currentActionRequired='none'`, `activeModal=null`, `modalPayload=null`, `pushLog` | Không có hàm engine tương ứng |
| `go_choose_bonus` | active, lỗi `Không phải lượt chơi của bạn!` | `handleGoBonus(gs, choiceType, tileId)` | |
| `end_turn` | active, lỗi `Không phải lượt chơi của bạn!` | `endTurn(gs)` | |
| `confirm_landing` | active, lỗi `Không phải lượt chơi của bạn!` | `confirmLanding(gs)` | |
| `declare_bankruptcy` | active + `currentActionRequired === 'bankruptcy_decision'`, lỗi `Bạn chưa rơi vào trạng thái phá sản nợ nần!` | `declareBankruptcy(gs)` | |
| `sell_house` | active, lỗi `Không phải lượt chơi của bạn!` | `sellHouse(gs, tileId)` | Trả `ok` |
| `mortgage_tile` | ⇡ | `mortgageTile(gs, tileId)` | Trả `ok` |
| `unmortgage_tile` | ⇡ | `unmortgageTile(gs, tileId)` | Trả `ok` |
| `sell_deed` | ⇡ | `sellDeedTile(gs, tileId)` | Trả `ok` |
| `jail_action` | ⇡ | `leaveJail(gs, method)` | |
| `settle_funds` | ⇡ | `settleRaisedFunds(gs)` | |
| `decline_buy` | active + `currentActionRequired === 'buy_or_pass'`, lỗi `Không có tài sản nào để từ chối lúc này.` | `passBuy(gs)` | |
| `finish_build` | ⇡ active | `finishBuild(gs)` | |

"active" = `gs.players[gs.activePlayerIndex].id === playerId`.
Hành động lạ → `{ ok: false, error: 'Hành động không hợp lệ.' }`.

### A6.2 `onPlayerLeave`

Bê nguyên logic hiện có ở `gameManager.leaveRoom` dòng 172–200:
- `phase === 'turn_order'` → `removeFromTurnOrder(state, playerId)`, **không** tuyên bố phá sản.
- ngược lại, nếu người đó chưa phá sản → đặt `activePlayerIndex` về người đó rồi
  `declareBankruptcy(state)`.

### A6.3 `relinkPlayer`

Bê nguyên phần Monopoly ở `gameManager.relinkPlayer` dòng 135–143: đổi id trong
`gs.players`, `gs.tiles[].ownerId`, `gs.pendingPayment.{fromPlayerId,toPlayerId}`.

### A6.4 Đồng hồ lượt

- `timerSeconds(state)`: trả `null` nếu `state.phase !== 'playing'` hoặc `state.winnerId`;
  ngược lại trả `state.settings.houseRules.turnTimerSec`.
- `onTimeout(state)`: bê nguyên thân `setTimeout` hiện có ở `index.ts` dòng 82–98
  (tự tung nếu trạng thái đơn giản, rồi `endTurn`, bọc `try/catch`).

`armTurnTimer` trong `index.ts` trở thành generic: hỏi module qua 2 hook trên. No Thanks! và
Skull trả `null` ở `timerSeconds` → không có đồng hồ (xem §D "Không làm").

## A7. Frontend

### A7.1 Tách `useSocket.ts`

| File | Vai trò |
|---|---|
| `hooks/useRoom.ts` *(mới)* | Kết nối, `playerId`, `roomCode`, `players`, `hostId`, `chats`, `roomSettings`, `errorMsg`, reconnect bằng token, `gameId`, `gameView`, `sendAction(type, payload)`. **Game-agnostic.** |
| `hooks/useSocket.ts` *(giữ tên, viết lại ruột)* | Bọc `useRoom`, **giữ nguyên toàn bộ API đang xuất** (`rollDice`, `buyProperty`, `buildHouse`, …). Mỗi hàm giờ gọi `sendAction('roll_dice')` thay vì `emit('roll_dice')`. |

Nhờ giữ nguyên API xuất, **`App.tsx` và `Board.tsx` không phải sửa phần Monopoly**.

Âm thanh Monopoly (phân tích `lastLog` ở `useSocket.ts` dòng 104–119) chỉ chạy khi
`gameId === 'monopoly'`.

### A7.2 Rẽ nhánh theo game

`App.tsx` thêm **đúng một** khối ở đầu, trước nhánh `turn_order` hiện có:

```tsx
if (gameStarted && gameId && gameId !== 'monopoly') {
  return <MiniGameScreen gameId={gameId} ... />;
}
```

### A7.3 File frontend mới

```
frontend/src/games/
  types.ts                    — kiểu view dùng chung
  registry.tsx                — GameId -> React component
  nothanks/NoThanksView.tsx
  nothanks/types.ts
  skull/SkullView.tsx
  skull/types.ts
frontend/src/components/MiniGameScreen.tsx    — khung chung: header + PlayerList + Chat + <View/>
frontend/src/components/lobby/GamePicker.tsx  — chủ phòng chọn game
```

`MiniGameScreen` dùng lại `ChatPanel`, `HelpButton`, nút tắt tiếng, nút Thoát của `App.tsx`.

**Không dùng 3D (`react-three-fiber`) cho hai game mới** — DOM + Tailwind là đủ, và giữ
bundle nhẹ. `Dice3D` vẫn lazy-load riêng cho Monopoly như hiện tại.

### A7.4 Sảnh chọn game

`GameLobby.tsx` thêm `GamePicker`: lưới thẻ game, chỉ chủ phòng bấm được, gọi
`updateRoomSettings({ gameId })`. Hiển thị `displayName`, `description`, `minPlayers–maxPlayers`.
Khi số người hiện tại nằm ngoài khoảng của game đang chọn → hiện cảnh báo và **khoá nút Bắt Đầu**.

Cấu hình house-rules Cờ Tỷ Phú chỉ hiện khi `gameId === 'monopoly'`.

---

# PHẦN B — No Thanks! (Không, Cảm Ơn!)

**2–6 người.** Luật gốc yêu cầu 3+; ta nới xuống 2 để thử bằng 2 tab cho nhanh.

## B1. Luật

1. Bộ bài số **3 … 35** (33 lá). Xáo, **bỏ ra 9 lá** không ai xem → còn **24 lá** vào ván.
2. Chip khởi đầu: **2–5 người → 11 chip**; **6 người → 9 chip**.
3. Lật lá trên cùng ra giữa bàn. Người đến lượt chọn:
   - **`take`** — lấy lá đó vào bộ của mình, **cộng toàn bộ chip đang nằm trên lá** vào chip
     của mình. Sau đó lật lá mới và **người đó vẫn giữ lượt**.
   - **`pass`** — bỏ **1 chip** của mình lên lá, chuyển lượt sang người kế.
4. **Hết chip thì bắt buộc `take`** (hành động `pass` bị từ chối).
5. Hết bài (lá cuối bị lấy) → ván kết thúc, tính điểm.
6. Điểm mỗi người = **tổng các lá "đầu dãy"** − **số chip còn lại**.
   "Đầu dãy": sắp xếp tăng dần, mỗi dãy số liên tiếp chỉ tính lá **nhỏ nhất**.
   Ví dụ bộ `{5, 6, 7, 12, 20, 21}` → tính `5 + 12 + 20 = 37`.
7. **Điểm thấp nhất thắng.** Bằng điểm → **cùng thắng** (nhiều người thắng).

## B2. State

`backend/src/platform/games/nothanks/types.ts`

```ts
export interface NoThanksPlayer {
  id: string;
  name: string;
  color: string;
  chips: number;
  cards: number[];      // luôn giữ sắp xếp tăng dần
  score: number;        // chỉ có nghĩa khi finished
}

export interface NoThanksState extends BaseGameState {
  roomCode: string;
  players: NoThanksPlayer[];
  deck: number[];             // các lá CHƯA lật, lá kế tiếp ở cuối mảng (pop)
  currentCard: number | null; // lá đang trên bàn; null khi đã hết bài
  chipsOnCard: number;
  activePlayerIndex: number;
  finished: boolean;
  winnerIds: string[];
  logs: string[];
}
```

## B3. Hành động

| `action.type` | Guard | Hiệu ứng |
|---|---|---|
| `take` | đúng lượt; `currentCard !== null`; chưa `finished` | `cards.push(currentCard)` + sort; `chips += chipsOnCard`; `chipsOnCard = 0`; lật lá kế (`deck.pop()`); **giữ nguyên `activePlayerIndex`**; nếu deck rỗng → `currentCard = null`, kết thúc ván |
| `pass` | đúng lượt; `chips >= 1`; `currentCard !== null`; chưa `finished` | `chips -= 1`; `chipsOnCard += 1`; `activePlayerIndex = (idx + 1) % players.length` |

Lỗi:
- Không phải lượt → `Không phải lượt của bạn!`
- `pass` khi hết chip → `Bạn hết chip rồi — bắt buộc phải lấy lá này!`
- Ván đã kết thúc → `Ván đã kết thúc.`

## B4. `viewFor`

Trả nguyên `state` (không có gì bí mật). **Trừ `deck`** — phải thay bằng `deckCount: number`,
nếu không người chơi mở DevTools là thấy hết bài còn lại.

```ts
viewFor: (s) => ({ ...s, deck: undefined, deckCount: s.deck.length })
```

## B5. Hàm thuần cần test

`backend/src/platform/games/nothanks/rules.ts`

```ts
export function buildDeck(rng: () => number): number[];   // 33 lá, xáo, bỏ 9 → trả 24
export function startingChips(playerCount: number): number;
export function scoreCards(cards: number[]): number;      // tổng lá đầu dãy
export function finalScore(cards: number[], chips: number): number;
export function decideWinners(players: NoThanksPlayer[]): string[];
```

## B6. Giao diện

`NoThanksView.tsx` — một màn hình, không modal:
- Giữa: lá bài đang lật (số to), bên dưới là chồng chip trên lá.
- Dưới lá: 2 nút **"Lấy lá này"** / **"Không, cảm ơn! (−1 chip)"**. Vô hiệu khi không phải lượt
  mình. Nút `pass` vô hiệu + đổi nhãn khi hết chip.
- Trái/phải: danh sách người chơi — tên, số chip, dãy lá của họ (hiện dạng chip số, tô sáng
  các lá nối liền nhau thành dãy để nhìn ra "đầu dãy").
- Góc: `deckCount` lá còn lại.
- Kết thúc: bảng điểm — điểm lá, trừ chip, tổng, xếp hạng; nút **Chơi lại** cho chủ phòng
  (dùng lại `restart_game` sẵn có).

---

# PHẦN C — Skull (Sọ & Hoa Hồng)

**2–6 người.** Luật gốc 3+; nới xuống 2 để dễ thử (2 người chơi được nhưng nhạt).

## C1. Luật

**Chuẩn bị ván:** mỗi người có **4 thẻ = 3 Hoa (`rose`) + 1 Sọ (`skull`)**, và `wins = 0`.

**Một vòng (round) gồm 3 pha:**

### Pha `placing_first` — đặt thẻ đầu, ĐỒNG THỜI
Mọi người còn thẻ phải đặt úp **1 thẻ** từ tay xuống chồng của mình. Không theo lượt.
Khi tất cả đã đặt → chuyển pha `placing`.

### Pha `placing` — theo lượt
Người đến lượt chọn:
- **`place`** — đặt thêm 1 thẻ úp lên chồng của mình, chuyển lượt.
- **`bid(n)`** — khai giá `n` (1 ≤ n ≤ tổng số thẻ trên bàn), chuyển sang pha `bidding`.

**Hết thẻ trên tay → bắt buộc `bid`** (nút `place` bị khoá).

### Pha `bidding`
Lần lượt (bỏ qua người đã pass và người đã bị loại):
- **`raise(n)`** với `n > currentBid`, tối đa = tổng thẻ trên bàn.
- **`pass`** — bỏ, không quay lại vòng đấu giá này.

Kết thúc đấu giá khi:
- `currentBid === tổng thẻ trên bàn` → người vừa khai thắng thầu **ngay**, hoặc
- chỉ còn **1 người chưa pass** → người đó thắng thầu.

### Pha `revealing`
Người thắng thầu lật thẻ, mỗi lần 1 thẻ **trên cùng** của một chồng:
- **Bắt buộc lật hết chồng của CHÍNH MÌNH trước.** Trong lúc đó không được chọn chồng khác.
- Sau đó `reveal(targetPlayerId)` để lật thẻ trên cùng chồng người khác.

Kết quả:
- **Lật trúng Sọ** → thất bại ngay. Người thắng thầu **mất 1 thẻ ngẫu nhiên** khỏi bộ 4 của
  mình (thẻ đó ra khỏi ván vĩnh viễn). Vòng kết thúc.
  > *Đơn giản hoá có chủ ý so với luật gốc*: luật gốc phân biệt Sọ của mình (tự chọn thẻ bỏ)
  > và Sọ của người khác (chủ Sọ chọn hộ, úp). Ở đây **luôn ngẫu nhiên** — ít bước UI hơn,
  > ít chỗ sai hơn, ảnh hưởng cân bằng không đáng kể.
- **Lật đủ `currentBid` thẻ Hoa** → thành công: `wins += 1`. Vòng kết thúc.

### Kết thúc vòng
Mọi thẻ trên bàn trở về tay chủ (trừ thẻ vừa bị mất). Người **hết sạch thẻ** bị **loại**
(`eliminated = true`). Vòng mới bắt đầu từ **người thắng thầu** nếu họ chưa bị loại, ngược lại
từ người còn sống kế tiếp.

### Kết thúc ván
- Có người đạt **`wins === 2`** → người đó thắng, **hoặc**
- chỉ còn **1 người chưa bị loại** → người đó thắng.

## C2. State

`backend/src/platform/games/skull/types.ts`

```ts
export type SkullCard = 'rose' | 'skull';
export type SkullPhase = 'placing_first' | 'placing' | 'bidding' | 'revealing' | 'round_end' | 'finished';

export interface SkullPlayer {
  id: string;
  name: string;
  color: string;
  hand: SkullCard[];        // thẻ chưa đặt, BÍ MẬT
  stack: SkullCard[];       // thẻ đã đặt úp; index 0 = đáy, cuối = trên cùng. BÍ MẬT
  revealed: SkullCard[];    // thẻ đã lật của vòng này, CÔNG KHAI
  wins: number;
  eliminated: boolean;
  hasPassed: boolean;       // đã pass trong pha bidding
  placedFirst: boolean;     // đã đặt thẻ ở pha placing_first
}

export interface SkullState extends BaseGameState {
  roomCode: string;
  players: SkullPlayer[];
  phase: SkullPhase;
  activePlayerIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  revealCount: number;              // số thẻ đã lật trong pha revealing
  mustRevealOwnStack: boolean;      // true khi người thắng thầu chưa lật hết chồng mình
  roundStarterIndex: number;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}
```

## C3. Hành động

| `action.type` | Pha | Guard | Hiệu ứng |
|---|---|---|---|
| `place_first` | `placing_first` | chưa `placedFirst`, còn thẻ trong `hand`, chưa bị loại. Tham số `card: 'rose'\|'skull'` | Rút 1 thẻ đúng loại từ `hand` → đẩy vào `stack`; `placedFirst = true`. Khi mọi người sống đều `placedFirst` → `phase = 'placing'`, lượt về `roundStarterIndex` |
| `place` | `placing` | đúng lượt; `hand.length > 0`. Tham số `card` | Đẩy thẻ vào `stack`; chuyển lượt sang người sống kế tiếp |
| `bid` | `placing` | đúng lượt; `1 ≤ n ≤ totalOnTable` | `currentBid = n`; `highestBidderId = playerId`; `phase = 'bidding'`; đặt `hasPassed = false` cho **mọi** người còn sống; chuyển lượt sang người sống kế tiếp. Nếu `n === totalOnTable` → sang `revealing` ngay |
| `raise` | `bidding` | đúng lượt; `n > currentBid`; `n ≤ totalOnTable`; chưa `hasPassed` | Cập nhật `currentBid`/`highestBidderId`. Nếu `n === totalOnTable` → sang `revealing` ngay |
| `pass` | `bidding` | đúng lượt; chưa `hasPassed`; **và `playerId !== highestBidderId`** (lỗi: `Bạn đang giữ giá cao nhất, không thể bỏ qua.`) | `hasPassed = true`. Nếu chỉ còn 1 người chưa pass → người đó là `highestBidderId`, sang `revealing` |
| `reveal` | `revealing` | phải là `highestBidderId`. Tham số `targetPlayerId` | Xem C4 |
| `next_round` | `round_end` | bất kỳ ai trong phòng | Dọn bàn, bắt đầu vòng mới |

Khi vào pha `revealing`: `revealCount = 0`, `mustRevealOwnStack = (stack của người thắng thầu còn thẻ)`.

## C4. Chi tiết `reveal`

```
1. Nếu mustRevealOwnStack và targetPlayerId !== highestBidderId
     → lỗi 'Bạn phải lật hết chồng của mình trước!'
2. target = players[targetPlayerId]; nếu target.stack rỗng → lỗi 'Chồng này không còn thẻ.'
3. card = target.stack.pop();  target.revealed.push(card);  revealCount++
4. Nếu card === 'skull':
     - bỏ 1 thẻ NGẪU NHIÊN khỏi bộ 4 của người thắng thầu
       (bộ 4 = hand + stack + revealed gộp lại; chọn ngẫu nhiên 1, xoá vĩnh viễn)
     - log, phase = 'round_end'
5. Ngược lại (rose):
     - nếu revealCount === currentBid → wins += 1; kiểm thắng ván; phase = 'round_end' (hoặc 'finished')
     - nếu targetPlayerId === highestBidderId và stack của họ đã rỗng
         → mustRevealOwnStack = false
```

## C5. `viewFor` — điểm mấu chốt của cả spec

```ts
viewFor(state, viewerId) {
  return {
    ...state,
    players: state.players.map((p) => ({
      ...p,
      // Thẻ trên tay: chỉ chủ nhân biết loại; người khác chỉ biết SỐ LƯỢNG.
      hand: p.id === viewerId ? p.hand : [],
      handCount: p.hand.length,
      // Thẻ đã đặt úp: chỉ chủ nhân biết loại; người khác chỉ biết SỐ LƯỢNG.
      stack: p.id === viewerId ? p.stack : [],
      stackCount: p.stack.length,
      // Thẻ đã lật: ai cũng thấy.
      revealed: p.revealed,
    })),
  };
}
```

**Bắt buộc có test khẳng định:** với `viewerId !== p.id`, chuỗi JSON của view **không chứa**
`'skull'` ở bất kỳ đâu trong `hand`/`stack` của người khác. Đây là test chống rò rỉ thông tin —
nếu thiếu, cả game Skull vô nghĩa.

## C6. Hàm thuần cần test

`backend/src/platform/games/skull/rules.ts`

```ts
export function totalOnTable(state: SkullState): number;
export function alivePlayers(state: SkullState): SkullPlayer[];
export function nextAliveIndex(state: SkullState, from: number): number;
export function nextBidderIndex(state: SkullState, from: number): number;  // bỏ qua hasPassed
export function cardCount(p: SkullPlayer): number;                          // hand+stack+revealed
export function loseRandomCard(p: SkullPlayer, rng: () => number): SkullCard;
export function checkGameOver(state: SkullState): string[] | null;
```

## C7. Giao diện

`SkullView.tsx`:
- Mỗi người chơi là một "thảm" (mat): tên, `wins` (2 chấm tròn), chồng thẻ úp
  (`stackCount` thẻ chồng lên nhau), thẻ đã lật hiện mặt thật (🌹 / 💀).
- Thảm của mình: hiện **tay bài thật** với nút chọn 🌹/💀 khi đặt.
- Thanh dưới đổi theo pha:
  - `placing_first`: "Chọn 1 thẻ đặt úp" + 2 nút 🌹/💀 + trạng thái "3/5 người đã đặt".
  - `placing`: nút **Đặt thẻ** / **Bắt đầu đấu giá** (kèm ô nhập số, min 1, max = tổng thẻ trên bàn).
  - `bidding`: giá hiện tại + ai đang giữ giá + nút **Nâng giá** / **Bỏ qua**.
  - `revealing`: thông báo "Lật x/n" + hướng dẫn "phải lật hết chồng của mình trước";
    thảm nào bấm được thì sáng lên.
  - `round_end`: kết quả vòng + nút **Vòng tiếp theo**.

---

# PHẦN D — Không làm (YAGNI)

Ghi rõ để không ai tự ý thêm:

- **Không** làm đồng hồ lượt cho No Thanks!/Skull ở đợt này (`timerSeconds` trả `null`).
- **Không** làm 3D cho hai game mới.
- **Không** làm khán giả (spectator), xếp hạng nhiều ván, hay lưu database.
- **Không** làm bot/AI.
- **Không** đổi luật hay giao diện Cờ Tỷ Phú. Hành vi phải **giống hệt** trước refactor.
- **Không** viết lại `Board.tsx`, `Cell.tsx`, hay bất kỳ component Monopoly nào.

---

# PHẦN E — Kiểm thử

## E1. Cổng chất lượng (chạy sau MỖI phiên, không có ngoại lệ)

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build && npm test
```

Điều kiện đạt: backend **≥ 191 test xanh**, `tsc` không lỗi, `vite build` exit 0.

## E2. Test mới bắt buộc

| File | Nội dung |
|---|---|
| `backend/test/platform.registry.test.ts` | Mỗi module có id đúng, `min ≤ max`, registry trả đúng module, id lạ thì ném lỗi |
| `backend/test/monopoly.module.test.ts` | **Quan trọng nhất.** Cho đủ 20 `action.type`: (a) sai lượt → `ok:false` + đúng câu lỗi; (b) đúng lượt → `ok:true` và state đổi giống hệt gọi thẳng `gameEngine`; (c) type lạ → `ok:false` |
| `backend/test/nothanks.rules.test.ts` | `buildDeck` (đúng 24 lá, mọi lá trong 3..35, không trùng), `startingChips`, `scoreCards` (dãy liên tiếp), `decideWinners` (kể cả hoà) |
| `backend/test/nothanks.engine.test.ts` | `take` giữ lượt + gom chip; `pass` trừ chip + chuyển lượt; hết chip không `pass` được; hết bài → `finished` + tính điểm |
| `backend/test/skull.bidding.test.ts` | `place_first` đồng thời; `place`/`bid`; `raise`/`pass`; chạm trần → thắng thầu ngay; còn 1 người → thắng thầu |
| `backend/test/skull.reveal.test.ts` | Bắt lật chồng mình trước; trúng Sọ → mất 1 thẻ + `round_end`; đủ Hoa → `wins+1`; `wins===2` → `finished`; còn 1 người → `finished` |
| `backend/test/skull.viewFor.test.ts` | **Test chống rò rỉ**: view của người khác không lộ loại thẻ trong `hand`/`stack`; chính chủ thì thấy |

## E3. Kiểm thử tay (thủ công, sau phần A và mỗi game)

Sau **phần A**, bắt buộc chơi thật một ván Cờ Tỷ Phú 2 tab và xác nhận: tung xúc xắc, mua đất,
xây nhà, cầm cố, vào tù/ra tù, thẻ Cơ hội, sân bay, chat, F5 giữa ván (reconnect), thoát giữa ván.
**Nếu bất kỳ mục nào hỏng → dừng, sửa, không đi tiếp.**

---

# PHẦN F — Lộ trình 8 phiên

| # | Nội dung | Rủi ro | Chơi được? |
|---|---|---|---|
| 1 | `platform/types.ts`, `registry.ts`, `monopoly/module.ts` + test module. **Chưa nối vào `index.ts`.** | Thấp | Monopoly như cũ |
| 2 | Nối platform vào `index.ts` + `gameManager.ts`: xoá 20 handler, thêm `game_action`, `broadcastState` per-socket, `armTurnTimer` generic, `leaveRoom`/`relinkPlayer` qua hook | **Cao nhất** | Monopoly như cũ |
| 3 | Frontend: tách `useRoom.ts`, viết lại ruột `useSocket.ts`, `GamePicker` ở sảnh | Trung bình | Monopoly như cũ |
| 4 | Engine No Thanks! (`rules.ts` + `engine.ts` + `module.ts`) + test. Không đụng FE | Thấp | Chưa |
| 5 | `NoThanksView.tsx` + `MiniGameScreen.tsx` + đăng ký registry FE | Thấp | ✅ **No Thanks! chơi được** |
| 6 | Engine Skull phần A: `placing_first`, `placing`, `bidding` + test | Trung bình | Chưa |
| 7 | Engine Skull phần B: `revealing`, `round_end`, `finished`, `viewFor` + test | Trung bình | Chưa |
| 8 | `SkullView.tsx` + hồi quy toàn bộ + cập nhật `docs/PROGRESS.md`, `README.md` | Thấp | ✅ **Skull chơi được** |

**Phiên 2 là phiên nguy hiểm nhất** — nó động vào file 725 dòng không có test. Phải làm riêng,
xong là kiểm thử tay ngay theo E3.
