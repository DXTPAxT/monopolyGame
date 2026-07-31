# Spec — Sửa bug xây nhà + Thứ tự lượt + Hiển thị tiền + Ô Máy Bay

> Ngày: 2026-07-31 · Trạng thái: đã duyệt thiết kế, chờ triển khai
> Liên quan: `docs/RULES.md`, `docs/PROGRESS.md`

## Mục tiêu

Năm hạng mục độc lập, gộp chung vì đều chạm luồng lượt chơi và HUD:

| Mã | Hạng mục |
|----|----------|
| A | Sửa bug "thi thoảng không xây được nhà" |
| B | Tung xúc sắc đầu game để xếp thứ tự lượt |
| C | Luôn hiện số tiền còn thiếu khi không đủ tiền (mobile + PC) |
| D | Ô trên bàn hiện tiền thuê (tiền mất khi đáp) thay vì giá mua |
| E | Đổi ô Bãi Đỗ Xe (ô 20) thành ô Máy Bay |

---

## A — Sửa bug xây nhà

### Chẩn đoán

Triệu chứng: bấm "Xây", nghe tiếng búa, nhà không lên, **không có thông báo lỗi nào**.

Chuỗi nhân quả:

1. `buildHouse` (engine) từ chối và trả `{ ok: false, error }`.
2. Facade `gameEngine.buildHouse` nuốt cờ `ok`, chỉ trả `{ state, event }` với `event` = câu lỗi.
3. Handler `build_house` (`backend/src/index.ts:230`) broadcast `game_state_update` kèm `lastEvent` — **không** emit `error_message`.
4. FE `useSocket.ts:87` destructure `({ gameState })`, **bỏ hẳn `lastEvent`**.
5. `Board.tsx:340` phát tiếng búa **trước** khi server trả lời.

→ Lỗi biến mất hoàn toàn giữa tầng 3 và 4.

Hai lý do khiến engine từ chối mà UI không hề biểu thị:

- **Kho nhà cạn** (`HOUSE_TOTAL = 32`). Luật hiện tại cho xây thẳng 4 nhà khi đáp, không cần trọn nhóm màu → **chỉ 8 ô xây đầy là hết kho**. `BuildModal` không hề kiểm tra kho.
- **Turn timer cắt lượt giữa chừng** (chỉ chế độ Nhanh). Deadline tính từ **đầu lượt**, nên xem animation xúc xắc + đọc thẻ xong là gần hết giờ.

### Giải pháp

**A1 — Lỗi phải nổi lên.** `gameEngine.buildHouse` trả thêm `ok: boolean`. Handler thất bại → `socket.emit('error_message', { message })` rồi `return`, không broadcast. Áp cùng khuôn cho `sell_house`, `mortgage_tile`, `unmortgage_tile`, `sell_deed`.

**A2 — FE nghe lỗi + tiếng đúng lúc.** `useSocket` nhận `lastEvent`. Tiếng búa chuyển sang phát khi log xác nhận có "đã xây", bỏ phát lạc quan lúc click.

**A3 — Nới kho.** `HOUSE_TOTAL` 32 → **64**, `HOTEL_TOTAL` 12 → **24**. `BuildModal` hiện "Kho: còn N nhà" và khoá nút khi cạn.

**A4 — Timer đổi nghĩa: "không hoạt động" thay vì "từ đầu lượt".**

> Bản thiết kế đầu tiên định thêm guard `activeModal === 'build_houses'` vào timer.
> **Sai** — timer tự `armTurnTimer` lại ở cuối, nên cứ 30s lại bỏ qua, lượt treo vĩnh viễn.

Thay bằng: helper `broadcastState(roomCode, event)` gộp emit + re-arm timer, gọi từ mọi handler có hành động người chơi. Ai đang thao tác thì deadline lùi ra; ai bỏ đi mới bị cắt lượt.

**A5 — Timer không được chạy trong pha `turn_order`.** `armTurnTimer` return sớm khi `phase !== 'playing'`.

---

## B — Tung xúc sắc xếp thứ tự lượt

### Luật

Mọi người tung 2 xúc sắc, **mỗi người tự bấm nút của mình**. Tổng cao nhất đi đầu, giảm dần. Hoà → **chỉ nhóm bị hoà tung lại** ở vòng sau, giữ nguyên khối thứ hạng. Lặp tới khi hết hoà.

### Mô hình

```ts
export type GamePhase = 'turn_order' | 'playing';

export interface TurnOrderRoll {
  playerId: string;
  dice: [number, number];
  total: number;
  round: number;
}

export interface TurnOrderState {
  round: number;              // bắt đầu từ 1
  pending: string[];          // playerId chưa tung trong vòng này
  rolls: TurnOrderRoll[];     // toàn bộ lịch sử tung
  finalOrder: string[] | null; // null = chưa chốt
}
```

`GameState` thêm `phase: GamePhase` và `turnOrder: TurnOrderState | null`.

### Luồng

1. Host bấm "Bắt đầu" → `initializeGame` đặt `phase='turn_order'`, `turnOrder={round:1, pending:[mọi id], rolls:[], finalOrder:null}`. **Không** arm timer.
2. Mỗi người thấy màn hình xếp lượt; nút "Tung" bật nếu id mình ∈ `pending`.
3. `roll_turn_order` → engine `rollForTurnOrder(state, playerId)`: tung, ghi `rolls`, bỏ khỏi `pending`.
4. `pending` rỗng → `resolveTurnOrderRound(state)`:
   - Xếp giảm dần theo `total` của vòng mới nhất, **trong phạm vi khối đang xét**.
   - Còn khối nào ≥ 2 người cùng điểm → `round += 1`, `pending` = đúng những người đó.
   - Hết hoà → `finalOrder` chốt, sắp lại `state.players` theo thứ tự đó, `activePlayerIndex = 0`, `phase='playing'`, rồi mới arm timer.

Sắp lại mảng `players` an toàn: `initializeGame` tạo bản sao mới, và mọi tham chiếu khác (`tiles.ownerId`, `pendingPayment`, reconnect registry) đều theo `playerId`, không theo index.

### Người thoát giữa pha xếp lượt

`leaveRoom` hiện gọi `declareBankruptcy` khi `gameStarted` — sai trong pha này và làm `pending` không bao giờ rỗng → **treo game vĩnh viễn**. Xử lý:

- Loại id khỏi `turnOrder.pending` và `turnOrder.rolls`.
- Còn < 2 người → huỷ ván, `gameStarted=false`, `gameState=null`, cả phòng về lobby.
- `pending` rỗng sau khi loại → resolve như thường.
- **Không** gọi `declareBankruptcy` khi `phase === 'turn_order'`.

---

## C — Luôn hiện số tiền còn thiếu

Một component dùng chung, dùng cho **cả layout mobile và desktop**:

```tsx
// frontend/src/components/hud/ShortfallWarning.tsx
export function ShortfallWarning({ need, have }: { need: number; have: number })
// Không render gì nếu have >= need.
// Ngược lại: "Không đủ tiền — thiếu $X" (role="alert")
```

Điểm gắn:

| Nơi | Hiện trạng |
|-----|-----------|
| Mua đất — `Board.tsx:422`, `InteractiveModal.tsx:212` | đã có, đổi sang dùng chung |
| Xây nhà — `BuildModal.tsx:56` | đã có, đổi sang dùng chung |
| Trả tiền thuê | **thiếu** |
| Trả thuế | **thiếu** |
| Nộp phạt ra tù $50 | **thiếu** |
| Chuộc đất (unmortgage) | **thiếu** |
| Gom tiền trả nợ — `CenterStageControls.tsx:141` | báo suông, **không có số** |
| `Board.tsx:580` | báo suông, **không có số** |
| Vé máy bay $100 (hạng mục E) | mới |

---

## D — Ô hiện tiền thuê thay giá mua

Bàn 2D (`Cell.tsx:317,339`) đã đúng: chỉ hiện `Thuê: $X` khi `tileState.ownerId` khác null.

Thủ phạm là bàn 3D — `GameBoard3D.tsx:224` vẽ `$${tile.price}` lên texture **vô điều kiện**, và texture chỉ sinh từ metadata nên không bao giờ đổi theo chủ sở hữu.

Sửa:

- `makeTileTexture` nhận thêm `rentLabel?: number | string`.
- **Chưa ai mua → không vẽ số nào.** Có chủ → vẽ `Thuê $X`, tự đổi theo số nhà/khách sạn.
- Ô Thuế **vẫn hiện số** — đó đúng là tiền mất khi đáp vào.
- Thêm `rentLabel` vào dep của `useMemo` (`GameBoard3D.tsx:614-617`).
- **Thêm `dispose()` texture cũ.** Hiện chưa có; vô hại vì texture gần như không đổi, nhưng khi gắn tiền thuê vào dep thì mỗi lần xây nhà sinh 1 texture mới → rò GPU thật.

Ô tiện ích trả `'4x'`/`'10x'` (chuỗi, xem `Board.tsx:813`) nên **không** phụ thuộc xúc xắc → texture không regenerate mỗi lần đổ. Không cần xử lý thêm.

---

## E — Ô Máy Bay (ô 20)

### Luật

House rule `airportMode`, **mặc định BẬT**. Để dạng toggle vì hũ jackpot Free Parking gắn vào đúng ô này.

- Đáp ô 20 → modal: **Bay ($100)** hoặc **Không bay**.
- Chọn Bay → chọn ô đích trong danh sách hợp lệ.
- **Ô đích hợp lệ**: `property` / `railroad` / `utility` mà `ownerId === null` **hoặc** `ownerId === chính mình`. Không bay vào ô Thuế / Cơ Hội / Quỹ / Tù / GO.
- Trừ $100, dịch chuyển, rồi chạy `announceTileLanding` như đáp thường → đất trống ra modal mua, đất mình ra modal xây.
- **Bay không tính đi qua GO** (không ăn $300) — là dịch chuyển, không phải đi bộ.
- Không đủ $100 → nút khoá kèm `ShortfallWarning`.
- **Không còn ô hợp lệ nào** (mọi đất đã thuộc đối thủ) → chỉ hiện "Không bay".

### Hệ quả cân bằng — cố ý

Bay về ô của mình chạy qua `announceTileLanding` nên `ownerVisits += 1`, tức **mua khoá khách sạn với giá $100**. Đây là công dụng chính của ô này, giữ nguyên.

### Xung đột với jackpot

Tiền thuế vẫn dồn vào `freeParkingPot` nhưng không còn ai thu được → tiền bốc hơi khỏi ván. Xử lý: **lobby khoá toggle `freeParkingJackpot` khi `airportMode` bật**, kèm dòng giải thích.

### Kiểu dữ liệu mới

```ts
// HouseRules
airportMode: boolean;   // mặc định true

// ActionRequired
| 'airport_choice'

// ModalType
| 'airport'

// ModalPayload
validTargets?: number[];   // id các ô bay được
airportFee?: number;       // 100
```

Hằng số: `AIRPORT_TILE_ID = 20`, `AIRPORT_FEE = 100`.

---

## Kiểm thử

- Engine thuần (A, B, E) — vitest backend, TDD.
- Selector FE (`canBuild`, danh sách ô bay được) — vitest frontend.
- Cổng chất lượng: BE `npm test` + `tsc`; FE `tsc -b` + `vite build`.
- Kiểm thử tay 2 tab: xếp lượt (có hoà), xây tới khách sạn, bay về đất mình, thoát giữa pha xếp lượt.

## Ngoài phạm vi

- Không đụng Trade/Auction (đã bỏ khỏi luật).
- Không chuyển quân/nhà sang WebGL thật.
- Không đổi luật thắng nhanh.
