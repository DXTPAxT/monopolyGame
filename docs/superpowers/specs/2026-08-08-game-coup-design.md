# SPEC — Game #4: Coup (Đảo Chính)

> Ngày: 2026-08-08
> Trạng thái: đã duyệt thiết kế, chờ triển khai.
> Đọc kèm: `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (hợp đồng
> `GameModule`), `docs/PROGRESS.md`.

## 1. Mục tiêu

Thêm game thứ tư vào nền tảng: **Coup**, 2–6 người, ván ~10 phút.

Đây là game đầu tiên cần **cửa sổ phản ứng** — trạng thái mà server chờ *nhiều người khác*
quyết định có can thiệp vào hành động của người đang lượt hay không. Ba game hiện có đều chỉ
chờ *một* người tại một thời điểm (hoặc chờ đồng thời nhưng không ai chặn được ai).

## 2. Vì sao chọn Coup — và cái giá của nó

Đo trên code thật của hai game gần nhất:

| | backend | test | frontend |
|---|---|---|---|
| No Thanks! | 244 dòng | 275 | 151 |
| Skull | 553 dòng | 703 | 260 |

Skull đắt gấp 2.6× No Thanks! **về test**, và đẻ ra 3 lỗi treo ván. Cả 3 lỗi cùng một hình
dạng: *pha đang chờ một người cụ thể* × *người đó đóng tab*. Vậy thước đo chi phí đúng là
**số pha có trạng thái chờ**, không phải "có thông tin bí mật hay không".

Coup có **7 pha**, trong đó 3 pha chờ *nhiều người*. Trên giấy đây là game rủi ro nhất.
Nhưng rủi ro đó có thuốc giải sẵn trong hạ tầng: hook `timerSeconds()`/`onTimeout()` đã tồn
tại và generic trong `armTurnTimer` (`backend/src/index.ts`), hiện `nothanks` và `skull` đều
trả `null` nên nó **nằm không**. Cửa sổ phản ứng có đồng hồ là chỗ dùng đúng của nó.

## 3. Nguyên tắc bất di bất dịch

1. **KHÔNG sửa** `backend/src/game/*`, `backend/src/platform/games/{monopoly,nothanks,skull}/*`,
   `backend/src/index.ts`, `backend/src/game/gameManager.ts`,
   `frontend/src/components/Board.tsx`, `frontend/src/hooks/useSocket.ts`.
   Coup phải cắm vừa hạ tầng có sẵn. **Nếu thấy cần sửa `index.ts` — dừng lại và báo**, vì
   nghĩa là thiết kế này sai chỗ nào đó.
2. `cd backend && npm test` phải **≥ 334 test xanh** sau mỗi task. Mốc đo ngày 2026-08-08:
   334 test / 37 file.
3. Mọi ngẫu nhiên đi qua tham số `rng: () => number`. **Không `Math.random()` trong
   `rules.ts` và `engine.ts`** (chỉ được làm giá trị mặc định của tham số).
4. Comment code bằng tiếng Việt.
5. Không thêm thư viện npm. Không dùng 3D.

---

## 4. Luật

Coup gốc, **5 vai**, bộ **15 lá** (3 lá mỗi vai), **2–6 người**.
Mỗi người khởi đầu: **2 lá úp + 2 xu**. Còn đúng 1 người chưa bị loại thì thắng.

| Vai | `CoupRole` | Cho phép | Chặn được |
|---|---|---|---|
| Công Tước | `duke` | Thuế (+3 xu) | Viện trợ |
| Sát Thủ | `assassin` | Ám sát (−3 xu) | — |
| Đại Sứ | `ambassador` | Đổi bài | Cướp |
| Đội Trưởng | `captain` | Cướp (+2 xu từ mục tiêu) | Cướp |
| Nữ Bá Tước | `contessa` | — | Ám sát |

| Hành động | `kind` | Xu | Tuyên bố vai | Bị thách | Ai chặn được |
|---|---|---|---|---|---|
| Thu nhập | `income` | +1 | — | không | — |
| Viện trợ | `foreign_aid` | +2 | — | không | Công Tước — **mọi người** |
| Đảo chính | `coup` | −7 | — | không | — |
| Thuế | `tax` | +3 | Công Tước | ✔ | — |
| Ám sát | `assassinate` | −3 | Sát Thủ | ✔ | Nữ Bá Tước — **chỉ mục tiêu** |
| Cướp | `steal` | +2 từ mục tiêu | Đội Trưởng | ✔ | Đội Trưởng / Đại Sứ — **chỉ mục tiêu** |
| Đổi bài | `exchange` | 0 | Đại Sứ | ✔ | — |

### 4.1 Giải quyết một cú thách

- **Người bị thách CÓ vai đó** → lật lá thật cho cả bàn thấy, trả lá vào bộ, xáo, rút lá mới
  thay thế. **Người thách mất 1 ảnh hưởng.** Tuyên bố có hiệu lực.
- **Người bị thách KHÔNG có** → **họ mất 1 ảnh hưởng**, tuyên bố vô hiệu.

Áp dụng y hệt cho thách một cú chặn (`block_challenge`): cú chặn là bịa thì cú chặn hỏng và
**hành động gốc vẫn thành công**.

### 4.2 Phán quyết chốt cho các chỗ luật gốc mơ hồ

Ghi ra để không ai diễn giải kiểu khác:

1. **Xu Ám sát (3) và Đảo chính (7) trừ ngay khi tuyên bố và KHÔNG BAO GIỜ hoàn lại** — kể
   cả khi bị chặn, bị thách thắng, hay hành động thất bại.
2. **Cấm Cướp người đang có 0 xu** → báo lỗi `Người này không còn xu để cướp.`, không phí lượt.
   Cướp người có 1 xu thì lấy 1.
3. **≥10 xu → chỉ được Đảo chính.** Hành động khác bị từ chối.
4. **Không được chọn chính mình** làm mục tiêu.
5. Đổi bài: kho chọn = **các lá còn úp + 2 lá vừa rút**; phải giữ **đúng số lá đang còn úp**
   (2 lá nếu chưa mất gì, 1 lá nếu đã mất 1). Lá không giữ trả về bộ rồi xáo.
6. Ai đó phải mất ảnh hưởng mà **chỉ còn đúng 1 lá úp** → lật luôn, không bắt chờ chọn.
   Không có gì để chọn, và bỏ được một đường treo.

---

## 5. Máy trạng thái

```
                 ┌──────────────────┐
                 │ awaiting_action  │◀────────────┐
                 └────────┬─────────┘             │
        không tuyên bố vai│tuyên bố vai           │
        ┌─────────────────┴──────────┐            │
        │                            ▼            │
        │              ┌──────────────────────┐   │
        │              │ awaiting_challenge   │   │
        │              └──────────┬───────────┘   │
        │                         │ qua / thách thua
        ▼                         ▼               │
┌──────────────────┐   ┌──────────────────────┐   │
│ awaiting_block   │◀──┤  (nếu chặn được)     │   │
└────────┬─────────┘   └──────────────────────┘   │
    chặn │                                        │
         ▼                                        │
┌──────────────────────────┐                      │
│ awaiting_block_challenge │                      │
└────────┬─────────────────┘                      │
         │                                        │
         ▼         ┌───────────────────────────┐  │
   ÁP DỤNG ───────▶│ awaiting_lose_influence   │──┤
   HIỆU ỨNG        │  (hàng đợi pendingLoss)   │  │
         │         └───────────────────────────┘  │
         │         ┌───────────────────────────┐  │
         └────────▶│ awaiting_exchange         │──┘
                   └───────────────────────────┘

                         finished
```

### 5.1 `pendingLoss` là HÀNG ĐỢI, không phải một người

Một hành động có thể bắt **hai người khác nhau** mất ảnh hưởng liên tiếp: người thách sai mất
1 lá, rồi mục tiêu bị ám sát mất 1 lá. Trường hợp nổi tiếng "thách Sát Thủ rồi thua" khiến
**đúng một người mất 2 lá và bị loại ngay trong một lượt**.

Mô hình "một người đang chờ" sẽ sai ở đúng ca này. Hàng đợi thì không.
Người bị loại giữa chừng thì các mục còn lại của họ trong hàng đợi bị bỏ.

### 5.2 Thứ tự giải quyết — `tienToiPhaTiepTheo()`

Sau mỗi lần giải quyết, gọi đúng một hàm để quyết định đi đâu tiếp, theo **thứ tự ưu tiên cố
định**:

1. `pendingLoss` còn người còn lá úp → `awaiting_lose_influence`.
2. `choMoCuaSoChan === true` → mở cửa sổ chặn (nợ lại từ bước thách).
3. `exchangePlayerId !== null` → `awaiting_exchange`.
4. Còn đúng 1 người sống → kết thúc ván.
5. Ngược lại → sang lượt người sống kế tiếp.

**Bước 1 phải đứng trước bước 2.** Lý do: lá bị lật quyết định người đó có *thật sự* giữ vai
định chặn hay không. Đảo thứ tự là tạo ra một lỗi luật rất khó thấy — người thua thách có thể
chặn bằng chính lá họ sắp phải lật.

---

## 6. Cửa sổ phản ứng — cơ chế mới của đợt này

`backend/src/platform/games/coup/reactions.ts` — **không import kiểu nào của Coup**, để game
sau cần thì nâng lên `platform/` là xong. Chưa nâng bây giờ (YAGNI).

```ts
export interface ReactionWindow {
  kind: string;              // 'challenge' | 'block' | 'block_challenge'
  eligibleIds: string[];     // ai được phản ứng
  respondedIds: string[];    // ai đã bấm "Cho qua"
}

export function moCuaSo(kind: string, eligibleIds: string[]): ReactionWindow;
export function ghiNhanChoQua(w: ReactionWindow, playerId: string): boolean;
export function boNguoiKhoiCuaSo(w: ReactionWindow, playerId: string): boolean;
export function daDayDu(w: ReactionWindow): boolean;
export function duocPhanUng(w: ReactionWindow, playerId: string): boolean;
```

Cửa sổ đóng theo **bốn đường độc lập**:

| # | Điều kiện | Kết quả |
|---|---|---|
| 1 | Có người bấm **Thách** / **Chặn** | Đóng ngay, xử lý phản ứng đó |
| 2 | `respondedIds` phủ hết `eligibleIds` | Đóng, coi như cả bàn cho qua |
| 3 | Đồng hồ hết giờ (`onTimeout`) | Ai chưa bấm coi như cho qua → đóng |
| 4 | Người rời phòng bị xoá khỏi `eligibleIds`, danh sách rỗng | Đóng |

`daDayDu()` trả `true` khi `eligibleIds` **rỗng** — nhờ vậy đường 4 tự động rơi vào đường 2.
Đây là lý do một cửa sổ không thể treo: bốn lối thoát cho một pha chờ, trong khi pha
`revealing` của Skull chỉ có một.

### 6.1 Đồng hồ

`REACTION_SECONDS = 20`, dùng chung cho mọi pha chờ.

`timerSeconds(state)` trả `null` khi `finished`, ngược lại trả `20`.
`onTimeout(state)` rẽ theo `state.phase`:

| Pha | Hết giờ thì làm gì |
|---|---|
| `awaiting_action` | Tự **Thu nhập** (+1 xu — luôn hợp lệ). Nếu ≥10 xu thì **Đảo chính người giàu nhất** |
| `awaiting_challenge` / `awaiting_block` / `awaiting_block_challenge` | Đóng cửa sổ, coi như cả bàn cho qua |
| `awaiting_lose_influence` | Server lật **ngẫu nhiên** một lá úp |
| `awaiting_exchange` | **Giữ nguyên bài cũ**, trả 2 lá rút về bộ |

**Ngữ nghĩa là "20 giây không hoạt động", không phải "20 giây mỗi pha".** `armTurnTimer` nằm
trong `broadcastState`, nên đồng hồ reset sau mỗi hành động. Đây **đúng ngữ nghĩa đã cố ý
chọn cho Cờ Tỷ Phú** ngày 2026-07-31, nên là nhất quán chứ không phải ngoại lệ.

Đã kiểm: `send_chat` **không** gọi `broadcastState`, nên chat không reset đồng hồ.

Frontend không cần biết mốc thời gian tuyệt đối: mỗi lần nhận `game_state_update` mà
`reaction !== null` thì khởi động lại đồng hồ đếm ngược 20s tại chỗ. Server cũng re-arm ở
đúng thời điểm đó nên hai bên tự khớp, không cần đồng bộ đồng hồ.

---

## 7. Mô hình dữ liệu

`backend/src/platform/games/coup/types.ts`

```ts
export type CoupRole = 'duke' | 'assassin' | 'ambassador' | 'captain' | 'contessa';

export type CoupActionKind =
  | 'income' | 'foreign_aid' | 'coup'
  | 'tax' | 'assassinate' | 'steal' | 'exchange';

export type CoupPhase =
  | 'awaiting_action'
  | 'awaiting_challenge'
  | 'awaiting_block'
  | 'awaiting_block_challenge'
  | 'awaiting_lose_influence'
  | 'awaiting_exchange'
  | 'finished';

export interface CoupInfluence {
  role: CoupRole;
  revealed: boolean;        // true = đã lật, coi như đã mất
}

export interface CoupPlayer {
  id: string;
  name: string;
  color: string;
  coins: number;
  influences: CoupInfluence[];   // LUÔN 2 phần tử suốt ván
  eliminated: boolean;
}

export interface PendingAction {
  kind: CoupActionKind;
  actorId: string;
  targetId: string | null;
  claimedRole: CoupRole | null;   // null = không tuyên bố vai nào
  blockerId: string | null;
  blockRole: CoupRole | null;
}

export interface CoupState extends BaseGameState {
  roomCode: string;
  players: CoupPlayer[];
  deck: CoupRole[];               // BÍ MẬT
  activePlayerIndex: number;
  phase: CoupPhase;
  pending: PendingAction | null;
  reaction: ReactionWindow | null;
  pendingLoss: string[];          // hàng đợi phải chọn lá; xử lý [0] trước
  choMoCuaSoChan: boolean;        // nợ một cửa sổ chặn sau khi giải quyết thách
  exchangeDraw: CoupRole[];       // BÍ MẬT — chỉ chủ nhân thấy
  exchangePlayerId: string | null;
  winnerIds: string[];
  finished: boolean;
  logs: string[];
}
```

`influences` **luôn giữ 2 phần tử** kể cả sau khi lật — lật chỉ đặt `revealed = true`. Nhờ vậy
frontend vẽ được "1 lá úp + 1 lá đã lộ" mà không cần mảng thứ hai.

---

## 8. Hành động client gửi lên

Mọi hành động đi qua `game_action { roomCode, action: { type, ... } }` như các game khác.

| `action.type` | Tham số | Pha hợp lệ |
|---|---|---|
| `act` | `kind: CoupActionKind`, `targetId?: string` | `awaiting_action` |
| `challenge` | — | `awaiting_challenge`, `awaiting_block_challenge` |
| `block` | `role: CoupRole` | `awaiting_block` |
| `allow` | — | cả 3 pha có cửa sổ |
| `lose_influence` | `role: CoupRole` | `awaiting_lose_influence` |
| `exchange_keep` | `keep: CoupRole[]` | `awaiting_exchange` |

Type lạ → `{ ok: false, error: 'Hành động không hợp lệ.' }`.

---

## 9. `viewFor` — BỐN nguồn rò rỉ

Bài học #4 của dự án ("`viewFor` phải giấu cả bộ bài chưa lật") ở Coup nhân lên thành bốn:

| # | Nguồn | Cách giấu |
|---|---|---|
| 1 | `deck` (bộ bài chưa chia) | Xoá hẳn, thay bằng `deckCount` |
| 2 | Lá còn úp của người khác | `role: null`; lá **đã lật** thì ai cũng thấy |
| 3 | **`exchangeDraw`** — 2 lá Đại Sứ vừa rút | Chỉ `exchangePlayerId` thấy; người khác nhận `[]` + `exchangeDrawCount` |
| 4 | Lá mới rút sau khi **thắng thách** | Rơi vào `influences` nên nguồn 2 đã che |

Nguồn 3 là chỗ dễ quên nhất — nó không nằm trong `players` nên vòng `map` không chạm tới.

**Test chống rò rỉ bắt buộc:** với `viewerId !== p.id`, chuỗi JSON của view **không chứa bất
kỳ tên vai nào trong 5 vai** đang úp của người khác. Quét đủ 5, không chỉ một.

---

## 10. Chống treo ván

`backend/test/coup.deadlockSweep.test.ts` — **bắt buộc**, theo đúng tiền lệ
`skull.deadlockSweep.test.ts`.

Quét **(2–6 người) × (mọi pha đạt tới được) × (mọi người rời)**, cộng ca hai người rời liên
tiếp. Với mỗi tổ hợp, khẳng định ván **còn lối thoát**: hoặc `finished`, hoặc `shouldAbort()`,
hoặc tồn tại ít nhất một người có thể gửi một hành động hợp lệ.

Ba ca phải có mặt tên riêng, vì chúng là bản sao đúng hình dạng của 3 lỗi Skull:

1. Người rời khi đang là **người duy nhất còn lại** trong `eligibleIds` của một cửa sổ.
2. Người rời khi đang **đứng đầu `pendingLoss`** (cả bàn đang chờ họ chọn lá).
3. Người rời khi đang giữ pha `awaiting_exchange`.

Và ca thứ tư riêng của Coup: **người rời chính là `actorId` hoặc `blockerId`** của hành động
đang treo — không ai còn để thách, mà cửa sổ vẫn mở.

---

## 11. Frontend

| File | Vai trò |
|---|---|
| `frontend/src/games/coup/types.ts` | Kiểu view phía FE (khớp `viewFor`) |
| `frontend/src/games/coup/CoupView.tsx` | Toàn bộ giao diện |

Cắm vào `GAME_VIEWS` sẵn có, không đụng `MiniGameScreen.tsx`.

Bố cục `CoupView`:
- **Lưới người chơi**: mỗi người là một thẻ — tên, số xu, 2 ô lá (úp = lưng bài, đã lật = tên
  vai + xám mờ), viền sáng khi đang tới lượt, xám hẳn khi bị loại.
- **Thẻ của mình** hiện tên vai thật của lá còn úp.
- **Thanh dưới đổi theo pha:**
  - `awaiting_action` (lượt mình): 7 nút hành động, nút nào không đủ xu thì khoá kèm lý do;
    ≥10 xu chỉ hiện Đảo chính. Hành động có mục tiêu → hiện hàng chọn người.
  - `awaiting_challenge` / `awaiting_block_challenge`: câu tuyên bố + **[Thách!]** /
    **[Cho qua]** + đồng hồ + danh sách ai đã cho qua.
  - `awaiting_block`: **[Chặn bằng …]** (một nút mỗi vai chặn được) / **[Cho qua]**.
  - `awaiting_lose_influence` (mình đứng đầu hàng đợi): 2 nút chọn lá.
  - `awaiting_exchange` (mình): chọn đúng N lá từ kho.
  - Không phải lượt / không được phản ứng: hiện đang chờ ai.
- **Kết thúc**: tên người thắng + nút **Chơi lại** cho chủ phòng (dùng `restart_game` sẵn có).

### 11.1 Điểm chạm ngoài thư mục `games/coup/`

Đã kiểm bằng `grep`, không phỏng đoán:

| File | Sửa gì |
|---|---|
| `backend/src/platform/types.ts:8` | Thêm `'coup'` vào union `GameId` |
| `backend/src/platform/registry.ts` | 1 import + 1 dòng trong `GAME_MODULES` |
| `frontend/src/types/game.ts:117` | Thêm `'coup'` vào union lặp lại |
| `frontend/src/games/registry.tsx` | 1 import + 1 dòng trong `GAME_VIEWS` |
| `frontend/src/components/lobby/GamePicker.tsx` | `GameInfo['id']` + 1 phần tử `DANH_SACH_GAME` |
| `frontend/src/App.tsx:103` | **Dọn dẹp** — xem 11.2 |

### 11.2 Dọn dẹp đúng phạm vi

`App.tsx:103` hiện suy ra tiêu đề game bằng ternary lồng:

```tsx
title={gameId === 'nothanks' ? 'Không, Cảm Ơn!' : gameId === 'skull' ? 'Sọ & Hoa Hồng' : gameId}
```

Thêm game thứ tư biến nó thành bốn tầng, và đây là **nguồn sự thật thứ hai** cho tên game —
`DANH_SACH_GAME` trong `GamePicker.tsx` đã có `displayName`. Đổi thành:

```tsx
title={DANH_SACH_GAME.find((g) => g.id === gameId)?.displayName ?? gameId}
```

Không phải refactor rộng — đây là dọn đúng dòng mà việc này chạm vào.

---

## 12. Không làm (YAGNI)

- **Không** làm biến thể Inquisitor / Reformation / chơi theo đội.
- **Không** làm bot/AI, khán giả, lưu database, xếp hạng nhiều ván.
- **Không** cho cấu hình số giây ở sảnh — cố định 20s.
- **Không** làm hoạt ảnh lá bài, không dùng 3D.
- **Không** nâng `reactions.ts` lên `platform/` ở đợt này. Nâng khi có game thứ hai cần.
- **Không** đụng luật hay giao diện của 3 game hiện có.

---

## 13. Lộ trình 5 phiên

| # | Nội dung | Rủi ro | Chơi được? |
|---|---|---|---|
| 1 | `types.ts` + `reactions.ts` + `rules.ts` + test hàm thuần | Thấp | chưa |
| 2 | `engine.ts` phần A: hành động → thách → chặn → thách-chặn | **Cao nhất** | chưa |
| 3 | `engine.ts` phần B: hàng đợi mất ảnh hưởng, đổi bài, kết ván | Trung bình | chưa |
| 4 | `module.ts` + `viewFor` + đăng ký 2 registry + test rò rỉ | Trung bình | chưa |
| 5 | `coup.deadlockSweep.test.ts` + `CoupView.tsx` + dọn `App.tsx` + chốt sổ | Thấp | ✅ |

**Phiên 2 nguy hiểm nhất** — nó dựng toàn bộ luồng thách/chặn. Sai ở đây thì phiên 3, 4, 5
đều xây trên nền lệch.

## 14. Cổng chất lượng

```bash
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build
```

Đạt = backend **≥ 334 test xanh**, `tsc` không lỗi, `vite build` exit 0.
