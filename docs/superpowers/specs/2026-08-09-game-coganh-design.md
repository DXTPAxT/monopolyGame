# SPEC — Game #5: Cờ Gánh

> Ngày: 2026-08-09
> Trạng thái: đã duyệt thiết kế, chờ viết plan.
> Đọc kèm: `docs/PROGRESS.md`, `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md`
> (hợp đồng `GameModule`), `docs/PROMPT-SESSION-SAU.md` (số đo chi phí 3 game gần nhất).

## 0. Vì sao là game này

Nền tảng đang có 4 game và **cả 4 đều nghiêng về may rủi hoặc bluff**. Cờ Gánh mở đúng
vùng còn trống: **cờ trí tuệ 2 người, không may rủi, thông tin hoàn hảo**.

Lý do kỹ thuật quan trọng hơn lý do thể loại: **Cờ Gánh không có pha chờ nào.** Đúng một
hành động, và nó luôn thuộc về đúng một người. Nghĩa là toàn bộ khoản đắt nhất của hai game
gần nhất — `skull.deadlockSweep.test.ts` (703 dòng) và `coup.deadlockSweep.test.ts`
(1412 dòng) — **không phát sinh**. Chi phí dồn vào backend hàm thuần, đúng tầng mà dự án
này kiểm chứng tự động được, thay vì dồn vào giao diện, tầng đang mắc nợ kiểm thử tay.

**Ước lượng đã hiệu chỉnh:** BE ~420 · test ~450 · FE ~375 · tour ~110 → **~1355 dòng**.
Cao hơn con số ~1040 ghi ở `PROMPT-SESSION-SAU.md` vì phần frontend phình từ ~200 lên ~375:
thiết kế này có **xem trước quân bị ăn**, thứ ước lượng cũ không tính tới.

**Điểm trừ đã biết và chấp nhận:** game chỉ 2 người. Phòng từ 3 người trở lên không cùng
chơi được.

---

## 1. Nguyên tắc bất di bất dịch

Vi phạm bất kỳ điều nào = làm lại.

1. **KHÔNG sửa** bất cứ file nào của 4 game hiện có, không sửa `game/engine/*`,
   `game/gameEngine.ts`, `game/gameManager.ts`.
2. Chỉ được **thêm** vào 4 chỗ đăng ký, mỗi chỗ đúng một dòng:
   `platform/types.ts` (union `GameId`), `platform/registry.ts`, `games/registry.tsx`,
   `games/tourRegistry.ts`.
3. **KHÔNG thêm sự kiện socket mới.** Mọi hành động đi qua `game_action` sẵn có.
4. Backend phải luôn **≥ 705 test xanh**, frontend **≥ 81 test xanh**, sau mỗi task.
   `tsc` sạch cả hai. Số test xanh không bao giờ được giảm.

---

## 2. Luật chơi

### 2.1 Bàn cờ

25 giao điểm xếp thành lưới 5×5. Chỉ số phẳng `i = hàng × 5 + cột`, chạy 0…24.

```
        c0 c1 c2 c3 c4        chỉ số phẳng
   h0   ○  ○  ○  ○  ○          0  1  2  3  4
   h1   ●  .  .  .  ○          5  6  7  8  9
   h2   ●  .  .  .  ○         10 11 12 13 14
   h3   ●  .  .  .  ○         15 16 17 18 19
   h4   ●  ●  ●  ●  ●         20 21 22 23 24
```

- **Trắng (2)** giữ ô `0,1,2,3,4` (cả hàng 0) và `9,14,19` (cột 4) — đúng 8 quân.
- **Đen (1)** giữ ô `20,21,22,23,24` (cả hàng 4) và `5,10,15` (cột 0) — đúng 8 quân.
- **Trống** là 3×3 ở giữa: `6,7,8,11,12,13,16,17,18` — đúng 9 ô.
- **Đen đi trước.**

### 2.2 Đường kẻ

> Điểm `(h,c)` có đường chéo **khi và chỉ khi `(h+c)` chẵn.**

Điểm chẵn có tối đa 8 láng giềng, điểm lẻ chỉ có 4 (dọc/ngang). Cắt theo mép bàn: góc `(0,0)`
còn 3, tâm `(2,2)` đủ 8, `(0,1)` còn 3.

Hai con số dễ nhầm lẫn với nhau, **phải phân biệt rõ**:

| Đại lượng | Giá trị | Dùng ở đâu |
|---|---|---|
| Số **cạnh** của đồ thị (cặp điểm kề nhau) | **56** (tổng bậc 112) | Bảng `KE` ở backend |
| Số **nét vẽ** trên SVG | **26** (5 ngang + 5 dọc + 16 chéo) | Frontend |

Một nét ngang chạy suốt bàn tương ứng 4 cạnh, nên 5 + 5 nét thẳng = 40 cạnh, cộng 16 cạnh
chéo = 56. Test backend khẳng định **tổng bậc 112**; đừng khẳng định 26 ở đó.

### 2.3 Nước đi

Đi **một bước** theo đường kẻ, sang một điểm **trống**. Không nhảy. Không ăn bằng cách
đè lên quân đối phương.

### 2.4 Gánh

Sau khi bạn đưa quân tới điểm `đến`: với mỗi trục đường kẻ đi qua `đến`, nếu **hai đầu đối
xứng qua `đến` đều là quân địch** thì cả hai đổi màu thành quân bạn.

```
trước:   ○  .  ○            sau:   ○→●  ●  ●←○
            ↑ Đen đi vào đây        (hai quân Trắng đổi màu)
```

Ba ràng buộc:

- **Không dây chuyền.** Quân vừa đổi màu không tiếp tục gánh quân khác.
- **Tính đồng thời** từ một ảnh chụp bàn: nhiều trục cùng thoả thì ăn hết cùng lúc.
- **Tự chui vào giữa hai quân địch thì KHÔNG bị ăn.** Chỉ người *đi nước cờ* mới ăn được.
  Không có điều này thì thế cờ biến thành bẫy vô nghĩa.

### 2.5 Vây

Sau khi giải quyết gánh: dò các **nhóm quân liên thông của ĐỐI PHƯƠNG** (liên thông theo
đúng bảng `KE`, tức là kể cả đường chéo). Nhóm nào **không còn điểm trống nào liền kề** thì
**cả nhóm đổi màu**.

```
● ● ●
● ○ ●   →  quân ○ hết điểm trống liền kề, đổi màu
● ● ●
```

- **"Chẹt" chính là vây áp lên nhóm cỡ 1.** Không phải luật riêng, không tốn thêm dòng nào.
- **Chỉ xét nhóm của đối phương, KHÔNG xét nhóm của mình.** Lý do ở §2.8.
- **Các nhóm độc lập với nhau, thứ tự xử lý không quan trọng.** Đổi màu một nhóm chỉ biến
  quân địch thành quân ta, **không sinh ra điểm trống mới** — mà khí đếm theo điểm trống.
  Nên không cần lặp tới khi ổn định.

### 2.6 Thứ tự giải quyết một nước đi — cố định, không đảo

```
1. DI CHUYỂN   ban[đến] = ban[nguồn];  ban[nguồn] = 0
2. GÁNH        từ ảnh chụp bàn sau bước 1, tìm mọi cặp quân địch kẹp hai đầu
               điểm ĐẾN; đổi màu tất cả cùng lúc. KHÔNG dây chuyền.
3. VÂY         trên bàn sau bước 2, dò liên thông nhóm quân ĐỊCH; nhóm nào
               không còn điểm trống liền kề thì cả nhóm đổi màu.
4. THẮNG?      địch còn 0 quân → thắng ngay, dừng tại đây.
5. ĐỔI LƯỢT    luot = doiBen(luot);  soNuoc++;  băm thế cờ vào lichSuThe;
               rồi kiểm theo ĐÚNG thứ tự này:
                 a. lặp thế 3 lần  → hoà
                 b. soNuoc >= 200  → hoà
                 c. tinhGoiY rỗng  → bên vừa nhận lượt THUA vì hết nước đi
                    (lưới an toàn — theo §2.8 thì không bao giờ chạm tới)
```

### 2.7 Kết thúc ván

| Kết cục | Điều kiện |
|---|---|
| **Thắng** | Đối phương còn **0 quân** |
| **Thắng** | Đối phương **hết giờ** (60 giây, §2.9) |
| **Thắng** | Đối phương **rời phòng** hẳn |
| **Thắng** | Đối phương **không còn nước đi hợp lệ** — lưới an toàn, xem §2.8 |
| **Hoà** | Một thế cờ xuất hiện **lần thứ 3** |
| **Hoà** | Chạm **200 nước** |

**`soNuoc` đếm TỔNG nước đi của cả hai bên**, nên 200 nước là mỗi bên 100 nước.

**Băm thế cờ ở cuối bước 5**, tức là bàn hiện tại cộng bên **SẮP** đi:
`bamThe(ban, luot) = ban.join('') + '|' + luot`.
`init` **phải ghi luôn thế khởi đầu vào `lichSuThe` với số đếm 1** — thiếu chỗ này thì thế
khởi đầu quay lại cũng chỉ đếm tới 2, luật lặp-3-lần không bao giờ nổ đúng lúc.

### 2.8 Vì sao "bí nước" không thể xảy ra

Bước 3 luôn xét nhóm của **người sắp tới lượt**, ngay trước lượt của họ:

```
Đen đi   →  bước 3 xét nhóm TRẮNG  →  lượt Trắng
Trắng đi →  bước 3 xét nhóm ĐEN    →  lượt Đen
```

Mọi nhóm 0 khí đã bị đổi màu ngay tại bước 3. Nên khi tới lượt bạn, **mọi nhóm quân còn lại
của bạn đều còn ít nhất một điểm trống liền kề**, tức là còn ít nhất một nước đi. Thế cờ
khởi đầu có 3×3 trống ở giữa nên trường hợp cơ sở cũng đúng.

Ba hệ quả:

1. Kiểm vây nhóm của chính mình là **thừa**. Nhóm đó sẽ bị bắt ở lượt sau của đối thủ, mà
   thêm luật tự sát thì vừa lạ với cờ dân gian vừa thêm ca phải test.
2. Luật "hết nước đi thì thua" **vẫn viết, nhưng là lưới an toàn không bao giờ chạm tới.**
3. **"Người tới lượt luôn có ≥1 nước đi hợp lệ" trở thành một BẤT BIẾN kiểm được bằng máy** —
   xem §8, bất biến #2. Nếu chứng minh trên sai thì nó gãy ở đó, chứ không gãy lúc có người
   chơi thật ngồi nhìn ván treo.

### 2.9 Đồng hồ

**60 giây mỗi nước. Hết giờ thì THUA** — đúng quy ước cờ. Dùng `timerSeconds`/`onTimeout`
đã chạy thật ở Đảo Chính; ngữ nghĩa "không hoạt động", re-arm qua `broadcastState`.

**Ghi chú để sau này không ai tưởng là bug:** ân hạn reconnect cũng là 60 giây, nên người
đang tới lượt mà rớt mạng sẽ **bị xử thua trước khi hết ân hạn** — với riêng họ, ân hạn coi
như vô nghĩa. Đã cân nhắc nới đồng hồ lên 90 giây và **quyết định không nới**: F5 tải lại
mất khoảng 3 giây, xong vẫn còn ~57 giây để đi; còn ai mất mạng thật quá 60 giây thì xử
thua đúng là kết quả mong muốn.

**Cuộc đua hai đồng hồ — đã lần cả hai nhánh, và đây là điều kiện để nó vô hại.**
`index.ts` dòng ~390 gọi `broadcastState` khi có người mất kết nối, mà `broadcastState`
re-arm đồng hồ nước đi. Nên khi người **đang tới lượt** rớt mạng, hai đồng hồ 60 giây khởi
động gần như cùng lúc và đua nhau:

| Nhánh thắng cuộc đua | Đường đi | Kết cục |
|---|---|---|
| Đồng hồ nước đi | `onTimeout` → `ketThuc` = đối thủ thắng, `lyDo: 'het_gio'` | đối thủ thắng |
| Ân hạn reconnect | `leaveRoom` → `onPlayerLeave` → `ketThuc` = đối thủ thắng, `lyDo: 'roi_phong'` | đối thủ thắng |

Cùng một kết cục nên cuộc đua vô hại — **nhưng chỉ khi `onPlayerLeave` không ghi đè
`ketThuc` đã có sẵn.** Nếu nó ghi đè, nhánh chậm hơn sẽ dựng lại kết quả trên một ván đã kết
thúc. Đây là ràng buộc bắt buộc, không phải khuyến nghị — xem §7 và test tương ứng ở §8.1.

`send_chat` (dòng ~220) **không** gọi `broadcastState`, đã kiểm — nên không ai câu giờ được
bằng cách nhắn tin liên tục.

---

## 3. Mô hình dữ liệu

`backend/src/platform/games/coganh/types.ts`

```ts
export type Quan = 0 | 1 | 2;      // 0 trống · 1 Đen · 2 Trắng
export type BenCo = 1 | 2;

export interface CoGanhPlayer {
  id: string;
  name: string;
  color: string;
  ben: BenCo;
}

/**
 * Lý do kết thúc, dạng MÃ chứ không phải câu chữ.
 * Giao diện tự dịch sang tiếng Việt. Không được để giao diện so khớp chuỗi hiển thị —
 * chữ hiển thị là thứ sẽ sửa, mã thì không.
 */
export type LyDoKetThuc =
  | 'het_quan'      // đối phương còn 0 quân
  | 'het_gio'       // hết 60 giây
  | 'roi_phong'     // đối phương thoát hẳn
  | 'het_nuoc_di'   // lưới an toàn §2.8
  | 'lap_the'       // lặp thế cờ lần thứ 3
  | 'qua_dai';      // chạm 200 nước

export type KetThuc =
  | { loai: 'thang'; winnerId: string; lyDo: LyDoKetThuc }
  | { loai: 'hoa'; lyDo: LyDoKetThuc };

/** Một nước đi được, kèm các ô sẽ đổi màu nếu đi nước đó. */
export interface GoiYNuoc {
  den: number;
  an: number[];
}

export interface CoGanhState extends BaseGameState {
  roomCode: string;
  players: CoGanhPlayer[];            // đúng 2
  ban: Quan[];                        // đúng 25 phần tử
  luot: BenCo;
  soNuoc: number;                     // tổng nước đi của CẢ HAI bên
  lichSuThe: Record<string, number>;  // băm thế cờ → số lần gặp. KHÔNG gửi cho client.
  nuocCuoi: { tu: number; den: number; an: number[] } | null;
  ketThuc: KetThuc | null;            // null = đang chơi
  logs: string[];
}
```

Hai quyết định cần giữ nguyên:

- **`ketThuc` là MỘT trường union**, không phải bộ `finished` + `winnerIds` + `hoa`. Ba cờ
  rời rạc sinh ra được trạng thái mâu thuẫn (xong mà không ai thắng, hoà mà vẫn có winnerId);
  một union thì không. `isFinished` chỉ là `ketThuc !== null`.
- **`nuocCuoi.an`** lưu các ô vừa đổi màu để giao diện tô sáng. Với luật vây thì thiếu cái
  này người chơi sẽ không hiểu vì sao bốn quân của mình bỗng đổi màu.

---

## 4. Hàm thuần — `rules.ts`

```ts
export const KE: number[][];                       // dựng 1 lần lúc nạp module
export function dungBangKe(): number[][];
export function banKhoiDau(): Quan[];
export function doiBen(b: BenCo): BenCo;
export function demQuan(ban: Quan[], b: BenCo): number;
export function bamThe(ban: Quan[], luot: BenCo): string;

/** Các ô địch bị gánh khi quân `ben` vừa tới `den`. Không dây chuyền. */
export function timGanh(ban: Quan[], den: number, ben: BenCo): number[];

/** Các ô thuộc nhóm quân màu `mau` không còn khí. */
export function timNhomBiVay(ban: Quan[], mau: BenCo): number[];

/**
 * Áp một nước đi lên BẢN SAO bàn (mutate `ban`), trả danh sách ô đổi màu.
 * Đây là cài đặt DUY NHẤT của bước 1–3 §2.6 — cả nước đi thật lẫn `tinhGoiY` đều gọi nó.
 */
export function apDungNuoc(ban: Quan[], tu: number, den: number, ben: BenCo): number[];

/** Mọi nước đi hợp lệ của bên đang tới lượt, kèm ô sẽ ăn được. */
export function tinhGoiY(state: CoGanhState): Record<number, GoiYNuoc[]>;
```

`dungBangKe()`:

```ts
const HUONG_THANG = [[-1,0],[1,0],[0,-1],[0,1]];
const HUONG_CHEO  = [[-1,-1],[-1,1],[1,-1],[1,1]];
// điểm (h,c) lấy cả 8 hướng khi (h+c) chẵn, ngược lại chỉ 4 hướng thẳng
```

`timGanh()` duyệt **cặp hướng đối xứng**, không phải 8 hướng rời:
`[[0,1],[1,0]]` luôn có; `[[1,1],[1,-1]]` chỉ khi `(h+c)` chẵn. Với mỗi cặp `[dh,dc]`, hai
đầu là `(h−dh, c−dc)` và `(h+dh, c+dc)`; cả hai phải trong bàn và cùng là quân địch.

`timNhomBiVay()` là BFS trên `KE`: gom nhóm cùng màu, đánh dấu có khí khi gặp ô trống bất kỳ;
nhóm nào duyệt xong mà không có khí thì trả về toàn bộ ô của nó.

**`tinhGoiY` phục vụ ba việc, và đó là điểm mấu chốt của thiết kế:** gợi ý nước đi cho giao
diện, xem trước quân bị ăn, và trả lời "còn nước đi không" (`Object.keys(...).length === 0`).
Một cài đặt, ba công dụng — **không có bản luật thứ hai ở bất cứ đâu, kể cả frontend.**

---

## 5. Hành động — chỉ có MỘT

```
di_chuyen { tu: number, den: number }
```

| # | Điều kiện | Trả về |
|---|---|---|
| 1 | ván đã kết thúc | **`{ ok: false, error: '' }`** — im lặng |
| 2 | không tìm thấy người chơi trong ván | `Bạn không ở trong ván này.` |
| 3 | chưa tới lượt | **`{ ok: false, error: '' }`** — im lặng |
| 4 | `tu`/`den` không phải số nguyên trong 0…24 | `Nước đi không hợp lệ.` |
| 5 | `ban[tu]` không phải quân của mình | `Đó không phải quân của bạn.` |
| 6 | `ban[den] !== 0` | `Điểm đến đã có quân.` |
| 7 | `den` không nằm trong `KE[tu]` | `Quân chỉ đi một bước theo đường kẻ.` |

**Guard 1 và 3 im lặng có chủ ý** — áp trước bài học đã trả giá ở Đảo Chính (`error: ''` là
cơ chế từ chối im lặng sẵn có của `index.ts`). Cả hai đều là hệ quả của độ trễ mạng chứ
không phải người chơi làm sai: bấm hai lần liên tiếp, hoặc bấm đúng lúc đồng hồ vừa hết.
Giao diện đã khoá bàn khi không tới lượt, nên nếu vẫn tới nơi thì đó là nước bấm thừa.

**Guard 4–7 thì ngược lại, phải kêu to.** Giao diện chỉ cho bấm những chấm server gửi
xuống, nên nếu một trong bốn cái này nổ thì frontend và backend đang bất đồng về luật — đúng
thứ cần lộ ra ngay trong lúc kiểm thử tay, không được nuốt.

Ghi log sau mỗi nước, thứ tự có ý nghĩa (bài học #3): dòng nước đi → dòng ăn quân (nếu có) →
dòng kết thúc (nếu có).

---

## 6. `viewFor`

```ts
viewFor(state, viewerId) {
  const { lichSuThe: _bo, ...conLai } = state;
  const p = state.players.find((x) => x.id === viewerId);
  const denLuot = !!p && !state.ketThuc && p.ben === state.luot;
  return { ...conLai, goiY: denLuot ? tinhGoiY(state) : {} };
}
```

**Bắt buộc loại bỏ `lichSuThe`.** Nó phình tới ~200 mục trong ván dài, mỗi mục ~30 ký tự →
khoảng **6 KB gửi lại sau mỗi nước đi**. Đúng cùng loại lỗi với `logs` phình mà đợt tối ưu
hiệu năng đã phải sửa (71.9 KB → 4.1 KB). Người chơi không cần nó; chỉ engine cần.

**`goiY` chỉ gửi cho người đang tới lượt**, người kia nhận `{}`. Không phải để giấu — Cờ Gánh
là thông tin hoàn hảo, đối thủ tự tính được hết. Chỉ để payload nhỏ và ngữ nghĩa rõ ràng.

---

## 7. Module — metadata và 10 hook

| Hook | Nội dung |
|---|---|
| `id` | `'coganh'` — thêm vào union `GameId` |
| `displayName` | `Cờ Gánh` |
| `description` | `Cờ dân gian Việt Nam. Ăn quân bằng gánh và vây — quân đổi màu chứ không bị loại.` |
| `minPlayers` / `maxPlayers` | **2 / 2** |
| `init` | Chia bên **ngẫu nhiên** (`Math.random() < 0.5` quyết định `players[0]` cầm Đen hay Trắng), `banKhoiDau()`, `luot = 1`, ghi thế khởi đầu vào `lichSuThe` với số đếm 1 |
| `handleAction` | đúng 1 nhánh `di_chuyen`, mặc định `Hành động không hợp lệ.` |
| `viewFor` | §6 |
| `isFinished` | `ketThuc !== null` |
| `onPlayerLeave` | **`ketThuc` đã có thì KHÔNG ghi đè**, chỉ ghi log. Chưa có thì đối thủ thắng, `lyDo: 'roi_phong'`. **KHÔNG splice `players`** |
| `shouldAbort` | `ketThuc === null` |
| `relinkPlayer` | đổi id trong `players` **và trong `ketThuc.winnerId`** |
| `rejoinableName` | `ketThuc` rồi thì `null`, chưa thì trả tên |
| `timerSeconds` | `ketThuc ? null : 60` |
| `onTimeout` | người đang tới lượt **thua**, lý do `Hết giờ` |

**Chia bên ngẫu nhiên.** Cầm Đen là đi trước, mà đi trước có lợi. Nền tảng không có chỗ lưu
số ván giữa hai lần `restart_game` (state bị đặt `null`), nên không luân phiên được. Ngẫu
nhiên trong `init` là cách công bằng duy nhất còn lại, và khớp cách `nothanks` xáo bài. Test
luồng chơi không phụ thuộc vào nó vì **gán thẳng state** (bài học #2).

**`onPlayerLeave` KHÔNG xoá khỏi `state.players`** — khác `nothanks` (game đó splice). Ở đây
phải giữ để màn hình kết còn hiện đủ tên hai bên. An toàn vì tầng platform lọc `room.players`
riêng (`gameManager.leaveRoom` dòng ~187), không đụng `state.players`.

**`shouldAbort` trả `ketThuc === null`** là phòng thủ thuần tuý: `onPlayerLeave` luôn kết ván
nên thực tế nó không bao giờ đúng. Nhưng nếu người rời không có trong `state.players` (không
nên xảy ra) thì đây là đường thoát, phòng còn về được sảnh thay vì kẹt.

---

## 8. Kiểm thử

### 8.1 File test

| File | Nội dung |
|---|---|
| `backend/test/coganh.rules.test.ts` | `KE` (góc 3 · tâm 8 · `(0,1)` 3 · **tổng bậc 112**) · bàn khởi đầu 8/8/9 đúng ô · gánh 1 hướng, 2 hướng cùng lúc, **không dây chuyền**, **tự chui vào không bị ăn** · dò nhóm + khí · vây nhóm 1 quân (chẹt), nhóm 4 quân, nhiều nhóm cùng lúc · `bamThe` · `tinhGoiY` |
| `backend/test/coganh.engine.test.ts` | 7 guard §5 · thắng khi địch còn 0 quân · hoà do lặp thế lần 3 · hoà do chạm 200 nước · `onTimeout` xử thua · `nuocCuoi.an` đúng · thứ tự dòng log |
| `backend/test/coganh.module.test.ts` | `viewFor` có `goiY` cho người tới lượt và `{}` cho người kia, **và không chứa `lichSuThe`** · `onPlayerLeave` giữ đủ 2 người · **`onPlayerLeave` KHÔNG ghi đè `ketThuc` đã có** (ca đua hai đồng hồ, §2.9) · `relinkPlayer` đổi cả `winnerId` · `rejoinableName` · `shouldAbort` |
| `backend/test/coganh.batBien.test.ts` | Xem §8.2 |
| `frontend/src/games/coganh/hinhHoc.test.ts` | `toaDo()` và `duongKe()` — **26 nét** (5 ngang + 5 dọc + 16 chéo), chéo chính khi `(h+c)` chẵn và chéo phụ khi lẻ |

### 8.2 File bất biến — thay cho phép quét treo ván

Không có pha chờ nên **không có tổ hợp (số người × pha × ai rời) để quét**. Thay vào đó:
**300 ván đánh ngẫu nhiên tới cùng, với `rng` gieo hạt cố định.** Chạy dưới một giây, hoàn
toàn tất định nên không bao giờ chập chờn, và **commit luôn** — khác đợt fuzz vứt đi ở Đảo
Chính.

Năm bất biến:

1. Tổng quân luôn đúng **16**; `ban` luôn 25 phần tử và chỉ chứa `0|1|2`.
2. **Người tới lượt luôn có ít nhất một nước đi hợp lệ.** ← §2.8 được kiểm bằng máy. Đây là
   bất biến quan trọng nhất của cả game.
3. Mọi ván kết thúc trong **≤ 200 nước**.
4. **Số quân của người vừa đi không bao giờ giảm** (gánh/vây chỉ biến quân địch thành quân ta).
5. `ketThuc` một khi đã đặt thì không đổi nữa.

### 8.3 Fuzz tạm

Ngoài file trên, chạy thêm **một đợt fuzz 5000 ván, KHÔNG commit, xoá sau** theo bài học #6.
Fuzz không thấy được lỗi giao diện — phần đó phải soi riêng (§11).

### 8.4 Cổng chất lượng sau mỗi task

```
cd backend  && npm test && npx tsc --noEmit
cd frontend && npx tsc -b && npm run build && npx vitest run
```

Đạt: backend ≥ 705 test xanh, frontend ≥ 81 test xanh, `tsc` sạch, `vite build` exit 0.

---

## 9. Frontend

```
frontend/src/games/coganh/
  types.ts          ~30   CoGanhViewState, GoiYNuoc (gương của backend)
  hinhHoc.ts        ~35   toaDo(), duongKe() — HÀM THUẦN, có test
  hinhHoc.test.ts   ~40
  BanCo.tsx        ~180   bàn cờ
  CoGanhView.tsx   ~140   khung quanh bàn + đồng hồ + màn kết
  tour.ts          ~110   kịch bản hướng dẫn
```

Hình học tách riêng khỏi `types.ts` vì đó là **thứ duy nhất của frontend test tự động
được** — môi trường chạy là `node`, không có testing-library nên không render được component.

`MiniGameScreen` đã cho sẵn header, cột log, chat, nút `?`, nút Thoát. View chỉ vẽ phần bàn.

### 9.1 `BanCo.tsx` — hai lớp chồng nhau

**Lớp dưới:** `<svg viewBox="0 0 100 100" aria-hidden="true">` vẽ **26 nét** — 5 ngang,
5 dọc, và **16 đoạn chéo, mỗi ô vuông nhỏ đúng một đoạn, xen kẽ nhau**. Quy tắc suy thẳng từ
§2.2: ô vuông có góc trên-trái `(h,c)` lấy **chéo chính** khi `(h+c)` chẵn, lấy **chéo phụ**
khi lẻ. Chính cái xen kẽ này tạo ra hình sao đặc trưng của bàn Cờ Gánh.

**Lớp trên:** **25 `<button>`** định vị tuyệt đối tại `left: c*25%`, `top: h*25%`
(dịch `-50%` cả hai chiều). Mỗi nút mang tối đa 5 trạng thái hình: có quân Đen/Trắng/trống ·
đang được chọn · là điểm đến hợp lệ · vừa đổi màu ở nước trước · là nguồn/đích nước vừa đi.

`aria-label` đầy đủ, ví dụ `Hàng 3 cột 2, trống, đi được, ăn 2 quân`. Vùng chạm theo chuẩn
`min-h-[48px]` của đợt mobile.

**Frontend có bản sao hình học đường kẻ, và điều đó chấp nhận được** — vì nó *chỉ dùng để
vẽ*. Mọi quyết định về luật đến từ `goiY` của server. Hai bên lệch nhau thì hậu quả xấu nhất
là một nét vẽ sai, **không bao giờ là một nước đi sai**.

### 9.2 Tương tác

Bấm quân của mình → chọn. Bấm chấm sáng → gửi `di_chuyen`. Bấm lại quân đó → bỏ chọn. Bấm
quân khác của mình → chuyển chọn.

**Xem trước quân bị ăn — chỗ rủi ro nhất của cả đợt:**

- **PC:** `onMouseEnter` chấm đến → các ô trong `an` viền vàng nhấp nháy.
- **Mobile** không có hover → mỗi chấm đến **hiện sẵn badge số quân ăn được** khi
  `an.length > 0`; **chạm giữ 400 ms** cũng bật nhấp nháy mà không đi nước đó.

Chạm giữ phải cẩn thận không nuốt mất cú chạm thường: đo bằng `pointerdown`/`pointerup`, quá
400 ms thì **huỷ nước đi** và chỉ hiện xem trước.

Đồng hồ: đếm ngược ở client, **khởi động lại mỗi khi nhận state mới** (server re-arm cùng
lúc) — đúng khuôn `CoupView.tsx` dòng ~21. Không tái dùng được nguyên khối vì `DongHo` của
Coup là component nội bộ đóng gói biến đếm cục bộ; viết lại ~20 dòng.

### 9.3 Một trường chỉ dành cho hướng dẫn

`CoGanhViewState` có thêm **`moPhongChon?: number`**.

> **Server không bao giờ gửi trường này.** Nó tồn tại vì "ô đang được chọn" là state cục bộ
> bên trong `BanCo`, không nằm trong `view` — nên nếu không có nó, kịch bản hướng dẫn **không
> có đường nào** bảo bàn cờ hiện sẵn chấm đích, và bước 2 của tour sẽ ra một bàn cờ trống
> trơn kèm lời giải thích về thứ không hiện ra.

**Phải dùng nó làm GIÁ TRỊ DỰ PHÒNG, tuyệt đối không phải giá trị khởi tạo của `useState`:**

```tsx
const [chonTay, setChonTay] = useState<number | null>(null);
const dangChon = chonTay ?? view.moPhongChon ?? null;   // ĐÚNG

// const [dangChon] = useState(view.moPhongChon ?? null);   // SAI — xem dưới
```

Lý do, đã kiểm bằng code chứ không suy đoán: `TourModal.tsx` dòng ~43 render `<View>` ở
**cùng một vị trí trong cây React qua mọi bước, không có `key`**. React coi đó là cùng một
instance, mà `useState(x)` chỉ đọc `x` ở lần mount đầu tiên. Dùng làm giá trị khởi tạo thì
`moPhongChon` của bước 2 **không bao giờ có tác dụng** — trừ khi người dùng vào tour đúng ở
bước 2, tức là lỗi sẽ ẩn hiện thất thường, loại khó chịu nhất.

Cách dự phòng còn an toàn tuyệt đối vì sân khấu tour có `pointer-events-none` (dòng ~39) —
trong tour không ai bấm được vào bàn, nên `chonTay` luôn `null` và `moPhongChon` luôn thắng.
Ngoài tour thì `moPhongChon` luôn `undefined` nên `chonTay` toàn quyền. Hai chế độ không bao
giờ giẫm chân nhau.

> **KHÔNG sửa `TourModal.tsx` để thêm `key={buoc}`.** Đó cũng chữa được lỗi, nhưng file này
> là hạ tầng chung của 3 tour đang chạy, không có test nào che, và chưa ai kiểm bằng trình
> duyệt. Sửa cục bộ trong `BanCo` thì bán kính ảnh hưởng bằng không.

Hệ quả kéo theo, cần biết khi viết kịch bản: sân khấu tour `pointer-events-none` nên
**hiệu ứng xem trước khi rê chuột cũng không chạy được trong tour**. Vì vậy bước 3–5 dạy gánh
và vây phải kể chuyện bằng `nuocCuoi.an` (trạng thái sẵn có trong view), chứ không trông vào
tương tác chuột.

---

## 10. Hướng dẫn chơi — 6 bước, 4 điểm neo

`NEO = { banCo, oVuaDi, dongHo, bangQuan }`

| Bước | Neo | Nội dung |
|---|---|---|
| 1 | `banCo` | Bàn 5×5, **đường chéo chỉ có ở một số điểm** — quân đứng đâu thì đi được mấy hướng |
| 2 | `banCo` | Bấm quân của mình → hiện chấm đích. Đi **một bước** vào điểm trống. *(Ván giả đặt `moPhongChon`)* |
| 3 | `oVuaDi` | **Gánh** — đi vào giữa hai quân địch thẳng hàng, cả hai đổi màu |
| 4 | `oVuaDi` | **Tự chui vào giữa hai quân địch thì KHÔNG chết** — chỉ người đi nước cờ mới ăn được |
| 5 | `oVuaDi` | **Vây** — nhóm quân hết điểm trống liền kề thì đổi màu cả nhóm. Chẹt chính là vây nhóm một quân |
| 6 | `dongHo` + `bangQuan` | 60 giây mỗi nước, hết giờ thua. Thắng khi đối thủ hết sạch quân |

Điểm neo `oVuaDi` gắn vào ô `nuocCuoi.den` — **không cần thêm trường nào cho riêng hướng
dẫn**, vì ván thật cũng có `nuocCuoi`. Kịch bản chỉ việc dựng ván giả với `nuocCuoi` trỏ
đúng ô muốn nói tới, và `nuocCuoi.an` tự lo phần tô sáng quân đổi màu.

**Hàm `van()` phải trả kiểu view THẬT (`CoGanhViewState`), không phải `Record<string,
unknown>`** — đây là chỗ đã sửa sau review đợt hướng dẫn chơi: `TourStep.view` có kiểu
`unknown` và `TourModal` ép kiểu đúng một lần, nhờ vậy object literal của ván giả được
TypeScript kiểm tra đầy đủ. Đó là cơ chế an toàn duy nhất cho tính năng này, vì frontend chạy
`environment: 'node'` và không có testing-library nên không render test được.

---

## 11. Phải kiểm tay trên trình duyệt

Không tự động hoá được. Đánh dấu ✅ khi đã chơi thật.

- [ ] Bàn vẽ đúng hình sao: chéo xen kẽ, `(0,1)` không có chéo, tâm có đủ 8 hướng.
- [ ] Bấm quân mình → chấm đích hiện đúng chỗ, không hiện ở ô có quân.
- [ ] Bấm quân đối thủ → không có gì xảy ra, không toast đỏ.
- [ ] **PC:** rê chuột lên chấm đích → đúng những quân sẽ đổi màu nhấp nháy.
- [ ] **Mobile:** badge số quân ăn được hiện đúng; **chạm thường vẫn đi được nước** (không
      bị luật chạm-giữ nuốt mất); chạm giữ 400 ms hiện xem trước mà **không** đi.
- [ ] Gánh: đi vào giữa 2 quân địch → cả hai đổi màu, có tô sáng, log đúng.
- [ ] Tự chui vào giữa 2 quân địch → **không** mất quân.
- [ ] Vây: dồn một nhóm địch hết khí → cả nhóm đổi màu, tô sáng đủ cả nhóm.
- [ ] Ván kết thúc khi một bên hết quân → màn thắng, nút Chơi lại (chủ phòng).
- [ ] Đồng hồ đếm ngược đúng, reset mỗi nước, hết giờ → xử thua, có log.
- [ ] Đối thủ bấm Thoát → mình thấy màn thắng, **không** bị đá về sảnh.
- [ ] F5 giữa ván → vào lại đúng thế cờ, đúng lượt.
- [ ] Mở hướng dẫn **giữa ván thật** → lỗ sáng bám vào ván GIẢ, không phải ván thật nằm dưới.
- [ ] Cả 6 bước hướng dẫn đều có thứ để trỏ vào; **bước 2 phải hiện sẵn chấm đích**.
- [ ] Sảnh: phòng 3 người chọn Cờ Gánh → cảnh báo + khoá nút Bắt Đầu (đúng, không phải bug).
- [ ] 4 game cũ vẫn chạy y như trước.

---

## 12. Không làm (YAGNI)

Ghi rõ để không ai tự ý thêm:

- **Không** bot/AI.
- **Không** khán giả — phòng 2 người là trần cứng.
- **Không** luật "mở cờ" (bên bị vây kín được đối thủ nhường một nước) — nó thêm một pha chờ,
  tức là mất đúng ưu điểm đã chọn game này.
- **Không** bàn cỡ khác, **không** dị bản luật khác.
- **Không** lưu ván, xem lại ván, xếp hạng nhiều ván.
- **Không** 3D.
- **Không** đổi luật hay giao diện của 4 game hiện có, **không** sửa `TourModal.tsx` (§9.3).
- **Không** thêm hay đổi tên sự kiện socket nào.
- **Không lật bàn theo người xem.** Cả hai người nhìn cùng một hướng, quân Trắng luôn ở
  trên. Lật bàn cho "quân mình luôn ở dưới" là quy ước hay của cờ, nhưng nó tạo ra hai hệ
  chỉ số (hiển thị và logic) phải ánh xạ qua lại — đúng loại lỗi câm, mà lại nằm ở tầng
  frontend, tầng duy nhất không có test nào che. Không đáng đổi ở phiên bản đầu.

---

## 13. Lộ trình 4 phiên

| # | Nội dung | Rủi ro | Chơi được? |
|---|---|---|---|
| 1 | `types.ts` + `rules.ts` + `coganh.rules.test.ts`. Thuần hàm, không đụng gì khác | Thấp | Chưa |
| 2 | `engine.ts` + `module.ts` + đăng ký `GameId`/`registry.ts` + 3 file test còn lại (engine, module, bất biến) | Thấp | Chưa (chưa có UI) |
| 3 | FE `types.ts` + `hinhHoc.ts` + `hinhHoc.test.ts` + `BanCo.tsx` + `CoGanhView.tsx` + đăng ký `GAME_VIEWS` | **Cao nhất** | ✅ **Chơi được** |
| 4 | `tour.ts` + đăng ký `TOUR_SCRIPTS` + hồi quy toàn bộ + cập nhật `docs/PROGRESS.md`, `README.md` | Thấp | ✅ |

**Phiên 3 là phiên nguy hiểm nhất** — không phải vì luật, mà vì nó là **tầng duy nhất không
có test tự động nào che**. Xong phiên 3 là chạy ngay danh sách §11.

---

## 14. Hạn chế đã biết, không sửa

1. **Chỉ 2 người chơi.** Phòng từ 3 người trở lên chọn Cờ Gánh thì sảnh cảnh báo và khoá nút
   Bắt Đầu cho tới khi có người rời hoặc đổi game. Đây là hành vi sẵn có và đúng của
   `GamePicker` — **đừng "sửa"**.
2. **Người đang chờ không xem trước được nước đi** (`goiY` chỉ gửi cho người tới lượt). Họ
   không đi được nên cũng không cần; nếu sau này muốn cho nghiên cứu thế cờ thì mở sau.
3. **Đồng hồ nước đi 60 giây trùng độ dài với ân hạn reconnect 60 giây** — xem §2.9.
