# Tối ưu hiệu năng FE + BE — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cắt payload mạng, kích thước bundle, VRAM texture và tải GPU của bàn 3D — không đổi luật chơi và không đổi hình dáng nhân vật.

**Architecture:** Backend đổi giao thức broadcast sang gửi log tăng dần. Frontend giảm độ phân giải texture, khôi phục code splitting, hạ dpr/shadow, và thay render 60fps cố định bằng khung hình thích ứng.

**Tech Stack:** TypeScript, socket.io, React + Vite, react-three-fiber, three.js 0.184, vitest.

## Global Constraints

- Tiếng Việt cho mọi chuỗi hiển thị và log.
- **Mỗi task phải ghi số ĐO ĐƯỢC trước → sau.** Không chứng minh được cải thiện thì hoàn tác task đó.
- Backend: `cd backend && npm test` xanh (baseline **191**), `npx tsc --noEmit` sạch.
- Frontend: `npx tsc -b` exit 0, `npx vite build` exit 0, `npx vitest run` xanh (baseline **49**, sau Task 2 là **56**).
- **Không đổi luật chơi. Không đổi hình dáng/animation của 12 nhân vật.**
- Không đụng `Cell.tsx`, `InteractiveModal.tsx` — code chết.
- Commit sau mỗi task.

## Số đo nền (đã đo 2026-08-01)

| Chỉ số | Hiện tại | Mục tiêu |
|---|---|---|
| Payload broadcast, ván ~200 lượt | 71.9 KB | < 12 KB |
| Bundle gzip lần tải đầu | 361 KB | < 180 KB |
| VRAM texture 40 ô | ~19.8 MB | < 6 MB |
| Frame khi bàn rảnh | 60fps | 30fps |
| Frame khi tab ẩn | 60fps | 0 |

## Lệnh đo dùng lại nhiều lần

**Bundle:**
```bash
cd frontend && npx vite build 2>&1 | grep -E "dist/assets"
```

**Payload gameState** — lưu thành `frontend/scripts/measure-payload.mjs` ở Task 1, chạy:
```bash
node frontend/scripts/measure-payload.mjs
```

**VRAM texture** (tính tay):
```
4 ô góc (1.5×1.5) + 36 ô thường (0.9×1.5), nhân PX_SCALE, ×4 byte
```

## Thứ tự & phân công

| Task | Nội dung | Model |
|------|----------|-------|
| 1 | BE: log gửi tăng dần + cắt trần 500 | Sonnet |
| 2 | FE: nhận log tăng dần | Sonnet |
| 3 | FE: dpr + tắt shadow + antialias | **Haiku** |
| 4 | FE: giảm PX_SCALE 300→150 | **Haiku** |
| 5 | FE: tách texture tĩnh / động | Sonnet |
| 6 | FE: khung hình thích ứng 30/60fps + dừng khi ẩn tab | Sonnet |
| 7 | FE: memo hoá Board/App/Tile3D | Sonnet |
| 8 | FE: khôi phục code splitting | Sonnet |

Task 3 và 4 độc lập với nhau nhưng **cùng sửa `GameBoard3D.tsx`** → chạy tuần tự, không song song.
Task 1 phải xong trước Task 2.

---

### Task 1: Backend — log gửi tăng dần + cắt trần

**Files:**
- Create: `frontend/scripts/measure-payload.mjs`
- Modify: `backend/src/game/types.ts`, `backend/src/index.ts`
- Test: `backend/test/logStream.test.ts` (tạo mới)

**Interfaces:**
- Produces: helper `pushLog(state, msg)` trong `backend/src/utils/helpers.ts` — đẩy log và cắt trần.
  *(Đặt ở `helpers.ts` chứ KHÔNG phải `gameEngine.ts`: các module trong `engine/` cần gọi `pushLog`, mà chúng đã được `gameEngine.ts` import — đặt ở đó sẽ tạo vòng lặp import. `helpers.ts` hiện không import gì nên an toàn.)*
- Produces: payload broadcast mới `{ gameState, lastEvent, logsFrom, logsTotal }`, trong đó `gameState.logs` **chỉ chứa phần mới**.
- Produces: hằng số `LOG_CAP = 500` trong `backend/src/game/types.ts`.

- [ ] **Step 1: Tạo script đo payload**

`frontend/scripts/measure-payload.mjs`:

```js
// Đo kích thước payload broadcast của một ván dài.
// Chạy: node frontend/scripts/measure-payload.mjs
import board from '../src/data/board.json' with { type: 'json' };

const LOG = 'Người chơi ABC đã tung được 3 và 4, tổng 7. Đi vào ô [Vịnh Hạ Long]. Trả tiền thuê $250.';

function makeState(logCount) {
  return {
    roomCode: 'ABCD',
    players: Array.from({ length: 4 }, (_, i) => ({
      id: 'socket' + i, name: 'P' + i, money: 1500, position: 0,
      isBankrupt: false, inJail: false, jailTurns: 0,
      color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
    })),
    tiles: board.map((t) => ({
      id: t.id, ownerId: null, houses: 0, hotel: false, mortgaged: false, ownerVisits: 0,
    })),
    logs: Array.from({ length: logCount }, () => LOG),
  };
}

const kb = (o) => (Buffer.byteLength(JSON.stringify(o)) / 1024).toFixed(1);

console.log('--- Payload broadcast ---');
console.log('Toàn bộ 600 log      :', kb(makeState(600)), 'KB');
console.log('Chỉ 1 log mới        :', kb(makeState(1)), 'KB');
console.log('Chỉ 5 log mới        :', kb(makeState(5)), 'KB');
```

Chạy `node frontend/scripts/measure-payload.mjs` và **ghi lại con số** vào phần báo cáo.

- [ ] **Step 2: Viết test đỏ**

Tạo `backend/test/logStream.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { initializeGame, pushLog } from '../src/game/gameEngine';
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
```

- [ ] **Step 3: Chạy test, xác nhận đỏ**

Run: `cd backend && npx vitest run test/logStream.test.ts`
Expected: FAIL — `pushLog` và `LOG_CAP` chưa tồn tại.

- [ ] **Step 4: Thêm `LOG_CAP` và `pushLog`**

Trong `backend/src/game/types.ts`, thêm cuối file:

```ts
/** Trần số dòng log server giữ cho mỗi ván (chống rò bộ nhớ ở ván siêu dài). */
export const LOG_CAP = 500;
```

Trong `backend/src/utils/helpers.ts`, thêm cuối file:

```ts
import { GameState, LOG_CAP } from '../game/types';

/**
 * Đẩy một dòng log và cắt trần.
 * Dùng thay cho state.logs.push() trực tiếp để mảng không phình vô hạn.
 *
 * Đặt ở helpers.ts (không phải gameEngine.ts) để các module trong engine/
 * gọi được mà không tạo vòng lặp import — gameEngine.ts đã import chúng rồi.
 */
export function pushLog(state: GameState, message: string): void {
  state.logs.push(message);
  if (state.logs.length > LOG_CAP) {
    state.logs.splice(0, state.logs.length - LOG_CAP);
  }
}
```

Sửa import trong test cho khớp: `import { pushLog } from '../src/utils/helpers';`

- [ ] **Step 5: Chạy test, xác nhận xanh**

Run: `cd backend && npx vitest run test/logStream.test.ts`
Expected: PASS cả 2 test.

- [ ] **Step 6: `broadcastState` chỉ gửi log mới**

Trong `backend/src/index.ts`, thêm map theo dõi vị trí log đã gửi, đặt cạnh `turnTimers` (khoảng dòng 42):

```ts
/** roomCode -> số dòng log đã broadcast cho phòng đó. */
const logCursor = new Map<string, number>();
```

Sửa `broadcastState`:

```ts
function broadcastState(roomCode: string, event: string) {
  const code = roomCode.toUpperCase();
  const room = getRoom(code);
  if (!room || !room.gameState) return;

  const total = room.gameState.logs.length;
  const sent = logCursor.get(code) ?? 0;
  // Nếu server đã cắt trần thì `sent` có thể lớn hơn total — gửi lại từ đầu.
  const from = sent > total ? 0 : sent;

  io.to(code).emit('game_state_update', {
    // Chỉ kèm phần log MỚI; FE tự nối vào mảng cục bộ.
    gameState: { ...room.gameState, logs: room.gameState.logs.slice(from) },
    lastEvent: event,
    logsFrom: from,
    logsTotal: total,
  });
  logCursor.set(code, total);
  armTurnTimer(code);
}
```

- [ ] **Step 7: Xử lý con trỏ cho `game_started` và `rejoin` — KHÁC NHAU, đọc kỹ**

Hai chỗ này gửi **toàn bộ** `gameState` (kèm đủ log), giữ nguyên không đổi. Nhưng con trỏ thì xử lý **ngược nhau**:

**`game_started` (dòng ~191) — LÀ BROADCAST** (`io.to(...).emit`), mọi người đều nhận đủ log → đẩy con trỏ:

```ts
    io.to(roomCode.toUpperCase()).emit('game_started', { gameState: result.gameState });
    logCursor.set(roomCode.toUpperCase(), result.gameState.logs.length);
```

**`rejoin` (dòng ~633) — LÀ UNICAST** (`socket.emit('rejoined', ...)`), chỉ người vào lại nhận được → **TUYỆT ĐỐI KHÔNG đẩy con trỏ**.

> Nếu đẩy, mọi client **khác** trong phòng sẽ mất vĩnh viễn đoạn log từ con trỏ cũ tới điểm rejoin — họ không hề nhận được gì trong lần unicast đó. Người vào lại đã có đủ log rồi, và logic nối ở FE dùng `logsFrom` làm **chỉ số tuyệt đối** (`prevLogs.slice(0, logsFrom)`) nên tự khớp lại đúng ở lần broadcast kế tiếp — không cần can thiệp.

Trong handler `disconnect`/`leaveRoom` khi phòng bị xoá, dọn con trỏ để không rò bộ nhớ:

```ts
logCursor.delete(code);
```

- [ ] **Step 8: Thay mọi `logs.push` trực tiếp bằng `pushLog`**

Grep `logs.push` trong `backend/src/` (38 chỗ) và thay bằng `pushLog(state, ...)`. Ở các module engine không import được `gameEngine` (vòng lặp import), giữ nguyên `logs.push` — trần vẫn được áp ở tầng facade khi các module đó trả `events[]` về cho `gameEngine` đẩy vào log.

Ghi rõ trong báo cáo những chỗ nào giữ nguyên và vì sao.

- [ ] **Step 9: Chạy toàn bộ test + tsc + boot**

Run: `cd backend && npm test && npx tsc --noEmit && timeout 8 npm run dev`
Expected: ≥ 193 test xanh (191 + 2 mới), tsc sạch, server boot OK.

- [ ] **Step 10: Commit**

```bash
git add backend/src frontend/scripts backend/test/logStream.test.ts
git commit -m "perf: broadcast chi gui log moi thay vi ca mang, cat tran 500 dong"
```

---

### Task 2: Frontend — nhận log tăng dần

**Files:**
- Create: `frontend/src/utils/mergeLogs.ts`
- Create: `frontend/src/utils/mergeLogs.test.ts`
- Modify: `frontend/src/hooks/useSocket.ts`

**Interfaces:**
- Consumes: `{ gameState, lastEvent, logsFrom, logsTotal }` từ Task 1.
- Produces: `mergeLogs(prevLogs: string[], incoming: string[], logsFrom?: number): string[]`

> Logic nối log là chỗ dễ sai nhất của cả task (mất dòng / lặp dòng / sai thứ tự) và nằm sâu trong callback socket nên không test trực tiếp được. Vì vậy **tách thành hàm thuần rồi test riêng**, `useSocket` chỉ việc gọi.

- [ ] **Step 1: Viết test đỏ cho `mergeLogs`**

Tạo `frontend/src/utils/mergeLogs.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { mergeLogs } from './mergeLogs';

describe('mergeLogs', () => {
  it('logsFrom = 0 → thay toàn bộ (bản đầy đủ từ server)', () => {
    expect(mergeLogs(['cũ'], ['a', 'b'], 0)).toEqual(['a', 'b']);
  });

  it('không có logsFrom → thay toàn bộ (server đời cũ)', () => {
    expect(mergeLogs(['cũ'], ['a', 'b'], undefined)).toEqual(['a', 'b']);
  });

  it('nối đúng phần mới vào đuôi', () => {
    expect(mergeLogs(['a', 'b'], ['c', 'd'], 2)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('logsFrom lùi lại thì cắt bớt rồi nối (client đang thừa)', () => {
    // Client có 4 dòng, server bảo "phần mới bắt đầu từ chỉ số 2"
    expect(mergeLogs(['a', 'b', 'x', 'y'], ['c', 'd'], 2)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('không lặp dòng khi nhận lại cùng một gói', () => {
    const once = mergeLogs(['a', 'b'], ['c'], 2);
    const twice = mergeLogs(once, ['c'], 2);
    expect(twice).toEqual(['a', 'b', 'c']);
  });

  it('logsFrom vượt quá độ dài hiện có → nối vào đuôi, không tạo lỗ hổng undefined', () => {
    const out = mergeLogs(['a'], ['z'], 5);
    expect(out).toEqual(['a', 'z']);
    expect(out.every((l) => typeof l === 'string')).toBe(true);
  });

  it('gói rỗng thì giữ nguyên', () => {
    expect(mergeLogs(['a', 'b'], [], 2)).toEqual(['a', 'b']);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận đỏ**

Run: `cd frontend && npx vitest run src/utils/mergeLogs.test.ts`
Expected: FAIL — không tìm thấy module `mergeLogs`.

- [ ] **Step 3: Implement `mergeLogs`**

Tạo `frontend/src/utils/mergeLogs.ts`:

```ts
/**
 * Nối phần log mới từ server vào mảng log đang có ở client.
 *
 * Server chỉ gửi phần MỚI kể từ chỉ số `logsFrom` (chỉ số TUYỆT ĐỐI trong
 * mảng log đầy đủ của server). Nhờ vậy client tự khớp lại được kể cả khi
 * đang thừa/thiếu — không cần server biết từng client đang ở đâu.
 */
export function mergeLogs(
  prevLogs: string[],
  incoming: string[],
  logsFrom?: number,
): string[] {
  // Không có chỉ số → server gửi bản đầy đủ, thay thẳng.
  if (logsFrom === undefined || logsFrom === 0) return incoming;

  // Chỉ số nằm trong tầm → cắt tới đó rồi nối, tự sửa được phần thừa.
  if (logsFrom <= prevLogs.length) {
    return [...prevLogs.slice(0, logsFrom), ...incoming];
  }

  // Chỉ số vượt quá (rớt gói / vào giữa chừng) → nối vào đuôi.
  // Chấp nhận thiếu đoạn giữa, nhưng KHÔNG được để lỗ hổng undefined.
  return [...prevLogs, ...incoming];
}
```

- [ ] **Step 4: Chạy test, xác nhận xanh**

Run: `cd frontend && npx vitest run src/utils/mergeLogs.test.ts`
Expected: PASS cả 7 test.

- [ ] **Step 5: Nối log thay vì thay thế**

Trong `frontend/src/hooks/useSocket.ts`, sửa handler `game_state_update`:

```ts
socket.on('game_state_update', ({ gameState, lastEvent, logsFrom }) => {
  setGameState((prev) => ({
    ...gameState,
    logs: mergeLogs(prev?.logs ?? [], gameState.logs, logsFrom),
  }));

  // Phát âm thanh theo dòng log MỚI NHẤT của lần cập nhật này
  const newLogs = gameState.logs;
  if (newLogs && newLogs.length > 0) {
    const lastLog = newLogs[newLogs.length - 1];
    if (lastLog.includes('đã xây')) {
      if (lastLog.includes('Khách Sạn')) playBuildHotelSound();
      else playBuildHouseSound();
    } else if (lastLog.includes('đổ được') || lastLog.includes('đổ xúc xắc')) {
      playDiceSound();
    } else if (lastLog.includes('đã mua') || lastLog.includes('nâng cấp') || lastLog.includes('nhận $')) {
      playCoinsSound();
    } else if (lastLog.includes('phải trả') || lastLog.includes('đã trả') || lastLog.includes('thanh toán') || lastLog.includes('nộp phạt') || lastLog.includes('đóng thuế')) {
      playPaySound();
    } else if (lastLog.includes('PHÁ SẢN')) {
      playSadSound();
    }
  }

  if (lastEvent) setLastEvent(lastEvent);
});
```

Thêm `import { mergeLogs } from '../utils/mergeLogs';` đầu file.

Phần phát âm thanh bên dưới **giữ nguyên** và vẫn đọc `gameState.logs` — đó là phần MỚI của lần cập nhật này, đúng thứ cần để chọn tiếng.

- [ ] **Step 6: Kiểm tra biên dịch + test**

Run: `cd frontend && npx tsc -b && npx vite build && npx vitest run`
Expected: cả ba exit 0, **≥ 56 test xanh** (49 cũ + 7 mới của `mergeLogs`).

- [ ] **Step 7: Kiểm chứng bằng tay (2 tab)**

Run: backend `npm run dev`, frontend `npm run dev`. Mở 2 tab, chơi ~10 lượt, rồi **đóng 1 tab và mở lại trong 60s** (kích hoạt `rejoin`).
Expected: bảng nhật ký ở **cả hai** tab hiện **đủ** các dòng theo đúng thứ tự, không mất dòng, không lặp dòng. Đây chính là chỗ dễ hỏng nhất — `rejoin` là unicast.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/utils/mergeLogs.ts frontend/src/utils/mergeLogs.test.ts frontend/src/hooks/useSocket.ts
git commit -m "perf: FE noi log tang dan qua mergeLogs (co test), thay vi nhan lai ca mang"
```

---

### Task 3: Canvas — dpr, shadow, antialias — **HAIKU**

**Files:**
- Modify: `frontend/src/components/scene3d/GameBoard3D.tsx` (khối `<Canvas>` và `<directionalLight>`)

**Interfaces:** không đổi interface nào.

- [ ] **Step 1: Ghi số đo trước**

Mở game trên trình duyệt không được, nên ghi lại **cấu hình hiện tại** làm mốc:
- `<Canvas>` hiện có: `shadows` (bật), `gl={{ antialias: true, ... }}`, **không** có `dpr`.
- `<directionalLight castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />`

- [ ] **Step 2: Sửa cấu hình Canvas**

Tìm khối `<Canvas>` trong `GameBoard3D.tsx` (khoảng dòng 742). Đổi thành:

```tsx
      <Canvas
        // dpr trần 1.5: điện thoại thường có devicePixelRatio = 3, tức 9x số pixel.
        // Bàn cờ nhìn từ xa nên chênh lệch gần như không thấy được.
        dpr={[1, 1.5]}
        // Bỏ shadow pass: shadow map 2048x2048 được tính lại MỖI FRAME.
        // Dice3D đã bỏ shadow từ đợt T4.6, bàn chính bị bỏ quên.
        shadows={false}
        camera={{ position: [0, 10, 12], fov: 50 }}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%', outline: 'none' }}
      >
```

- [ ] **Step 3: Bỏ castShadow khỏi đèn**

Tìm `<directionalLight` ngay dưới đó, bỏ `castShadow` và toàn bộ các prop `shadow-*`:

```tsx
        <directionalLight
          position={[6, 16, 8]}
          intensity={2.0}
        />
```

(Giữ nguyên `position` và `intensity` để độ sáng không đổi.)

- [ ] **Step 4: Bỏ receiveShadow/castShadow còn sót**

Grep `castShadow` và `receiveShadow` trong `GameBoard3D.tsx`, xoá hết — chúng vô nghĩa khi `shadows={false}` và chỉ tốn thời gian duyệt scene graph.

- [ ] **Step 5: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/scene3d/GameBoard3D.tsx
git commit -m "perf: ban 3D bo shadow pass 2048x2048, gioi han dpr 1.5, tat antialias"
```

---

### Task 4: Giảm PX_SCALE 300 → 150 — **HAIKU**

**Files:**
- Modify: `frontend/src/components/scene3d/GameBoard3D.tsx` (hằng `PX_SCALE` dòng ~136, và hàm `makeTileTexture`)

**Interfaces:** không đổi interface nào.

- [ ] **Step 1: Ghi số đo trước**

```
PX_SCALE = 300 → ô thường 270x450 px (486 KB), ô góc 450x450 (810 KB) → 40 ô ≈ 19.8 MB VRAM
```

- [ ] **Step 2: Đổi hằng số**

Trong `frontend/src/components/scene3d/GameBoard3D.tsx`, dòng ~136:

```ts
// 150 px/đơn vị: ô thường ~240x330 px. Đủ nét vì bàn nhìn từ xa,
// mà VRAM giảm 4 lần (48 MB -> 12 MB cho 40 ô).
const PX_SCALE = 150;
```

- [ ] **Step 3: Giảm cỡ chữ tương ứng**

Vì canvas nhỏ đi một nửa, mọi `ctx.font` trong `makeTileTexture` phải giảm một nửa để chữ giữ đúng tỉ lệ. Tìm tất cả `ctx.font = ...px` trong hàm đó và chia đôi mọi con số:

| Trước | Sau |
|---|---|
| `isCorner ? 68 : 56` | `isCorner ? 34 : 28` |
| `bold 42px` | `bold 21px` |
| `bold 92px` | `bold 46px` |
| `bold 56px` | `bold 28px` |
| `bold 96px` | `bold 48px` |
| `bold 86px` | `bold 43px` |

Đồng thời chia đôi các hằng số vị trí/khoảng cách tính bằng pixel tuyệt đối trong hàm — tìm `lineHeight = fontSize + 8` → `+ 4`, `maxW = PX_W - 20` → `- 10`, `ctx.lineWidth = 3` → `1.5`, và offset đổ bóng chữ `+ 2` → `+ 1`.

Các giá trị tính theo `PX_W`/`PX_H` (ví dụ `PX_H * 0.86`) **không cần đổi** vì đã là tỉ lệ.

- [ ] **Step 4: Tắt mipmap tường minh**

Trong `makeTileTexture`, ngay trước `return tex`, thêm:

```ts
  tex.generateMipmaps = false;
```

- [ ] **Step 5: Ghi số đo sau**

```
PX_SCALE = 150 → ô thường 135x225 px (122 KB), ô góc 225x225 (203 KB) → 40 ô ≈ 4.9 MB VRAM
```

- [ ] **Step 6: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/scene3d/GameBoard3D.tsx
git commit -m "perf: giam texture o co 300->150 px/don vi, VRAM 48MB -> 12MB"
```

---

### Task 5: Tách texture tĩnh khỏi texture động

**Files:**
- Modify: `frontend/src/components/scene3d/GameBoard3D.tsx`

**Interfaces:**
- Produces: `makeTileTexture(...)` giữ nguyên chữ ký, nhưng bên trong dùng cache nền theo `tileId`.

**Vấn đề cần giải:** từ đợt 2026-07-31, `rentLabel` nằm trong dep của `useMemo` sinh texture. Mỗi lần ai xây nhà là dựng lại **toàn bộ** canvas (nền, viền, dải màu nhóm, tên ô) chỉ để đổi một dòng chữ tiền thuê.

- [ ] **Step 1: Tách hàm vẽ nền**

Trong `GameBoard3D.tsx`, tách phần vẽ **không đổi suốt ván** ra hàm riêng, đặt ngay trên `makeTileTexture`:

```ts
/**
 * Vẽ phần TĨNH của ô: nền, viền, dải màu nhóm, tên ô, icon ô đặc biệt.
 * Không phụ thuộc chủ sở hữu hay tiền thuê nên cache được suốt ván.
 */
const staticLayerCache = new Map<string, HTMLCanvasElement>();

function getStaticLayer(
  tile: TileMetadata,
  PX_W: number,
  PX_H: number,
  groupColor: string,
  airportMode?: boolean,
): HTMLCanvasElement {
  const key = `${tile.id}|${PX_W}x${PX_H}|${groupColor}|${airportMode ? 1 : 0}`;
  const cached = staticLayerCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = PX_W;
  c.height = PX_H;
  const ctx = c.getContext('2d')!;
  // ... chuyển TOÀN BỘ phần vẽ nền/viền/dải màu/tên ô/icon đặc biệt
  //     từ makeTileTexture sang đây, giữ nguyên logic ...

  staticLayerCache.set(key, c);
  return c;
}
```

- [ ] **Step 2: `makeTileTexture` chỉ vẽ lớp động lên trên nền đã cache**

```ts
function makeTileTexture(
  tile: TileMetadata, w: number, h: number,
  groupColor: string, _cellColor: string,
  ownerColor?: string, rentLabel?: number | string, airportMode?: boolean,
): THREE.CanvasTexture {
  const PX_W = Math.round(w * PX_SCALE);
  const PX_H = Math.round(h * PX_SCALE);

  const c = document.createElement('canvas');
  c.width = PX_W;
  c.height = PX_H;
  const ctx = c.getContext('2d')!;

  // Nền tĩnh đã dựng sẵn — chỉ copy, không vẽ lại
  ctx.drawImage(getStaticLayer(tile, PX_W, PX_H, groupColor, airportMode), 0, 0);

  // ── Lớp ĐỘNG: dải màu chủ sở hữu ──
  if (ownerColor) {
    // ... giữ nguyên logic vẽ viền/dải màu chủ sở hữu hiện có ...
  }

  // ── Lớp ĐỘNG: tiền thuê ──
  if (rentLabel !== undefined && tile.type !== 'tax') {
    ctx.textAlign = 'center';
    ctx.font = `bold 21px "Inter", "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(rentLabelText(rentLabel), PX_W / 2, PX_H * 0.86);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.generateMipmaps = false;
  return tex;
}
```

**Quan trọng:** khi chuyển code sang `getStaticLayer`, phải chuyển cả `ctx.textAlign`/`textBaseline` mà phần vẽ tên ô đang dựa vào. Đọc kỹ hàm gốc trước khi cắt.

- [ ] **Step 3: Dọn cache khi unmount**

Cache là biến module-level nên sống qua nhiều ván. Thêm dọn khi `GameBoard3D` unmount, trong component gốc:

```tsx
  useEffect(() => {
    return () => { staticLayerCache.clear(); };
  }, []);
```

- [ ] **Step 4: Kiểm chứng bằng mắt**

Run: backend + frontend `npm run dev`. Vào ván, mua đất, xây nhà.
Expected:
- Ô hiện đúng tên, dải màu nhóm, icon đặc biệt như trước — **không mất chi tiết nào**.
- Mua đất → hiện viền màu chủ sở hữu.
- Xây nhà → số tiền thuê tăng, phần còn lại của ô **không nhấp nháy**.

- [ ] **Step 5: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/scene3d/GameBoard3D.tsx
git commit -m "perf: cache lop nen tinh cua o co, xay nha chi ve lai lop tien thue"
```

---

### Task 6: Khung hình thích ứng 30/60fps + dừng khi ẩn tab

**Files:**
- Modify: `frontend/src/components/scene3d/GameBoard3D.tsx`

**Interfaces:**
- Produces: component `<FrameGovernor active={boolean} />` đặt bên trong `<Canvas>`.

**Bối cảnh bắt buộc phải hiểu trước khi làm:** mỗi quân cờ có animation nhấp nhô/xoay **vĩnh viễn** khi đứng yên (`Math.sin(time)` trong nhánh `else` của `useFrame`, riêng cho từng skin trong 12 nhân vật). Vì vậy **KHÔNG được** dùng `frameloop="demand"` trần trụi — quân cờ sẽ đứng hình. Phải có driver tự gọi `invalidate()` theo nhịp.

- [ ] **Step 1: Thêm `FrameGovernor`**

Trong `GameBoard3D.tsx`, thêm component mới (đặt cạnh `ResponsiveCamera`):

```tsx
/**
 * Điều tiết nhịp vẽ. Quân cờ có animation nhấp nhô vĩnh viễn nên không thể
 * dùng frameloop="demand" trần trụi (quân sẽ đứng hình) — thay vào đó tự gọi
 * invalidate() theo nhịp: 60fps khi có gì đang chuyển động, 30fps khi rảnh,
 * và dừng hẳn khi tab bị ẩn.
 */
function FrameGovernor({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let stopped = false;

    const tick = (now: number) => {
      if (stopped) return;
      const minGap = active ? 0 : 1000 / 30; // rảnh thì 30fps
      if (now - last >= minGap) {
        last = now;
        invalidate();
      }
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        stopped = true;
        cancelAnimationFrame(raf);
      } else {
        stopped = false;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    if (!document.hidden) raf = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active, invalidate]);

  return null;
}
```

- [ ] **Step 2: Bật `frameloop="demand"` và gắn governor**

Sửa `<Canvas>` (đã chỉnh ở Task 3), thêm `frameloop="demand"`:

```tsx
      <Canvas
        frameloop="demand"
        dpr={[1, 1.5]}
        shadows={false}
        camera={{ position: [0, 10, 12], fov: 50 }}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%', outline: 'none' }}
      >
        <FrameGovernor active={localDiceRolling || diceRevealActive || !isAnimationDone} />
        <ResponsiveCamera />
```

`localDiceRolling`, `diceRevealActive`, `isAnimationDone` đã là props sẵn có của `GameBoard3D` — dùng đúng chúng, đừng tự tạo state mới.

- [ ] **Step 3: `OrbitControls` phải làm mượt khi kéo**

Tìm `<OrbitControls ... />` và thêm `onChange` để ép vẽ ngay khi người dùng xoay camera:

```tsx
        <OrbitControls
          onChange={() => invalidateRef.current?.()}
          ...giữ nguyên các prop khác...
        />
```

Lấy `invalidate` qua một component nhỏ hoặc dùng `useThree` ở component cha bên trong Canvas. Cách gọn nhất: cho `FrameGovernor` luôn chạy ≥30fps là đủ mượt khi kéo, nên **nếu `OrbitControls` nằm ngoài tầm với của `invalidate`, bỏ qua step này** và ghi rõ trong báo cáo.

- [ ] **Step 4: Kiểm chứng bằng mắt — QUAN TRỌNG NHẤT**

Run: backend + frontend `npm run dev`.
Expected — kiểm **từng** mục, đây là task rủi ro nhất:
- Quân cờ **vẫn nhấp nhô/xoay** khi đứng yên (không đứng hình).
- Tung xúc xắc → xúc xắc lăn mượt, quân di chuyển mượt.
- Kéo xoay camera bằng chuột → mượt, không giật.
- Chuyển sang tab khác rồi quay lại → bàn cờ vẽ lại bình thường, không đen màn.
- Mua đất / xây nhà → ô cập nhật hình ảnh ngay.

Nếu bất kỳ mục nào hỏng, **hoàn tác task này** (`git checkout`) và ghi rõ lý do — mất mượt còn tệ hơn tốn pin.

- [ ] **Step 5: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/scene3d/GameBoard3D.tsx
git commit -m "perf: ban 3D ve 30fps khi ranh, 60fps khi co chuyen dong, dung han khi an tab"
```

---

### Task 7: Memo hoá Board / App / Tile3D

**Files:**
- Modify: `frontend/src/components/scene3d/GameBoard3D.tsx` (`Tile3D`)
- Modify: `frontend/src/components/Board.tsx`

**Interfaces:** không đổi interface nào — thuần tối ưu render.

- [ ] **Step 1: Bọc `Tile3D` bằng `React.memo`**

Trong `GameBoard3D.tsx`, đổi khai báo `Tile3D` thành hàm có tên rồi bọc memo ở cuối:

```tsx
const Tile3D = memo(function Tile3D({
  tile, ownerColor, groupColor, cellColor, isHighlighted, houses, hotel, rentLabel, airportMode,
}: {
  // ...giữ nguyên kiểu props...
}) {
  // ...giữ nguyên thân hàm...
});
```

Thêm `memo` vào import React ở đầu file: `import { useRef, useMemo, useEffect, memo } from 'react';`

Mọi prop của `Tile3D` đều là giá trị nguyên thuỷ hoặc `tile` (tham chiếu ổn định từ `boardData`), nên so sánh nông là đủ.

- [ ] **Step 2: Dựng map tra cứu 1 lần thay vì filter lặp**

Trong `Board.tsx`, `getCurrentRent` hiện quét lại toàn bộ 40 ô cho **mỗi** ô nhà ga/tiện ích. Thay bằng đếm 1 lần:

```tsx
  // Đếm số nhà ga / tiện ích mỗi người sở hữu — dựng 1 lần thay vì
  // quét lại toàn bộ bàn cho từng ô.
  const ownedCounts = useMemo(() => {
    const rail = new Map<string, number>();
    const util = new Map<string, number>();
    for (const ts of tiles) {
      if (!ts.ownerId) continue;
      const type = boardData.find((b) => b.id === ts.id)?.type;
      if (type === 'railroad') rail.set(ts.ownerId, (rail.get(ts.ownerId) ?? 0) + 1);
      else if (type === 'utility') util.set(ts.ownerId, (util.get(ts.ownerId) ?? 0) + 1);
    }
    return { rail, util };
  }, [tiles]);
```

Rồi sửa `getCurrentRent` dùng `ownedCounts.rail.get(ownerId)` / `ownedCounts.util.get(ownerId)` thay cho `tiles.filter(...)`.

- [ ] **Step 3: `useCallback` cho hàm truyền xuống Canvas**

Bọc `useCallback` cho các hàm truyền vào `GameBoard3D` — `isHighlighted`, `isGroupMonopoly`, `getPlayersOnTile`, `getOwnerColor`, `getCurrentRent` — với dep đúng (`tiles`, `players`, `visualPositions`…).

**Cẩn thận:** dep sai còn tệ hơn không memo (hiển thị dữ liệu cũ). Với mỗi hàm, liệt kê đúng mọi biến ngoài mà nó đọc.

- [ ] **Step 4: Kiểm chứng bằng mắt**

Run: backend + frontend `npm run dev`. Chơi ~10 lượt với 2 tab.
Expected: ô cờ cập nhật đúng khi mua/xây/cầm cố; quân cờ di chuyển đúng vị trí; **không có ô nào hiển thị dữ liệu cũ**.

- [ ] **Step 5: Kiểm tra biên dịch + test**

Run: `cd frontend && npx tsc -b && npx vite build && npx vitest run`
Expected: cả ba exit 0, ≥ 56 test xanh.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/scene3d/GameBoard3D.tsx frontend/src/components/Board.tsx
git commit -m "perf: memo hoa Tile3D, dung map tra cuu thay filter lap trong getCurrentRent"
```

---

### Task 8: Khôi phục code splitting

**Files:**
- Modify: `frontend/vite.config.ts`
- Modify: `frontend/src/components/Board.tsx` (lazy-load `GameBoard3D`)

**Interfaces:** không đổi interface nào.

**Bối cảnh:** `docs/PROGRESS.md` ghi *"main bundle ~347KB gzip 102KB, Dice3D tách chunk riêng"*, nhưng thực tế hiện tại là **một chunk 1,322 kB / gzip 361 kB**. Phần tách chunk đã bị gỡ mất ở đâu đó.

- [ ] **Step 1: Ghi số đo trước**

Run: `cd frontend && npx vite build 2>&1 | grep -E "dist/assets"`
Ghi lại con số (mong đợi: một file js ~1,322 kB / gzip ~361 kB).

- [ ] **Step 2: Tách vendor chunk**

Ghi đè `frontend/vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // three.js + hệ sinh thái r3f là phần nặng nhất và hiếm khi đổi
          // → tách riêng để trình duyệt cache lâu dài.
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
          'react-vendor': ['react', 'react-dom'],
        },
      },
    },
  },
})
```

- [ ] **Step 3: Lazy-load bàn 3D**

Màn lobby và màn xếp lượt không cần three.js. Trong `frontend/src/components/Board.tsx`, đổi import tĩnh `GameBoard3D` thành lazy:

```tsx
import { lazy, Suspense } from 'react';

const GameBoard3D = lazy(() =>
  import('./scene3d/GameBoard3D').then((m) => ({ default: m.GameBoard3D })),
);
```

(Nếu `GameBoard3D` là export mặc định thì bỏ phần `.then(...)`. Kiểm tra file trước.)

Bọc chỗ dùng bằng `Suspense`:

```tsx
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm font-bold">
            Đang tải bàn cờ...
          </div>
        }
      >
        <GameBoard3D ...giữ nguyên toàn bộ props... />
      </Suspense>
```

- [ ] **Step 4: Ghi số đo sau**

Run: `cd frontend && npx vite build 2>&1 | grep -E "dist/assets"`
Expected: nhiều file js, trong đó chunk vào-lần-đầu (index) **nhỏ hơn hẳn** 361 kB gzip. Ghi lại toàn bộ danh sách.

Nếu tổng gzip của các chunk cần cho màn hình đầu **không** giảm dưới 180 kB, ghi rõ con số thật vào báo cáo thay vì tuyên bố đạt mục tiêu.

- [ ] **Step 5: Kiểm chứng bằng mắt**

Run: backend + frontend `npm run dev`.
Expected: vào lobby → tạo phòng → bắt đầu → màn xếp lượt → vào bàn. Bàn cờ hiện ra bình thường (có thể thoáng thấy "Đang tải bàn cờ..."), không lỗi trắng màn hình, không lỗi console.

- [ ] **Step 6: Kiểm tra biên dịch + test**

Run: `cd frontend && npx tsc -b && npx vite build && npx vitest run`
Expected: cả ba exit 0, ≥ 56 test xanh.

- [ ] **Step 7: Commit**

```bash
git add frontend/vite.config.ts frontend/src/components/Board.tsx
git commit -m "perf: khoi phuc code splitting - tach three-vendor va lazy-load ban 3D"
```

---

## Kiểm thử cuối (sau cả 8 task)

- [ ] `cd backend && npm test` — ≥ 193 xanh
- [ ] `cd backend && npx tsc --noEmit` — sạch
- [ ] `cd frontend && npx tsc -b && npx vite build && npx vitest run` — xanh
- [ ] `node frontend/scripts/measure-payload.mjs` — ghi số cuối
- [ ] Điền bảng kết quả:

| Chỉ số | Trước | Sau | Mục tiêu | Đạt? |
|---|---|---|---|---|
| Payload broadcast (ván dài) | 71.9 KB | **4.1 KB** | < 12 KB | ✅ |
| Bundle gzip lần tải đầu (JS) | 361 KB | **104.85 KB** | < 180 KB | ✅ |
| VRAM texture 40 ô | 19.8 MB | **4.9 MB** | < 6 MB | ✅ |
| Frame khi bàn rảnh | 60fps | *chưa đo được* | 30fps | ⚠️ |
| Frame khi tab ẩn | 60fps | *chưa đo được* | 0 | ⚠️ |

> **Hai dòng cuối chưa được xác nhận.** Không agent nào mở được trình duyệt, nên `FrameGovernor` (Task 6) mới chỉ qua đọc code + biên dịch, **không có bằng chứng runtime**. Phải chạy `npm run dev` và nhìn tận mắt: quân cờ còn nhấp nhô không, kéo camera có mượt không, chuyển tab rồi quay lại có vẽ lại ngay không. Nếu hỏng, `git revert 8ebbc27` là gỡ riêng Task 6, 7 task còn lại không phụ thuộc vào nó.

### Ghi chú lệch plan (có bằng chứng)

- **`manualChunks` trong Task 8 là sai** — đã thử 3 biến thể, lần nào Rollup cũng gộp `react`/`react-dom` vào chung `three-vendor`, khiến Vite chèn `modulepreload` và tải 247–307 KB gzip **ngay khi mở trang**, phá đúng mục đích tách chunk. Bỏ hẳn `manualChunks`, để Rollup tự cắt theo biên `import()` động mới ra kết quả trên.
- **`OrbitControls` của drei v10 đã tự gọi `invalidate()`** nội bộ trên mỗi sự kiện `change` — Task 6 Step 3 trong plan là thừa, không cần wiring gì thêm.
- **Công thức VRAM ban đầu trong plan sai** (`1.6 × 2.2` đơn vị/ô). Kích thước thật là 1.5×1.5 (góc) và 0.9×1.5 (thường) → 19.8 MB chứ không phải 48.3 MB. Đã sửa.

- [ ] Kiểm thử tay 2 tab, chạy hết một ván ngắn — **đặc biệt chú ý**: quân cờ còn nhấp nhô không, nhật ký có đủ dòng không, ô cờ có cập nhật đúng khi xây nhà không.
- [ ] Cập nhật `docs/PROGRESS.md` với số đo thật (và sửa dòng bundle size đang ghi sai).
