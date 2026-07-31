# Sửa bug xây nhà + Thứ tự lượt + Hiển thị tiền + Ô Máy Bay — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sửa bug xây nhà thất bại âm thầm, thêm pha tung xúc sắc xếp thứ tự lượt, luôn hiện số tiền còn thiếu, ô bàn cờ hiện tiền thuê thay giá mua, và đổi ô Bãi Đỗ Xe thành ô Máy Bay.

**Architecture:** Backend giữ nguyên kiến trúc engine thuần + facade `gameEngine.ts` + socket handler trong `index.ts`. Hai module engine mới (`turnOrder.ts`, `airport.ts`) là hàm thuần, test bằng vitest. Frontend nhận state qua `useSocket`, render qua `Board.tsx` (desktop) và các BottomSheet (mobile).

**Tech Stack:** TypeScript, Node + socket.io (backend), React + Vite + react-three-fiber (frontend), vitest cả hai phía.

## Global Constraints

- Tiếng Việt cho mọi chuỗi hiển thị và log.
- TDD cho mọi code engine: viết test đỏ trước, rồi mới implement.
- Backend: `cd backend && npm test` phải xanh, `npx tsc --noEmit` sạch.
- Frontend: `cd frontend && npx tsc -b` exit 0, `npx vite build` exit 0, `npx vitest run` xanh.
- Frontend cài đặt cần `--legacy-peer-deps`.
- Không đụng Trade/Auction (đã bỏ khỏi luật).
- Mọi thay đổi UI phải làm **cả** nhánh desktop và nhánh mobile.
- Commit sau mỗi task.

## File Structure

**Backend — tạo mới**
- `backend/src/game/engine/turnOrder.ts` — xếp thứ tự lượt (thuần)
- `backend/src/game/engine/airport.ts` — ô máy bay (thuần)
- `backend/test/turnOrder.test.ts`, `backend/test/airport.test.ts`

**Backend — sửa**
- `backend/src/game/types.ts` — `GamePhase`, `TurnOrderState`, `airportMode`, action/modal mới
- `backend/src/game/board.ts` — `HOUSE_TOTAL`, `HOTEL_TOTAL`
- `backend/src/game/gameEngine.ts` — cờ `ok`, facade máy bay, khởi tạo pha
- `backend/src/game/gameManager.ts` — thoát giữa pha xếp lượt
- `backend/src/index.ts` — `broadcastState`, handler mới, guard timer
- `backend/test/build.test.ts` — cập nhật số liệu kho

**Frontend — tạo mới**
- `frontend/src/components/hud/ShortfallWarning.tsx`
- `frontend/src/components/TurnOrderScreen.tsx`
- `frontend/src/components/modals/AirportModal.tsx`

**Frontend — sửa**
- `frontend/src/types/game.ts`, `hooks/useSocket.ts`, `App.tsx`, `components/Board.tsx`,
  `components/CenterStageControls.tsx`, `components/InteractiveModal.tsx`,
  `components/modals/BuildModal.tsx`, `components/GameLobby.tsx`,
  `components/scene3d/GameBoard3D.tsx`

## Thứ tự & phân công

| Task | Nội dung | Model |
|------|----------|-------|
| 1 | Backend: cờ `ok` + `broadcastState` | Sonnet |
| 2 | Frontend: nhận `lastEvent` + sửa thời điểm phát tiếng | Sonnet |
| 3 | Nới kho nhà 64/24 + hiện kho trong BuildModal | **Haiku** |
| 4 | `ShortfallWarning` + gắn khắp nơi | **Haiku** |
| 5 | Bàn 3D hiện tiền thuê thay giá mua | Sonnet |
| 6 | Engine `turnOrder.ts` | Sonnet |
| 7 | Nối socket cho pha xếp lượt | Sonnet |
| 8 | Màn hình xếp lượt (FE) | Sonnet |
| 9 | Engine `airport.ts` | Sonnet |
| 10 | Nối socket cho ô máy bay | Sonnet |
| 11 | UI ô máy bay + toggle lobby | Sonnet |

Task 3 và 4 độc lập, chạy song song được. Task 1 phải xong trước 7 và 10.

---

### Task 1: Backend — cờ `ok` cho hành động thất bại + helper `broadcastState`

**Files:**
- Modify: `backend/src/game/gameEngine.ts:418-425` (`buildHouse`), và các facade `sellHouse`, `mortgageTile`, `unmortgageTile`, `sellDeedTile`
- Modify: `backend/src/index.ts:61-90` (`armTurnTimer`), `:220-234` (`build_house`), và các handler cùng khuôn
- Test: `backend/test/buildErrors.integration.test.ts` (tạo mới)

**Interfaces:**
- Produces: `buildHouse(state, tileId): { state: GameState; event: string; ok: boolean }` — thêm `ok`, giữ nguyên `state`/`event` để không phá caller cũ.
- Produces: `broadcastState(io, roomCode, event)` trong `index.ts` — emit `game_state_update` **và** re-arm turn timer.

- [ ] **Step 1: Viết test đỏ**

Tạo `backend/test/buildErrors.integration.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { initializeGame, buildHouse } from '../src/game/gameEngine';
import { DEFAULT_ROOM_SETTINGS, Player } from '../src/game/types';

function makePlayers(): Player[] {
  return [
    { id: 'p1', name: 'A', money: 2000, position: 0, isBankrupt: false, inJail: false,
      jailTurns: 0, color: '#f00', getOutOfJailCards: 0, tokenSkin: 'default' },
    { id: 'p2', name: 'B', money: 2000, position: 0, isBankrupt: false, inJail: false,
      jailTurns: 0, color: '#00f', getOutOfJailCards: 0, tokenSkin: 'default' },
  ];
}

describe('buildHouse — báo lỗi thay vì thất bại âm thầm', () => {
  it('trả ok=false khi không đứng trên ô', () => {
    const state = initializeGame('TEST', makePlayers(), DEFAULT_ROOM_SETTINGS);
    state.tiles.find((t) => t.id === 16)!.ownerId = 'p1';
    state.players[0].position = 0; // đứng ở GO, không phải ô 16

    const res = buildHouse(state, 16);

    expect(res.ok).toBe(false);
    expect(res.event).toContain('Chỉ được xây khi đang đứng trên ô của bạn');
  });

  it('trả ok=true khi xây hợp lệ', () => {
    const state = initializeGame('TEST', makePlayers(), DEFAULT_ROOM_SETTINGS);
    const ts = state.tiles.find((t) => t.id === 16)!;
    ts.ownerId = 'p1';
    ts.ownerVisits = 1;
    state.players[0].position = 16;

    const res = buildHouse(state, 16);

    expect(res.ok).toBe(true);
    expect(state.tiles.find((t) => t.id === 16)!.houses).toBe(1);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận đỏ**

Run: `cd backend && npx vitest run test/buildErrors.integration.test.ts`
Expected: FAIL — `res.ok` là `undefined`.

- [ ] **Step 3: Thêm `ok` vào facade**

Trong `backend/src/game/gameEngine.ts`, sửa `buildHouse` (dòng 418):

```ts
export function buildHouse(state: GameState, tileId: number): { state: GameState; event: string; ok: boolean } {
  const res = buildHouseModule(state, tileId);
  if (!res.ok) {
    return { state, event: res.error || 'Không thể xây dựng.', ok: false };
  }
  res.events.forEach((e) => state.logs.push(e));
  return { state, event: res.events[0], ok: true };
}
```

Làm y hệt cho `sellHouse`, `mortgageTile`, `unmortgageTile`, `sellDeedTile` — mỗi hàm thêm `ok: false` ở nhánh lỗi và `ok: true` ở nhánh thành công.

- [ ] **Step 4: Chạy test, xác nhận xanh**

Run: `cd backend && npx vitest run test/buildErrors.integration.test.ts`
Expected: PASS.

- [ ] **Step 5: Thêm `broadcastState` vào `index.ts`**

Đặt ngay sau `armTurnTimer` (khoảng dòng 90):

```ts
/**
 * Phát state cho cả phòng VÀ lùi hạn giờ lượt.
 * Timer nay tính theo "không hoạt động", không phải "từ đầu lượt" — nhờ vậy
 * người đang bấm xây/mua không bị cắt lượt giữa chừng.
 */
function broadcastState(roomCode: string, event: string) {
  const code = roomCode.toUpperCase();
  const room = getRoom(code);
  if (!room || !room.gameState) return;
  io.to(code).emit('game_state_update', { gameState: room.gameState, lastEvent: event });
  armTurnTimer(code);
}
```

- [ ] **Step 6: Handler thất bại thì báo lỗi, không broadcast**

Sửa handler `build_house` (dòng 220):

```ts
socket.on('build_house', ({ roomCode, tileId }) => {
  const room = getRoom(roomCode);
  if (!room || !room.gameState) return;

  const activePlayer = room.gameState.players[room.gameState.activePlayerIndex];
  if (activePlayer.id !== socket.id) {
    socket.emit('error_message', { message: 'Chỉ người đang thực hiện lượt mới được xây nhà!' });
    return;
  }

  const { state, event, ok } = buildHouse(room.gameState, tileId);
  room.gameState = state;

  if (!ok) {
    socket.emit('error_message', { message: event });
    return;
  }

  broadcastState(roomCode, event);
});
```

Áp cùng khuôn cho `sell_house`, `mortgage_tile`, `unmortgage_tile`, `sell_deed`.

- [ ] **Step 7: Đổi các handler còn lại sang `broadcastState`**

Thay mọi `io.to(roomCode.toUpperCase()).emit('game_state_update', { gameState: room.gameState, lastEvent: event })` trong các handler hành động (`roll_dice`, `buy_property`, `confirm_landing`, `end_turn`, `jail_action`, `settle_funds`, `decline_buy`, …) bằng `broadcastState(roomCode, event)`.

Giữ nguyên emit trực tiếp ở chỗ **không** phải hành động người chơi (ví dụ nhánh timeout trong `armTurnTimer`, vì nó đã tự re-arm).

- [ ] **Step 8: Chạy toàn bộ test + tsc**

Run: `cd backend && npm test && npx tsc --noEmit`
Expected: toàn bộ xanh, tsc không lỗi.

- [ ] **Step 9: Commit**

```bash
git add backend/src/game/gameEngine.ts backend/src/index.ts backend/test/buildErrors.integration.test.ts
git commit -m "fix: bao loi khi xay/ban/cam co that bai thay vi that bai am tham"
```

---

### Task 2: Frontend — nhận `lastEvent` + sửa thời điểm phát tiếng xây

**Files:**
- Modify: `frontend/src/hooks/useSocket.ts:87-103`
- Modify: `frontend/src/components/Board.tsx:333-356`

**Interfaces:**
- Consumes: `error_message` và `game_state_update { gameState, lastEvent }` từ Task 1.

- [ ] **Step 1: `useSocket` nhận `lastEvent` và phát tiếng xây theo log**

Sửa handler ở `frontend/src/hooks/useSocket.ts:87`:

```ts
socket.on('game_state_update', ({ gameState, lastEvent }) => {
  setGameState(gameState);

  // Phân tích dòng nhật ký cuối để phát âm thanh tương ứng
  if (gameState.logs && gameState.logs.length > 0) {
    const lastLog = gameState.logs[gameState.logs.length - 1];
    if (lastLog.includes('đã xây')) {
      // Server đã xác nhận xây xong — giờ mới phát tiếng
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

  // Ghi nhận sự kiện cuối để UI hiển thị nếu cần
  if (lastEvent) setLastEvent(lastEvent);
});
```

Thêm import `playBuildHouseSound`, `playBuildHotelSound` từ `../utils/sound`, và state `const [lastEvent, setLastEvent] = useState<string | null>(null);` — trả `lastEvent` trong object return của hook.

- [ ] **Step 2: Bỏ phát tiếng lạc quan ở `Board.tsx`**

Sửa `frontend/src/components/Board.tsx:340-352` — bỏ hết khối phát tiếng, chỉ còn gọi action:

```tsx
<BuildModal
  tileId={buildTileId}
  gameState={gameState}
  onBuild={(tileId) => buildHouse(tileId)}
  onDone={finishBuild}
/>
```

Xoá import `playBuildHouseSound`/`playBuildHotelSound` khỏi `Board.tsx` nếu không còn dùng.

- [ ] **Step 3: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/hooks/useSocket.ts frontend/src/components/Board.tsx
git commit -m "fix: phat tieng xay sau khi server xac nhan, hook nhan lastEvent"
```

---

### Task 3: Nới kho nhà 64/24 + hiện kho trong BuildModal — **HAIKU**

**Files:**
- Modify: `backend/src/game/board.ts:18-19`
- Modify: `backend/test/build.test.ts:76,77,81-86`
- Modify: `frontend/src/components/modals/BuildModal.tsx`

**Interfaces:**
- Produces: `HOUSE_TOTAL = 64`, `HOTEL_TOTAL = 24`.

- [ ] **Step 1: Đổi hằng số**

`backend/src/game/board.ts` dòng 18-19:

```ts
export const HOUSE_TOTAL = 64;
export const HOTEL_TOTAL = 24;
```

- [ ] **Step 2: Chạy test để thấy 3 assertion đỏ**

Run: `cd backend && npx vitest run test/build.test.ts`
Expected: FAIL ở 3 chỗ — `housesLeft` mong 27, `hotelsLeft` mong 11, và test `fails when housesLeft is 0`.

- [ ] **Step 3: Cập nhật số liệu test**

Trong `backend/test/build.test.ts`, sửa dòng 76-77:

```ts
    expect(inv.housesUsed).toBe(5); // 3 + 2, hotel contributes 0
    expect(inv.housesLeft).toBe(59);   // 64 - 5
    expect(inv.hotelsLeft).toBe(23);   // 24 - 1
```

Sửa test `fails when housesLeft is 0` (dòng 80-86) — cần 16 ô × 4 nhà = 64:

```ts
  it('fails when housesLeft is 0', () => {
    // 64 nhà đã dùng: 4 nhà trên 16 ô property riêng biệt
    const sinks = [1, 3, 6, 8, 9, 11, 13, 14, 18, 19, 21, 23, 24, 26, 27, 29]
      .map((id) => tile(id, 'p1', { houses: 4 }));
    const state = makeState([tile(16, 'p1'), ...sinks], 5000, 16);
    const inv = houseInventory(state);
    expect(inv.housesUsed).toBe(64);
    expect(inv.housesLeft).toBe(0);
    expect(buildHouse(state, 16).ok).toBe(false);
  });
```

Lưu ý: danh sách trên là 16 id property hợp lệ, **không** chứa ô 16 (ô đang thử xây).

- [ ] **Step 4: Chạy lại test**

Run: `cd backend && npm test`
Expected: toàn bộ xanh.

- [ ] **Step 5: BuildModal hiện kho và khoá nút khi cạn**

Trong `frontend/src/components/modals/BuildModal.tsx`, thêm ngay sau dòng `const ownerVisits = tileState.ownerVisits;`:

```tsx
  // Kho nhà/khách sạn toàn bàn — phải khớp HOUSE_TOTAL/HOTEL_TOTAL của backend
  const HOUSE_TOTAL = 64;
  const HOTEL_TOTAL = 24;
  let housesUsed = 0;
  let hotelsUsed = 0;
  for (const ts of gameState.tiles) {
    if (ts.hotel) hotelsUsed += 1;
    else housesUsed += ts.houses;
  }
  const housesLeft = HOUSE_TOTAL - housesUsed;
  const hotelsLeft = HOTEL_TOTAL - hotelsUsed;
```

Sửa `buildDisabled` và `disabledReason` (dòng 43-57):

```tsx
  const wouldBuildHotel = houses === 4 && !isHotel;
  const outOfStock = wouldBuildHotel ? hotelsLeft <= 0 : housesLeft <= 0;
  const buildDisabled =
    isHotel ||
    (wouldBuildHotel && ownerVisits < 2) ||
    outOfStock ||
    activePlayer.money < housePrice;

  let disabledReason = '';
  if (isHotel) {
    disabledReason = 'Đã đạt mức tối đa (Khách Sạn)';
  } else if (wouldBuildHotel && ownerVisits < 2) {
    disabledReason = 'Cần đáp lần 2 mới lên Khách Sạn được';
  } else if (outOfStock) {
    disabledReason = wouldBuildHotel
      ? 'Kho khách sạn đã hết — không còn khách sạn nào để xây'
      : 'Kho nhà đã hết — không còn nhà nào để xây';
  } else if (activePlayer.money < housePrice) {
    disabledReason = `Không đủ tiền (thiếu $${housePrice - activePlayer.money})`;
  }
```

Sửa dòng chân modal (dòng 132-134) để hiện kho:

```tsx
        <p className="text-[11px] text-slate-600 text-center">
          Giá mỗi cấp: ${housePrice.toLocaleString()} &nbsp;·&nbsp; Lần đáp thứ {ownerVisits}
          <br />
          Kho còn: {housesLeft} nhà · {hotelsLeft} khách sạn
        </p>
```

- [ ] **Step 6: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 7: Commit**

```bash
git add backend/src/game/board.ts backend/test/build.test.ts frontend/src/components/modals/BuildModal.tsx
git commit -m "feat: noi kho nha len 64/24 va hien so nha con lai trong modal xay"
```

---

### Task 4: `ShortfallWarning` + gắn khắp nơi — **HAIKU**

**Files:**
- Create: `frontend/src/components/hud/ShortfallWarning.tsx`
- Modify: `frontend/src/components/Board.tsx:422-425`, `:578-582`
- Modify: `frontend/src/components/InteractiveModal.tsx:206-216`
- Modify: `frontend/src/components/CenterStageControls.tsx:139-143`
- Modify: `frontend/src/components/modals/BuildModal.tsx`

**Interfaces:**
- Produces: `<ShortfallWarning need={number} have={number} />` — không render gì khi `have >= need`.

- [ ] **Step 1: Tạo component**

`frontend/src/components/hud/ShortfallWarning.tsx`:

```tsx
import { AlertCircle } from 'lucide-react';

interface ShortfallWarningProps {
  /** Số tiền cần có */
  need: number;
  /** Số tiền đang có */
  have: number;
  /** Nhãn phụ, ví dụ "để mua" / "để xây" */
  label?: string;
}

/**
 * Cảnh báo thiếu tiền, luôn kèm SỐ TIỀN CÒN THIẾU.
 * Không render gì khi đã đủ tiền. Dùng chung cho cả desktop lẫn mobile.
 */
export function ShortfallWarning({ need, have, label }: ShortfallWarningProps) {
  if (have >= need) return null;
  const missing = need - have;

  return (
    <div
      role="alert"
      className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-rose-300 bg-rose-950/40 border border-rose-800/50 rounded-lg px-2.5 py-2"
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>
        Không đủ tiền{label ? ` ${label}` : ''} — thiếu ${missing.toLocaleString()}
      </span>
    </div>
  );
}
```

- [ ] **Step 2: Gắn vào modal mua đất (desktop)**

`frontend/src/components/Board.tsx` — thay khối cảnh báo dòng 422-425:

```tsx
            <ShortfallWarning need={tilePrice} have={activePlayer?.money ?? 0} label="để mua" />
```

Thêm `import { ShortfallWarning } from './hud/ShortfallWarning';` đầu file.

- [ ] **Step 3: Gắn vào modal mua đất (mobile)**

`frontend/src/components/InteractiveModal.tsx` — thay khối dòng 212-216:

```tsx
                  <ShortfallWarning need={tilePrice} have={activePlayer?.money ?? 0} label="để mua" />
```

Thêm import tương ứng.

- [ ] **Step 4: Gắn vào ô gom tiền trả nợ**

`frontend/src/components/CenterStageControls.tsx` — ngay dưới dòng 141, thêm:

```tsx
            <ShortfallWarning
              need={pendingPayment.amount}
              have={me?.money ?? 0}
              label="để trả nợ"
            />
```

Thêm import. Nếu biến người chơi hiện tại trong file không tên `me`, dùng đúng tên có sẵn trong file.

- [ ] **Step 5: Gắn vào cảnh báo nợ ở Board**

`frontend/src/components/Board.tsx` dòng ~580 — ngay dưới dòng "Không đủ tiền mặt để thực hiện nghĩa vụ tài chính!", thêm:

```tsx
              {payload?.amount !== undefined && (
                <ShortfallWarning
                  need={payload.amount}
                  have={activePlayer?.money ?? 0}
                  label="để thanh toán"
                />
              )}
```

- [ ] **Step 6: Đổi BuildModal sang dùng chung**

`frontend/src/components/modals/BuildModal.tsx` — bỏ nhánh `disabledReason` cho trường hợp thiếu tiền, thay bằng component. Ngay trên khối nút hành động, thêm:

```tsx
        <ShortfallWarning need={housePrice} have={activePlayer.money} label="để xây" />
```

Và bỏ dòng `disabledReason = \`Không đủ tiền (thiếu $...)\`` (giữ nguyên `buildDisabled` để nút vẫn khoá).

- [ ] **Step 7: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/components/hud/ShortfallWarning.tsx frontend/src/components/Board.tsx frontend/src/components/InteractiveModal.tsx frontend/src/components/CenterStageControls.tsx frontend/src/components/modals/BuildModal.tsx
git commit -m "feat: luon hien so tien con thieu khi khong du tien (mobile + desktop)"
```

---

### Task 5: Bàn 3D hiện tiền thuê thay giá mua

**Files:**
- Modify: `frontend/src/components/scene3d/GameBoard3D.tsx:137-145` (chữ ký), `:218-224` (vẽ giá), `:610-620` (memo texture)

**Interfaces:**
- Produces: `makeTileTexture(tile, w, h, groupColor, cellColor, ownerColor?, rentLabel?)` — `rentLabel` là `number | string | undefined`.
- Consumes: `getCurrentRent(tile)` đã có sẵn, truyền từ `Board.tsx:797`, trả `undefined` khi chưa ai mua.

- [ ] **Step 1: Thêm tham số `rentLabel` vào `makeTileTexture`**

Sửa chữ ký (dòng 137-145):

```ts
function makeTileTexture(
  tile: TileMetadata,
  w: number,
  h: number,
  groupColor: string,
  _cellColor: string,
  ownerColor?: string,
  rentLabel?: number | string,
): THREE.CanvasTexture {
```

- [ ] **Step 2: Thay khối vẽ giá mua bằng tiền thuê**

Thay khối dòng 219-224:

```ts
  // ─── Tiền MẤT khi đáp vào ô (không phải giá mua) ───
  // Chưa ai mua → không vẽ số nào. Có chủ rồi mới hiện tiền thuê.
  if (rentLabel !== undefined && tile.type !== 'tax') {
    ctx.font = `bold 42px "Inter", "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(`Thuê $${rentLabel}`, PX_W / 2, PX_H * 0.86);
  }
```

Khối `tile.type === 'tax'` ở dưới (dòng ~233) **giữ nguyên** — ô Thuế luôn hiện số vì đó đúng là tiền mất khi đáp.

- [ ] **Step 3: Truyền `rentLabel` và dispose texture cũ**

Sửa khối memo (dòng 610-620). Cần `rentLabel` có mặt trong props của component ô — thêm vào interface props của nó và truyền từ chỗ render danh sách ô (dùng `getCurrentRent(tile)`):

```tsx
  const topTexture = useMemo(
    () => makeTileTexture(tile, w, l, groupColor, cellColor, ownerColor, rentLabel),
    [tile, w, l, groupColor, cellColor, ownerColor, rentLabel],
  );

  // Giải phóng texture cũ khi nó bị thay (xây thêm nhà → tiền thuê đổi → texture mới)
  useEffect(() => {
    return () => { topTexture.dispose(); };
  }, [topTexture]);
```

`useEffect` đã được import sẵn ở dòng 1.

- [ ] **Step 4: Kiểm chứng bằng mắt**

Run: `cd backend && npm run dev` (tab riêng), `cd frontend && npm run dev`
Mở 2 tab trình duyệt, vào cùng phòng, bắt đầu ván.
Expected:
- Ô chưa ai mua: **không có số tiền nào** dưới tên ô.
- Sau khi mua: hiện `Thuê $X`.
- Sau khi xây nhà: số tiền thuê **tăng lên** đúng bậc.

- [ ] **Step 5: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build`
Expected: cả hai exit 0.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/scene3d/GameBoard3D.tsx
git commit -m "feat: o ban co hien tien thue thay vi gia mua, chi hien khi da co chu"
```

---

### Task 6: Engine `turnOrder.ts`

**Files:**
- Create: `backend/src/game/engine/turnOrder.ts`
- Create: `backend/test/turnOrder.test.ts`
- Modify: `backend/src/game/types.ts`

**Interfaces:**
- Produces:
  - `type GamePhase = 'turn_order' | 'playing'`
  - `interface TurnOrderRoll { playerId: string; dice: [number, number]; total: number; round: number }`
  - `interface TurnOrderState { round: number; pending: string[]; rolls: TurnOrderRoll[]; finalOrder: string[] | null }`
  - `GameState.phase: GamePhase`, `GameState.turnOrder: TurnOrderState | null`
  - `createTurnOrder(playerIds: string[]): TurnOrderState`
  - `rankBlock(ids: string[], round: number, rolls: TurnOrderRoll[]): string[][]`
  - `rollForTurnOrder(state: GameState, playerId: string): { ok: boolean; error?: string; events: string[] }`
  - `removeFromTurnOrder(state: GameState, playerId: string): void`

- [ ] **Step 1: Thêm kiểu vào `types.ts`**

Trong `backend/src/game/types.ts`, thêm trước `export interface GameState`:

```ts
// ---- Pha xếp thứ tự lượt ----
export type GamePhase = 'turn_order' | 'playing';

export interface TurnOrderRoll {
  playerId: string;
  dice: [number, number];
  total: number;
  round: number;
}

export interface TurnOrderState {
  round: number;               // vòng hiện tại, bắt đầu từ 1
  pending: string[];           // ai chưa tung trong vòng này
  rolls: TurnOrderRoll[];      // toàn bộ lịch sử
  finalOrder: string[] | null; // null = chưa chốt
}
```

Thêm 2 trường vào `GameState` (sau `turnDeadline`):

```ts
  phase: GamePhase;
  turnOrder: TurnOrderState | null;
```

- [ ] **Step 2: Viết test đỏ**

Tạo `backend/test/turnOrder.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { createTurnOrder, rankBlock } from '../src/game/engine/turnOrder';
import { TurnOrderRoll } from '../src/game/types';

function roll(playerId: string, total: number, round = 1): TurnOrderRoll {
  return { playerId, dice: [total - 1, 1], total, round };
}

describe('createTurnOrder', () => {
  it('mọi người đều phải tung ở vòng 1', () => {
    const to = createTurnOrder(['a', 'b', 'c']);
    expect(to.round).toBe(1);
    expect(to.pending).toEqual(['a', 'b', 'c']);
    expect(to.rolls).toEqual([]);
    expect(to.finalOrder).toBeNull();
  });
});

describe('rankBlock', () => {
  it('xếp giảm dần theo tổng, không hoà', () => {
    const rolls = [roll('a', 5), roll('b', 11), roll('c', 8)];
    expect(rankBlock(['a', 'b', 'c'], 1, rolls)).toEqual([['b'], ['c'], ['a']]);
  });

  it('nhóm hoà chưa có dữ liệu vòng sau thì giữ nguyên khối', () => {
    const rolls = [roll('a', 8), roll('b', 8), roll('c', 3)];
    expect(rankBlock(['a', 'b', 'c'], 1, rolls)).toEqual([['a', 'b'], ['c']]);
  });

  it('phá hoà bằng vòng 2, giữ đúng khối thứ hạng', () => {
    const rolls = [
      roll('a', 8), roll('b', 8), roll('c', 3),
      roll('a', 4, 2), roll('b', 9, 2),
    ];
    expect(rankBlock(['a', 'b', 'c'], 1, rolls)).toEqual([['b'], ['a'], ['c']]);
  });

  it('hai khối hoà cùng lúc, phá độc lập', () => {
    const rolls = [
      roll('a', 8), roll('b', 8), roll('c', 5), roll('d', 5),
      roll('a', 4, 2), roll('b', 9, 2), roll('c', 11, 2), roll('d', 2, 2),
    ];
    expect(rankBlock(['a', 'b', 'c', 'd'], 1, rolls)).toEqual([['b'], ['a'], ['c'], ['d']]);
  });

  it('hoà lại lần nữa thì đẩy sang vòng 3', () => {
    const rolls = [
      roll('a', 8), roll('b', 8),
      roll('a', 6, 2), roll('b', 6, 2),
    ];
    expect(rankBlock(['a', 'b'], 1, rolls)).toEqual([['a', 'b']]);
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận đỏ**

Run: `cd backend && npx vitest run test/turnOrder.test.ts`
Expected: FAIL — không tìm thấy module `turnOrder`.

- [ ] **Step 4: Implement**

Tạo `backend/src/game/engine/turnOrder.ts`:

```ts
// ============================================================
// Pha xếp thứ tự lượt — mọi người tung xúc xắc, cao nhất đi đầu.
// Hoà → chỉ nhóm hoà tung lại ở vòng sau, giữ nguyên khối thứ hạng.
// ============================================================
import { GameState, TurnOrderRoll, TurnOrderState } from '../types';
import { rollDice } from '../../utils/helpers';

export function createTurnOrder(playerIds: string[]): TurnOrderState {
  return { round: 1, pending: [...playerIds], rolls: [], finalOrder: null };
}

/**
 * Xếp `ids` thành các khối theo hạng giảm dần, dựa trên lịch sử tung từ `round`.
 * Khối 1 người = đã phân định. Khối nhiều người = còn hoà, cần tung vòng tiếp.
 */
export function rankBlock(ids: string[], round: number, rolls: TurnOrderRoll[]): string[][] {
  const totalOf = (id: string) =>
    rolls.find((r) => r.playerId === id && r.round === round)?.total;

  // Thiếu dữ liệu vòng này → chưa phân định được, giữ nguyên cả khối
  if (ids.some((id) => totalOf(id) === undefined)) return [ids];

  const byTotal = new Map<number, string[]>();
  for (const id of ids) {
    const t = totalOf(id)!;
    if (!byTotal.has(t)) byTotal.set(t, []);
    byTotal.get(t)!.push(id);
  }

  const out: string[][] = [];
  for (const t of [...byTotal.keys()].sort((a, b) => b - a)) {
    const group = byTotal.get(t)!;
    if (group.length === 1) out.push(group);
    else out.push(...rankBlock(group, round + 1, rolls));
  }
  return out;
}

/** Một người tung xúc xắc trong pha xếp lượt. */
export function rollForTurnOrder(
  state: GameState,
  playerId: string,
): { ok: boolean; error?: string; events: string[] } {
  if (state.phase !== 'turn_order' || !state.turnOrder) {
    return { ok: false, error: 'Không ở pha chọn thứ tự lượt.', events: [] };
  }
  const to = state.turnOrder;
  if (!to.pending.includes(playerId)) {
    return { ok: false, error: 'Bạn đã tung rồi hoặc không thuộc lượt tung này.', events: [] };
  }

  const player = state.players.find((p) => p.id === playerId);
  const dice = rollDice();
  const total = dice[0] + dice[1];
  to.rolls.push({ playerId, dice, total, round: to.round });
  to.pending = to.pending.filter((id) => id !== playerId);

  const events = [`${player?.name ?? playerId} tung được ${dice[0]} + ${dice[1]} = ${total}.`];

  if (to.pending.length === 0) {
    events.push(...resolveTurnOrder(state));
  }
  return { ok: true, events };
}

/**
 * Cả vòng đã tung xong → thử chốt thứ tự.
 * Còn khối hoà → mở vòng mới cho đúng những người đó.
 */
function resolveTurnOrder(state: GameState): string[] {
  const to = state.turnOrder!;
  const ids = state.players.filter((p) => !p.isBankrupt).map((p) => p.id);
  const blocks = rankBlock(ids, 1, to.rolls);
  const unresolved = blocks.filter((b) => b.length > 1);

  if (unresolved.length > 0) {
    to.round += 1;
    to.pending = unresolved.flat();
    const names = to.pending
      .map((id) => state.players.find((p) => p.id === id)?.name ?? id)
      .join(', ');
    return [`Hoà điểm! ${names} tung lại để phân định.`];
  }

  const order = blocks.flat();
  to.finalOrder = order;

  // Sắp lại mảng players theo đúng thứ tự vừa chốt.
  // An toàn: mọi tham chiếu khác đều theo playerId, không theo index.
  state.players.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  state.activePlayerIndex = 0;
  state.phase = 'playing';

  const names = order
    .map((id, i) => `${i + 1}. ${state.players.find((p) => p.id === id)?.name ?? id}`)
    .join(' · ');
  return [`Đã chốt thứ tự lượt: ${names}`, `${state.players[0].name} đi trước!`];
}

/**
 * Người chơi rời phòng giữa pha xếp lượt: loại khỏi pending và rolls,
 * rồi thử chốt lại. Nếu không làm, pending không bao giờ rỗng → treo game.
 */
export function removeFromTurnOrder(state: GameState, playerId: string): void {
  if (state.phase !== 'turn_order' || !state.turnOrder) return;
  const to = state.turnOrder;
  to.pending = to.pending.filter((id) => id !== playerId);
  to.rolls = to.rolls.filter((r) => r.playerId !== playerId);
  if (to.pending.length === 0) resolveTurnOrder(state);
}
```

- [ ] **Step 5: Chạy test, xác nhận xanh**

Run: `cd backend && npx vitest run test/turnOrder.test.ts`
Expected: PASS toàn bộ 6 test.

- [ ] **Step 6: Khởi tạo pha trong `initializeGame`**

Trong `backend/src/game/gameEngine.ts`, thêm import:

```ts
import { createTurnOrder } from './engine/turnOrder';
```

Trong object trả về của `initializeGame` (khoảng dòng 60-69), thêm:

```ts
    phase: 'turn_order',
    turnOrder: createTurnOrder(players.map((p) => p.id)),
```

- [ ] **Step 7: Chạy toàn bộ test + tsc**

Run: `cd backend && npm test && npx tsc --noEmit`
Expected: toàn bộ xanh. Nếu test cũ đỏ vì thiếu `phase`/`turnOrder` trong state giả, thêm 2 trường đó vào helper dựng state của test đó.

- [ ] **Step 8: Commit**

```bash
git add backend/src/game/engine/turnOrder.ts backend/test/turnOrder.test.ts backend/src/game/types.ts backend/src/game/gameEngine.ts
git commit -m "feat: engine xep thu tu luot bang xuc sac, pha hoa theo khoi"
```

---

### Task 7: Nối socket cho pha xếp lượt

**Files:**
- Modify: `backend/src/index.ts:61-90` (`armTurnTimer`), `:165-175` (`start_game`)
- Modify: `backend/src/game/gameManager.ts:169-186` (`leaveRoom`)
- Modify: `backend/src/realtime/events.ts`
- Test: `backend/test/turnOrderFlow.integration.test.ts` (tạo mới)

**Interfaces:**
- Consumes: `rollForTurnOrder`, `removeFromTurnOrder` từ Task 6; `broadcastState` từ Task 1.
- Produces: socket event `roll_turn_order` ({ roomCode }).

- [ ] **Step 1: Viết test đỏ cho trường hợp thoát giữa pha xếp lượt**

Tạo `backend/test/turnOrderFlow.integration.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { initializeGame } from '../src/game/gameEngine';
import { rollForTurnOrder, removeFromTurnOrder } from '../src/game/engine/turnOrder';
import { DEFAULT_ROOM_SETTINGS, Player } from '../src/game/types';

function mk(id: string, name: string): Player {
  return { id, name, money: 2000, position: 0, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}

describe('pha xếp lượt — luồng đầy đủ', () => {
  it('chưa tung xong thì vẫn ở pha turn_order', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    expect(state.phase).toBe('turn_order');
    rollForTurnOrder(state, 'a');
    expect(state.phase).toBe('turn_order');
  });

  it('tung đủ thì chuyển sang playing và activePlayerIndex = 0', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    rollForTurnOrder(state, 'a');
    rollForTurnOrder(state, 'b');
    // Có thể hoà → tung lại tới khi chốt
    while (state.phase === 'turn_order') {
      for (const id of [...state.turnOrder!.pending]) rollForTurnOrder(state, id);
    }
    expect(state.phase).toBe('playing');
    expect(state.activePlayerIndex).toBe(0);
    expect(state.turnOrder!.finalOrder).toHaveLength(2);
    expect(state.players[0].id).toBe(state.turnOrder!.finalOrder![0]);
  });

  it('người chưa tung mà thoát thì KHÔNG treo pha xếp lượt', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    rollForTurnOrder(state, 'a');
    expect(state.turnOrder!.pending).toEqual(['b']);

    removeFromTurnOrder(state, 'b');

    expect(state.turnOrder!.pending).toEqual([]);
    expect(state.phase).toBe('playing');
  });

  it('từ chối tung hai lần trong cùng một vòng', () => {
    const state = initializeGame('T', [mk('a', 'A'), mk('b', 'B')], DEFAULT_ROOM_SETTINGS);
    rollForTurnOrder(state, 'a');
    const again = rollForTurnOrder(state, 'a');
    expect(again.ok).toBe(false);
  });
});
```

Lưu ý test thứ 3: sau khi loại `b`, `rankBlock` chỉ còn `a` (vì `b` không còn trong `state.players`? — không, `b` vẫn còn). `resolveTurnOrder` lọc theo `state.players` chưa phá sản. Vì vậy trong `removeFromTurnOrder` phải loại người chơi khỏi `state.players` **trước** khi resolve, hoặc lọc thêm. Xem Step 3.

- [ ] **Step 2: Chạy test, xác nhận đỏ**

Run: `cd backend && npx vitest run test/turnOrderFlow.integration.test.ts`
Expected: FAIL ở test thứ 3.

- [ ] **Step 3: Sửa `removeFromTurnOrder` để loại luôn khỏi `players`**

Trong `backend/src/game/engine/turnOrder.ts`, sửa `removeFromTurnOrder`:

```ts
export function removeFromTurnOrder(state: GameState, playerId: string): void {
  if (state.phase !== 'turn_order' || !state.turnOrder) return;
  const to = state.turnOrder;
  to.pending = to.pending.filter((id) => id !== playerId);
  to.rolls = to.rolls.filter((r) => r.playerId !== playerId);
  // Người đã rời phòng không còn tham gia xếp hạng
  state.players = state.players.filter((p) => p.id !== playerId);
  if (to.pending.length === 0 && state.players.length > 0) resolveTurnOrder(state);
}
```

- [ ] **Step 4: Chạy test, xác nhận xanh**

Run: `cd backend && npx vitest run test/turnOrderFlow.integration.test.ts`
Expected: PASS cả 4 test.

- [ ] **Step 5: Chặn timer trong pha xếp lượt**

Trong `backend/src/index.ts`, thêm ngay sau khối kiểm tra `winnerId` trong `armTurnTimer` (khoảng dòng 67):

```ts
  // Pha xếp thứ tự lượt không có "lượt" để đếm giờ — arm timer ở đây
  // sẽ khiến server tự tung + kết thúc lượt giữa lúc mọi người đang chọn thứ tự.
  if (room.gameState.phase !== 'playing') return;
```

- [ ] **Step 6: Thêm handler `roll_turn_order`**

Trong `backend/src/index.ts`, thêm ngay sau handler `start_game`:

```ts
  // 3b. Tung xúc xắc xếp thứ tự lượt (pha tiền trận)
  socket.on('roll_turn_order', ({ roomCode }) => {
    const room = getRoom(roomCode);
    if (!room || !room.gameState) return;

    const res = rollForTurnOrder(room.gameState, socket.id);
    if (!res.ok) {
      socket.emit('error_message', { message: res.error || 'Không thể tung lúc này.' });
      return;
    }
    res.events.forEach((e) => room.gameState!.logs.push(e));
    broadcastState(roomCode, res.events[res.events.length - 1]);
  });
```

Thêm import `rollForTurnOrder` từ `./game/engine/turnOrder`.

Lưu ý: `broadcastState` gọi `armTurnTimer`, và Step 5 đã đảm bảo nó return sớm khi còn ở pha `turn_order`. Khi vòng cuối chốt xong, `phase` thành `'playing'` nên timer được arm đúng lúc.

- [ ] **Step 7: `leaveRoom` không được phá sản người chơi trong pha xếp lượt**

Trong `backend/src/game/gameManager.ts`, sửa khối dòng 171-185:

```ts
  let gameStateUpdate: GameState | null = null;
  if (room.gameStarted && room.gameState && playerIndex !== -1) {
    if (room.gameState.phase === 'turn_order') {
      // Chưa vào trận thật — loại khỏi pha xếp lượt, KHÔNG tuyên bố phá sản
      room.gameState.logs.push(`[KẾT NỐI] ${playerWhoLeftName} đã thoát khi đang chọn thứ tự lượt.`);
      removeFromTurnOrder(room.gameState, socketId);
      gameStateUpdate = room.gameState;
    } else {
      const playerInGame = room.gameState.players.find(p => p.id === socketId);
      if (playerInGame && !playerInGame.isBankrupt) {
        room.gameState.logs.push(`[KẾT NỐI] ${playerWhoLeftName} đã thoát khỏi phòng.`);
        const activeIdx = room.gameState.players.findIndex(p => p.id === socketId);
        if (activeIdx !== -1) {
          room.gameState.activePlayerIndex = activeIdx;
          declareBankruptcy(room.gameState);
          gameStateUpdate = room.gameState;
        }
      }
    }
  }

  // Còn dưới 2 người trong pha xếp lượt → huỷ ván, cả phòng về lobby
  if (room.gameStarted && room.gameState?.phase === 'turn_order' && room.gameState.players.length < 2) {
    room.gameStarted = false;
    room.gameState = null;
    gameStateUpdate = null;
  }
```

Thêm import `removeFromTurnOrder` từ `./engine/turnOrder`.

- [ ] **Step 8: Khai báo hằng số event**

Trong `backend/src/realtime/events.ts`, thêm vào nhóm client→server:

```ts
    ROLL_TURN_ORDER: 'roll_turn_order',
```

- [ ] **Step 9: Chạy toàn bộ test + tsc + boot**

Run: `cd backend && npm test && npx tsc --noEmit && timeout 8 npm run dev`
Expected: test xanh, tsc sạch, server in ra dòng khởi động không lỗi.

- [ ] **Step 10: Commit**

```bash
git add backend/src/index.ts backend/src/game/gameManager.ts backend/src/game/engine/turnOrder.ts backend/src/realtime/events.ts backend/test/turnOrderFlow.integration.test.ts
git commit -m "feat: noi socket pha xep luot, chan timer va xu ly thoat giua pha"
```

---

### Task 8: Màn hình xếp lượt (Frontend)

**Files:**
- Create: `frontend/src/components/TurnOrderScreen.tsx`
- Modify: `frontend/src/types/game.ts`, `frontend/src/hooks/useSocket.ts`, `frontend/src/App.tsx`

**Interfaces:**
- Consumes: `gameState.phase`, `gameState.turnOrder` từ Task 6/7; event `roll_turn_order`.
- Produces: `rollTurnOrder()` trong `useSocket`.

- [ ] **Step 1: Mirror kiểu sang FE**

Trong `frontend/src/types/game.ts`, thêm (giống hệt backend):

```ts
export type GamePhase = 'turn_order' | 'playing';

export interface TurnOrderRoll {
  playerId: string;
  dice: [number, number];
  total: number;
  round: number;
}

export interface TurnOrderState {
  round: number;
  pending: string[];
  rolls: TurnOrderRoll[];
  finalOrder: string[] | null;
}
```

Thêm vào `interface GameState`:

```ts
  phase: GamePhase;
  turnOrder: TurnOrderState | null;
```

- [ ] **Step 2: Thêm action vào `useSocket`**

Trong `frontend/src/hooks/useSocket.ts`, cạnh các action khác:

```ts
  const rollTurnOrder = () => {
    if (roomCode) {
      playClickSound();
      socketRef.current?.emit('roll_turn_order', { roomCode });
    }
  };
```

Thêm `rollTurnOrder` vào object return của hook.

- [ ] **Step 3: Tạo màn hình xếp lượt**

`frontend/src/components/TurnOrderScreen.tsx`:

```tsx
import { Dices, Crown } from 'lucide-react';
import type { GameState } from '../types/game';

interface TurnOrderScreenProps {
  gameState: GameState;
  playerId: string;
  rollTurnOrder: () => void;
}

/**
 * Pha tiền trận: mọi người tung xúc xắc để xếp thứ tự lượt.
 * Cao nhất đi đầu; hoà thì chỉ nhóm hoà tung lại.
 */
export function TurnOrderScreen({ gameState, playerId, rollTurnOrder }: TurnOrderScreenProps) {
  const to = gameState.turnOrder;
  if (!to) return null;

  const myTurnToRoll = to.pending.includes(playerId);
  const rollOf = (id: string) =>
    to.rolls.filter((r) => r.playerId === id).sort((a, b) => b.round - a.round)[0];

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 bg-slate-950">
      <div className="w-full max-w-md bg-slate-900 border border-indigo-700/40 rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-4 flex items-center gap-3">
          <Dices className="w-6 h-6 text-white" aria-hidden="true" />
          <div>
            <h2 className="text-base font-black text-white">Xác định thứ tự chơi</h2>
            <p className="text-[11px] text-white/70 font-medium">
              Điểm cao nhất đi trước{to.round > 1 ? ` · Vòng ${to.round} (phá hoà)` : ''}
            </p>
          </div>
        </div>

        <div className="p-4 space-y-2">
          {gameState.players.map((p) => {
            const r = rollOf(p.id);
            const waiting = to.pending.includes(p.id);
            return (
              <div
                key={p.id}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                  waiting ? 'border-slate-700 bg-slate-950/40' : 'border-emerald-800/40 bg-emerald-950/20'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: p.color }} />
                <span className="text-sm font-bold text-slate-200 flex-1 truncate">
                  {p.name}
                  {p.id === playerId && <span className="text-[11px] text-indigo-400 ml-1">(bạn)</span>}
                </span>
                {waiting ? (
                  <span className="text-[11px] text-slate-500 font-medium">đang chờ tung…</span>
                ) : r ? (
                  <span className="text-sm font-black text-emerald-400 font-mono">
                    {r.dice[0]} + {r.dice[1]} = {r.total}
                  </span>
                ) : null}
              </div>
            );
          })}

          {to.finalOrder && (
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300 bg-amber-950/30 border border-amber-800/40 rounded-lg px-3 py-2">
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {gameState.players[0]?.name} đi trước! Đang vào bàn…
              </span>
            </div>
          )}

          <button
            onClick={rollTurnOrder}
            disabled={!myTurnToRoll}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-sm font-black text-white transition-colors"
          >
            <Dices className="w-4 h-4" aria-hidden="true" />
            {myTurnToRoll ? 'Tung xúc xắc' : 'Đang chờ người khác tung…'}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Gắn vào `App.tsx`**

Trong `frontend/src/App.tsx`, ngay trước phần render bàn cờ (sau khi đã xác định `gameState` tồn tại và game đã bắt đầu), thêm:

```tsx
  if (gameState && gameState.phase === 'turn_order') {
    return (
      <TurnOrderScreen
        gameState={gameState}
        playerId={playerId}
        rollTurnOrder={rollTurnOrder}
      />
    );
  }
```

Thêm import `TurnOrderScreen` và lấy `rollTurnOrder` từ `useSocket`.

- [ ] **Step 5: Kiểm chứng bằng mắt (2 tab)**

Run: backend `npm run dev`, frontend `npm run dev`. Mở 2 tab, tạo + vào cùng phòng, host bấm Bắt đầu.
Expected:
- Cả 2 tab hiện màn xếp lượt, nút chỉ bật cho người chưa tung.
- Tung xong cả hai → hiện thứ tự rồi tự vào bàn.
- Người đi trước đúng là người điểm cao hơn.

- [ ] **Step 6: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build && npx vitest run`
Expected: cả ba exit 0 / xanh.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/TurnOrderScreen.tsx frontend/src/types/game.ts frontend/src/hooks/useSocket.ts frontend/src/App.tsx
git commit -m "feat: man hinh tung xuc sac xep thu tu luot dau game"
```

---

### Task 9: Engine `airport.ts`

**Files:**
- Create: `backend/src/game/engine/airport.ts`
- Create: `backend/test/airport.test.ts`
- Modify: `backend/src/game/types.ts`

**Interfaces:**
- Produces:
  - `AIRPORT_TILE_ID = 20`, `AIRPORT_FEE = 100`
  - `airportTargets(state: GameState, playerId: string): number[]`
  - `flyTo(state: GameState, tileId: number): { ok: boolean; error?: string; events: string[] }`
  - `HouseRules.airportMode: boolean`
  - `ActionRequired` thêm `'airport_choice'`; `ModalType` thêm `'airport'`
  - `ModalPayload` thêm `validTargets?: number[]`, `airportFee?: number`

- [ ] **Step 1: Thêm kiểu vào `types.ts`**

`backend/src/game/types.ts`:
- Trong `HouseRules`, thêm `airportMode: boolean;  // true = ô 20 thành sân bay thay Bãi Đỗ Xe`
- Trong `DEFAULT_ROOM_SETTINGS.houseRules`, thêm `airportMode: true,`
- Trong `ModalType`, thêm `| 'airport'`
- Trong `ActionRequired`, thêm `| 'airport_choice'`
- Trong `ModalPayload`, thêm `validTargets?: number[];` và `airportFee?: number;`

- [ ] **Step 2: Viết test đỏ**

Tạo `backend/test/airport.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { airportTargets, flyTo, AIRPORT_FEE } from '../src/game/engine/airport';
import { GameState, TileState, Player } from '../src/game/types';

function tile(id: number, ownerId: string | null = null): TileState {
  return { id, ownerId, houses: 0, hotel: false, mortgaged: false, ownerVisits: 0 };
}
function player(id: string, money: number, position = 20): Player {
  return { id, name: id, money, position, isBankrupt: false, inJail: false,
    jailTurns: 0, color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default' };
}
function makeState(tiles: TileState[], money = 500): GameState {
  return { players: [player('p1', money)], activePlayerIndex: 0, tiles, logs: [] } as unknown as GameState;
}

describe('airportTargets — ô bay được', () => {
  it('gồm đất trống và đất của chính mình', () => {
    const state = makeState([tile(1, null), tile(3, 'p1'), tile(6, 'p2')]);
    const targets = airportTargets(state, 'p1');
    expect(targets).toContain(1);
    expect(targets).toContain(3);
    expect(targets).not.toContain(6); // đất đối thủ
  });

  it('gồm nhà ga và tiện ích', () => {
    const state = makeState([tile(5, null), tile(12, 'p1')]);
    const targets = airportTargets(state, 'p1');
    expect(targets).toContain(5);  // nhà ga
    expect(targets).toContain(12); // tiện ích
  });

  it('loại ô thuế, cơ hội, tù, GO', () => {
    const state = makeState([tile(0), tile(4), tile(7), tile(10), tile(30)]);
    expect(airportTargets(state, 'p1')).toEqual([]);
  });

  it('rỗng khi mọi đất đều của đối thủ', () => {
    const state = makeState([tile(1, 'p2'), tile(3, 'p2')]);
    expect(airportTargets(state, 'p1')).toEqual([]);
  });
});

describe('flyTo', () => {
  it('trừ đúng $100 và dịch chuyển', () => {
    const state = makeState([tile(1, null)], 500);
    const res = flyTo(state, 1);
    expect(res.ok).toBe(true);
    expect(state.players[0].position).toBe(1);
    expect(state.players[0].money).toBe(500 - AIRPORT_FEE);
  });

  it('từ chối khi không đủ tiền vé', () => {
    const state = makeState([tile(1, null)], 50);
    const res = flyTo(state, 1);
    expect(res.ok).toBe(false);
    expect(state.players[0].position).toBe(20);
  });

  it('từ chối bay vào đất đối thủ', () => {
    const state = makeState([tile(6, 'p2')], 500);
    expect(flyTo(state, 6).ok).toBe(false);
  });

  it('không cộng thưởng đi qua GO', () => {
    const state = makeState([tile(1, null)], 500);
    flyTo(state, 1);
    // bay từ ô 20 về ô 1 là "đi qua GO" nếu đi bộ, nhưng bay thì không thưởng
    expect(state.players[0].money).toBe(400);
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận đỏ**

Run: `cd backend && npx vitest run test/airport.test.ts`
Expected: FAIL — không tìm thấy module `airport`.

- [ ] **Step 4: Implement**

Tạo `backend/src/game/engine/airport.ts`:

```ts
// ============================================================
// Ô Máy Bay (ô 20, thay Bãi Đỗ Xe khi bật house rule airportMode).
// Trả $100 để bay tới bất kỳ ô mua được nào đang trống hoặc của chính mình.
// Bay KHÔNG tính đi qua GO — đây là dịch chuyển, không phải đi bộ.
// ============================================================
import { GameState } from '../types';
import { getTile } from '../board';

export const AIRPORT_TILE_ID = 20;
export const AIRPORT_FEE = 100;

const BUYABLE = new Set(['property', 'railroad', 'utility']);

/** Danh sách ô người chơi được phép bay tới. */
export function airportTargets(state: GameState, playerId: string): number[] {
  return state.tiles
    .filter((ts) => {
      if (!BUYABLE.has(getTile(ts.id).type)) return false;
      return ts.ownerId === null || ts.ownerId === playerId;
    })
    .map((ts) => ts.id);
}

/**
 * Trừ tiền vé và dịch chuyển người chơi hiện tại tới `tileId`.
 * KHÔNG tự xử lý hậu quả ô đích — caller (gameEngine) gọi announceTileLanding.
 */
export function flyTo(
  state: GameState,
  tileId: number,
): { ok: boolean; error?: string; events: string[] } {
  const player = state.players[state.activePlayerIndex];

  if (!airportTargets(state, player.id).includes(tileId)) {
    return { ok: false, error: 'Chỉ bay được tới đất trống hoặc đất của bạn.', events: [] };
  }
  if (player.money < AIRPORT_FEE) {
    return {
      ok: false,
      error: `Không đủ tiền vé — thiếu $${AIRPORT_FEE - player.money}.`,
      events: [],
    };
  }

  player.money -= AIRPORT_FEE;
  player.position = tileId;

  return {
    ok: true,
    events: [`${player.name} bay tới [${getTile(tileId).name}] (vé $${AIRPORT_FEE}).`],
  };
}
```

- [ ] **Step 5: Chạy test, xác nhận xanh**

Run: `cd backend && npx vitest run test/airport.test.ts`
Expected: PASS cả 8 test.

- [ ] **Step 6: Chạy toàn bộ test + tsc**

Run: `cd backend && npm test && npx tsc --noEmit`
Expected: xanh. Test cũ nào dựng `HouseRules` thủ công sẽ cần thêm `airportMode`.

- [ ] **Step 7: Commit**

```bash
git add backend/src/game/engine/airport.ts backend/test/airport.test.ts backend/src/game/types.ts
git commit -m "feat: engine o may bay - bay toi dat trong hoac dat cua minh voi ve 100"
```

---

### Task 10: Nối socket cho ô máy bay

**Files:**
- Modify: `backend/src/game/gameEngine.ts:254-265` (case `'parking'`), thêm facade
- Modify: `backend/src/index.ts` (handler mới)
- Modify: `backend/src/realtime/events.ts`
- Test: `backend/test/airportFlow.integration.test.ts` (tạo mới)

**Interfaces:**
- Consumes: `airportTargets`, `flyTo`, `AIRPORT_TILE_ID`, `AIRPORT_FEE` từ Task 9; `broadcastState` từ Task 1.
- Produces:
  - `takeFlight(state, tileId): { state; event; ok }` trong `gameEngine.ts`
  - `skipFlight(state): { state; event; ok }`
  - socket event `take_flight` ({ roomCode, tileId }), `skip_flight` ({ roomCode })

- [ ] **Step 1: Viết test đỏ**

Tạo `backend/test/airportFlow.integration.test.ts`:

```ts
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
```

- [ ] **Step 2: Chạy test, xác nhận đỏ**

Run: `cd backend && npx vitest run test/airportFlow.integration.test.ts`
Expected: FAIL — `takeFlight` chưa tồn tại.

- [ ] **Step 3: Sửa case `'parking'` trong `announceTileLanding`**

Trong `backend/src/game/gameEngine.ts`, thay case `'parking'` (dòng 254-265):

```ts
    case 'parking': {
      // House rule airportMode: ô 20 thành sân bay, trả vé để bay tới đất trống / đất của mình.
      if (state.settings.houseRules.airportMode) {
        const targets = airportTargets(state, player.id);
        state.currentActionRequired = 'airport_choice';
        state.activeModal = 'airport';
        state.modalPayload = { tileId: tile.id, validTargets: targets, airportFee: AIRPORT_FEE };
        break;
      }
      // Luật cũ: hũ jackpot là thưởng thụ động → cộng ngay, không hoãn.
      if (state.settings.houseRules.freeParkingJackpot && state.freeParkingPot > 0) {
        const pot = state.freeParkingPot;
        player.money += pot;
        state.freeParkingPot = 0;
        state.logs.push(`${player.name} đáp Bãi Đỗ Xe và nhận hũ jackpot $${pot}!`);
      }
      clearModals(state);
      break;
    }
```

Thêm import: `import { airportTargets, flyTo, AIRPORT_FEE } from './engine/airport';`

- [ ] **Step 4: Thêm facade `takeFlight` / `skipFlight`**

Trong `backend/src/game/gameEngine.ts`, thêm sau `finishBuild`:

```ts
// ---------- Ô Máy Bay ----------

/** Trả vé và bay tới `tileId`, rồi xử lý ô đích như đáp thường. */
export function takeFlight(state: GameState, tileId: number): { state: GameState; event: string; ok: boolean } {
  if (state.currentActionRequired !== 'airport_choice') {
    return { state, event: 'Bạn không ở sân bay lúc này.', ok: false };
  }
  const player = state.players[state.activePlayerIndex];
  const res = flyTo(state, tileId);
  if (!res.ok) {
    return { state, event: res.error || 'Không thể bay.', ok: false };
  }
  res.events.forEach((e) => state.logs.push(e));

  // Xử lý ô đích y như đáp thường: đất trống → modal mua, đất mình → modal xây
  clearModals(state);
  announceTileLanding(state, player, getTile(tileId));

  return { state, event: res.events[0], ok: true };
}

/** Từ chối bay — đóng modal sân bay. */
export function skipFlight(state: GameState): { state: GameState; event: string; ok: boolean } {
  const player = state.players[state.activePlayerIndex];
  clearModals(state);
  const event = `${player.name} không đi máy bay.`;
  state.logs.push(event);
  return { state, event, ok: true };
}
```

- [ ] **Step 5: Chạy test, xác nhận xanh**

Run: `cd backend && npx vitest run test/airportFlow.integration.test.ts`
Expected: PASS cả 4 test.

- [ ] **Step 6: Thêm handler socket**

Trong `backend/src/index.ts`, thêm sau handler `build_house`:

```ts
  // 6c. Ô Máy Bay — bay tới ô đã chọn
  socket.on('take_flight', ({ roomCode, tileId }) => {
    const room = getRoom(roomCode);
    if (!room || !room.gameState) return;

    const activePlayer = room.gameState.players[room.gameState.activePlayerIndex];
    if (activePlayer.id !== socket.id) {
      socket.emit('error_message', { message: 'Không phải lượt chơi của bạn!' });
      return;
    }

    const { state, event, ok } = takeFlight(room.gameState, tileId);
    room.gameState = state;
    if (!ok) {
      socket.emit('error_message', { message: event });
      return;
    }
    broadcastState(roomCode, event);
  });

  // 6d. Ô Máy Bay — từ chối bay
  socket.on('skip_flight', ({ roomCode }) => {
    const room = getRoom(roomCode);
    if (!room || !room.gameState) return;

    const activePlayer = room.gameState.players[room.gameState.activePlayerIndex];
    if (activePlayer.id !== socket.id) return;

    const { state, event } = skipFlight(room.gameState);
    room.gameState = state;
    broadcastState(roomCode, event);
  });
```

Thêm import `takeFlight`, `skipFlight` từ `./game/gameEngine`.

- [ ] **Step 7: Khai báo hằng số event**

Trong `backend/src/realtime/events.ts`, thêm:

```ts
    TAKE_FLIGHT: 'take_flight',
    SKIP_FLIGHT: 'skip_flight',
```

- [ ] **Step 8: Chạy toàn bộ test + tsc + boot**

Run: `cd backend && npm test && npx tsc --noEmit && timeout 8 npm run dev`
Expected: test xanh, tsc sạch, server boot không lỗi.

- [ ] **Step 9: Commit**

```bash
git add backend/src/game/gameEngine.ts backend/src/index.ts backend/src/realtime/events.ts backend/test/airportFlow.integration.test.ts
git commit -m "feat: noi socket o may bay - bay hoac bo qua"
```

---

### Task 11: UI ô máy bay + toggle lobby

**Files:**
- Create: `frontend/src/components/modals/AirportModal.tsx`
- Modify: `frontend/src/types/game.ts`, `frontend/src/hooks/useSocket.ts`
- Modify: `frontend/src/components/Board.tsx` (nhánh desktop + nhánh mobile)
- Modify: `frontend/src/components/GameLobby.tsx`

**Interfaces:**
- Consumes: `ShortfallWarning` từ Task 4; `validTargets`/`airportFee` trong `modalPayload` từ Task 10.
- Produces: `takeFlight(tileId)`, `skipFlight()` trong `useSocket`.

- [ ] **Step 1: Mirror kiểu sang FE**

Trong `frontend/src/types/game.ts`:
- `HouseRules` thêm `airportMode: boolean;`
- `ModalType` thêm `| 'airport'`
- `ActionRequired` thêm `| 'airport_choice'`
- `ModalPayload` thêm `validTargets?: number[];` và `airportFee?: number;`

- [ ] **Step 2: Thêm action vào `useSocket`**

```ts
  const takeFlight = (tileId: number) => {
    if (roomCode) {
      playClickSound();
      socketRef.current?.emit('take_flight', { roomCode, tileId });
    }
  };

  const skipFlight = () => {
    if (roomCode) {
      playClickSound();
      socketRef.current?.emit('skip_flight', { roomCode });
    }
  };
```

Thêm cả hai vào object return.

- [ ] **Step 3: Tạo `AirportModal`**

`frontend/src/components/modals/AirportModal.tsx`:

```tsx
import { useState } from 'react';
import { Plane, X } from 'lucide-react';
import type { GameState, TileMetadata } from '../../types/game';
import { ShortfallWarning } from '../hud/ShortfallWarning';
import boardDataRaw from '../../data/board.json';

const boardData = boardDataRaw as TileMetadata[];

interface AirportModalProps {
  gameState: GameState;
  validTargets: number[];
  fee: number;
  onFly: (tileId: number) => void;
  onSkip: () => void;
}

/**
 * Ô Máy Bay: trả vé để bay tới đất trống hoặc đất của chính mình.
 * Dùng chung cho desktop và mobile (mobile bọc trong BottomSheet).
 */
export function AirportModal({ gameState, validTargets, fee, onFly, onSkip }: AirportModalProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const activePlayer = gameState.players[gameState.activePlayerIndex];
  if (!activePlayer) return null;

  const canAfford = activePlayer.money >= fee;
  const noTargets = validTargets.length === 0;

  return (
    <div className="w-full max-w-[460px] mx-auto bg-slate-900 border border-sky-700/40 rounded-2xl shadow-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-4 flex items-center gap-3">
        <Plane className="w-6 h-6 text-white" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-black text-white">Sân bay</h2>
          <p className="text-[11px] text-white/70 font-medium">
            Vé ${fee.toLocaleString()} — bay tới đất trống hoặc đất của bạn
          </p>
        </div>
      </div>

      <div className="px-5 py-4 space-y-3">
        <ShortfallWarning need={fee} have={activePlayer.money} label="mua vé" />

        {noTargets ? (
          <p className="text-xs text-amber-400 font-medium bg-amber-950/30 border border-amber-800/30 rounded-lg px-3 py-2">
            Không còn ô nào bay được — mọi đất đều đã thuộc về đối thủ.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto pr-1">
            {validTargets.map((id) => {
              const meta = boardData.find((t) => t.id === id);
              const ts = gameState.tiles.find((t) => t.id === id);
              const mine = ts?.ownerId === activePlayer.id;
              return (
                <button
                  key={id}
                  onClick={() => setSelected(id)}
                  className={`text-left px-2.5 py-2 rounded-lg border text-[11px] font-bold transition-colors min-h-[44px] ${
                    selected === id
                      ? 'border-sky-400 bg-sky-900/40 text-sky-200'
                      : 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="block truncate">{meta?.name ?? `Ô ${id}`}</span>
                  <span className={`text-[10px] font-medium ${mine ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {mine ? 'Đất của bạn' : 'Đất trống'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            onClick={onSkip}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-bold text-slate-300 min-h-[44px]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Không bay
          </button>
          <button
            onClick={() => selected !== null && onFly(selected)}
            disabled={selected === null || !canAfford || noTargets}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-xs font-bold text-white min-h-[44px]"
          >
            <Plane className="w-3.5 h-3.5" aria-hidden="true" />
            Bay (-${fee.toLocaleString()})
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Gắn vào `Board.tsx`**

Trong `frontend/src/components/Board.tsx`, ngay cạnh nhánh `build_houses` (dòng ~333), thêm:

```tsx
    // SÂN BAY: chỉ active player mới thấy
    if (modalType === 'airport' && isMyTurn) {
      return (
        <AirportModal
          gameState={gameState}
          validTargets={gameState.modalPayload?.validTargets ?? []}
          fee={gameState.modalPayload?.airportFee ?? 100}
          onFly={takeFlight}
          onSkip={skipFlight}
        />
      );
    }
```

Thêm `takeFlight`/`skipFlight` vào props của `Board` và truyền xuống từ `App.tsx`. Thêm dòng spectator trong khối `if (!isMyTurn)`:

```tsx
      } else if (modalType === 'airport') {
        spectatorMsg = `${activePlayer?.name} đang ở sân bay, chọn nơi để bay...`;
        specClass = 'text-sky-400';
      }
```

Vì khối `renderCenterStage` này dùng chung cho cả desktop và mobile (mobile bọc trong BottomSheet ở `renderMobileHud`), không cần code riêng cho mobile.

- [ ] **Step 5: Toggle lobby + khoá jackpot khi bật sân bay**

Trong `frontend/src/components/GameLobby.tsx`:
- Thêm `airportMode: true` vào object `houseRules` mặc định ở dòng 40.
- Thêm toggle mới cạnh các toggle house rule khác:

```tsx
<Toggle
  label="Ô Máy Bay (thay Bãi Đỗ Xe)"
  hint="Đáp ô 20 được trả $100 để bay tới đất trống hoặc đất của mình."
  checked={settings.houseRules.airportMode}
  onChange={(v) => updateRoomSettings({ houseRules: { ...settings.houseRules, airportMode: v } })}
/>
```

(Dùng đúng component toggle sẵn có trong file, không tạo mới.)

- Khoá toggle jackpot khi sân bay bật — sửa toggle `freeParkingJackpot`:

```tsx
  disabled={settings.houseRules.airportMode}
```

kèm dòng giải thích khi bị khoá:

```tsx
{settings.houseRules.airportMode && (
  <p className="text-[11px] text-slate-500">
    Hũ Bãi Đỗ Xe tắt khi bật Ô Máy Bay — cùng một ô nên không thu hũ được.
  </p>
)}
```

- [ ] **Step 6: Kiểm chứng bằng mắt (2 tab, cả 2 kích thước màn hình)**

Run: backend `npm run dev`, frontend `npm run dev`.
Expected:
- Đáp ô 20 → hiện modal sân bay với danh sách ô.
- Chọn ô trống → bay → hiện modal mua, tiền giảm đúng $100.
- Bay về đất mình → hiện modal xây.
- Thu nhỏ cửa sổ < 768px: modal hiện trong BottomSheet, nút cao ≥ 44px, danh sách cuộn được.
- Tiền < $100 → nút Bay khoá kèm dòng "thiếu $X".

- [ ] **Step 7: Kiểm tra biên dịch**

Run: `cd frontend && npx tsc -b && npx vite build && npx vitest run`
Expected: cả ba exit 0 / xanh.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/components/modals/AirportModal.tsx frontend/src/components/Board.tsx frontend/src/components/GameLobby.tsx frontend/src/hooks/useSocket.ts frontend/src/types/game.ts frontend/src/App.tsx
git commit -m "feat: UI o may bay + toggle lobby, khoa hu jackpot khi bat san bay"
```

---

## Kiểm thử cuối (sau cả 11 task)

- [ ] `cd backend && npm test` — toàn bộ xanh
- [ ] `cd backend && npx tsc --noEmit` — sạch
- [ ] `cd frontend && npx tsc -b && npx vite build && npx vitest run` — xanh
- [ ] Kiểm thử tay 2 tab, chạy hết một ván ngắn:
  - Xếp lượt có hoà (tung lại) → vào bàn đúng thứ tự
  - Mua đất → xây tới 4 nhà → đáp lại → lên khách sạn
  - Bấm xây khi kho cạn → **hiện lỗi rõ ràng**, không im lặng
  - Đáp ô 20 → bay về đất mình → xây
  - Ô chưa mua không hiện tiền; mua xong hiện `Thuê $X`
  - Thiếu tiền ở mọi tình huống đều hiện số tiền thiếu
  - Thoát 1 tab giữa pha xếp lượt → không treo
- [ ] Cập nhật `docs/RULES.md` (ô Máy Bay, kho 64/24, xếp lượt đầu game) và `docs/PROGRESS.md`
