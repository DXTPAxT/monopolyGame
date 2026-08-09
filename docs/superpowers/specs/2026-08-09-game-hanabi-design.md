# SPEC — Game #6: Hanabi (Pháo Hoa)

> Ngày: 2026-08-09
> Trạng thái: đã duyệt thiết kế, chờ viết plan.
> Đọc kèm: `docs/PROGRESS.md`, `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md`
> (kiến trúc nền tảng), `docs/superpowers/specs/2026-08-09-game-coganh-design.md` (game gần nhất).

## 0. Vì sao chọn game này

Năm game hiện có đều là "tôi thắng = anh thua". Hanabi mở **hai** vùng cùng lúc:

1. **Hợp tác** — cả bàn cùng thắng hoặc cùng thua. Chưa game nào chạm tới.
2. **`viewFor` chạy ngược chiều** — Skull và Đảo Chính giấu bài NGƯỜI KHÁC khỏi người xem.
   Hanabi giấu bài **của chính người xem** và để lộ bài mọi người khác. Cùng một hook, chạy
   ngược. Nếu hợp đồng `viewFor` có chỗ ngầm giả định "giấu người khác", đây là chỗ nó lộ ra.

Tiêu chí đặt ra khi chọn: **2 người chơi phải hay**, **có yếu tố ngẫu nhiên**, hợp tác hoặc
đối đầu đều được. Hanabi đạt cả ba: chính thức 2–5 người, 2 người mỗi người cầm 5 lá và chơi
rất chặt; ngẫu nhiên đến từ việc rút bài.

**Số pha chờ: 0.** Mỗi lượt đúng một người hành động, không ai phải chờ quyết định của người
khác. Theo quy luật đo được ở `docs/PROMPT-SESSION-SAU.md`, điều này có hai hệ quả:
- Backend + test rẻ (như Cờ Gánh), **không cần `deadlockSweep`**;
- thay bằng **test bất biến gieo hạt cố định** kiểu `coganh.batBien.test.ts`.

---

## 1. Luật

### 1.1 Bộ bài

**50 lá = 5 màu × 10 lá.** Mỗi màu có các số theo phân bố:

```
1, 1, 1,  2, 2,  3, 3,  4, 4,  5
```

Năm màu: `do` 🟥 · `vang` 🟨 · `xanhLa` 🟩 · `xanhDuong` 🟦 · `trang` ⬜.

Lá số 1 có ba bản, số 5 chỉ có **một**. Bỏ nhầm lá 5 duy nhất của một màu là màu đó vĩnh viễn
không hoàn thành được — đó là nguồn căng thẳng chính của game.

**Không làm màu thứ 6 (cầu vồng) hay bất kỳ biến thể mở rộng nào.**

### 1.2 Chuẩn bị

| Số người | Số lá trên tay mỗi người |
|---|---|
| 2 hoặc 3 | **5** |
| 4 hoặc 5 | **4** |

- **8 xu manh mối** (dùng chung cả bàn).
- **3 cầu chì** (dùng chung cả bàn).
- Người chơi **cầm bài quay mặt ra ngoài**: thấy rõ bài mọi người khác, **không thấy bài mình**.

### 1.3 Lượt chơi

Theo lượt, mỗi lượt làm **đúng một** trong ba việc:

**a) Cho manh mối** — tốn 1 xu.
- Chỉ vào **một người khác**, nói **hoặc một màu, hoặc một con số**.
- Phải chỉ ra **TẤT CẢ** lá thoả điều kiện trong tay người đó.
- **Cấm** cho manh mối trỏ vào **0 lá**.
- **Cấm** tự cho mình manh mối.
- Không còn xu thì không cho manh mối được.

**b) Đánh một lá.**
- Nếu lá đó là số kế tiếp của dây pháo hoa cùng màu (`dây đang ở N`, lá là `N+1`) → **xếp được**,
  dây lên `N+1`.
- Xếp xong tới **số 5** → **hồi 1 xu manh mối** (chỉ khi đang dưới 8).
- Ngược lại → lá vào bãi thải, **cháy 1 cầu chì**.
- Sau đó rút 1 lá mới (nếu bộ bài còn).

**c) Bỏ một lá.**
- Lá vào bãi thải, **hồi 1 xu manh mối**.
- **Cấm bỏ bài khi đang đủ 8 xu.**
- Sau đó rút 1 lá mới (nếu bộ bài còn).

### 1.4 Vị trí lá và lá mới — quy ước bắt buộc

Khi một lá rời khỏi tay (đánh hoặc bỏ), các lá phía sau **dồn lên**, và **lá mới luôn thêm vào
CUỐI tay**. Nghĩa là **ô cuối cùng luôn là lá mới nhất**.

> Quy ước này phải nhất quán tuyệt đối vì người chơi dựa vào nó để suy luận ("lá cuối là lá
> vừa rút, chưa ai nói gì về nó"). Ghi chú manh mối **phải dồn cùng lá**, không được lệch ô —
> lệch một ô là toàn bộ thông tin của cả bàn sai.

### 1.5 Kết thúc ván

Ván kết thúc theo **một trong ba** đường:

| Đường | Điều kiện | `lyDo` |
|---|---|---|
| Hoàn hảo | Đủ 25 điểm (cả 5 dây tới số 5) | `hoan_hao` |
| Cháy hết cầu chì | Cầu chì thứ 3 cháy | `chay_cau_chi` |
| Hết bài | Bộ bài cạn, rồi **mỗi người chơi thêm đúng 1 lượt** | `het_bai` |

**Điểm = tổng số cao nhất của 5 dây.** Tối đa 25.

**QUYẾT ĐỊNH ĐÃ CHỐT — cháy hết cầu chì thì VẪN TÍNH ĐIỂM đã xếp được**, không phải 0 điểm.
Luật gốc cho 0 điểm; ta dùng biến thể phổ biến vì với hai người mới học, "14/25 — buổi diễn
đứt gánh giữa chừng" cho biết mình đi tới đâu, còn "0 điểm" thì không nói lên gì.

**Đếm ngược lượt cuối — thứ tự đúng (rất dễ sai một nhịp):**

```
Ở CUỐI mỗi lượt:
  nếu luotCuoiConLai === null và bộ bài đã cạn:
        luotCuoiConLai = số người chơi          ← khởi động đếm ngược, KHÔNG trừ
  ngược lại nếu luotCuoiConLai !== null:
        luotCuoiConLai -= 1
        nếu === 0 → kết thúc ván (het_bai), KHÔNG chuyển lượt
  chuyển lượt sang người kế
```

Kiểm bằng tay với 2 người A, B: A rút lá cuối → cuối lượt A đặt bộ đếm = 2 → tới lượt B →
cuối lượt B, 2→1 → tới lượt A → cuối lượt A, 1→0 → hết. **A và B mỗi người được đúng 1 lượt
nữa sau khi bộ bài cạn.** Đúng luật.

### 1.5b Bất biến then chốt: người tới lượt LUÔN có ít nhất một hành động hợp lệ

Đây là bất biến quan trọng nhất của cả game, tương đương "người tới lượt luôn có ≥1 nước đi"
của Cờ Gánh. **Không có nó thì ván treo vĩnh viễn.** Chứng minh:

1. **Tay bài không bao giờ rỗng.** Chừng nào bộ bài còn lá thì đánh/bỏ đều rút lá thay thế
   ngay, nên số lá trên tay giữ nguyên. Sau khi bộ bài cạn, cả bàn chỉ còn đúng `n` lượt
   (§1.5), mỗi người mất **nhiều nhất 1 lá**. Tay nhỏ nhất là 4, nên tay tối thiểu còn 3 lá.
   → **`danh` luôn khả dụng.**
2. Nếu `xuManhMoi === 0` thì `bo` khả dụng (`bo` chỉ bị cấm khi đang **đủ 8**).
3. Nếu `xuManhMoi === 8` thì `manhMoi` khả dụng — và luôn tồn tại manh mối hợp lệ, vì tay của
   người kia không rỗng (điểm 1) nên lá bất kỳ trong đó cho ta ít nhất một màu và một số trỏ
   vào ≥ 1 lá.

Ba điều trên phủ kín mọi giá trị của `xuManhMoi`, nên **không có trạng thái nào bí nước**.

> **Hệ quả cho người thực thi: TUYỆT ĐỐI KHÔNG thêm hành động `bo_luot` / "pass".** Nó không
> tồn tại trong luật Hanabi, và chứng minh trên cho thấy nó không cần thiết. Thêm vào là mở ra
> đường cho cả bàn bỏ lượt vô hạn.

Bất biến này được test ở §5.3 (bất biến 6).

### 1.6 Thang danh hiệu

| Điểm | Danh hiệu |
|---|---|
| 0–5 | Kinh hoàng — khán giả bỏ về giữa chừng |
| 6–10 | Xoàng — khán giả vỗ tay cho phải phép |
| 11–15 | Tàm tạm — khán giả gật gù |
| 16–20 | Hay — cả phố ngước lên nhìn |
| 21–24 | Tuyệt vời — người ta còn nhắc mãi |
| 25 | HOÀN HẢO — khán giả đứng dậy vỗ tay |

### 1.7 Không có đồng hồ lượt

`timerSeconds` trả `null`, `onTimeout` trả `null`. Hanabi bắt người chơi phải nghĩ; đặt đồng hồ
là phá game. Giống `nothanks` và `skull`.

### 1.8 Có người rời giữa ván

**QUYẾT ĐỊNH ĐÃ CHỐT — huỷ ván, cả phòng về sảnh.**

Game hợp tác không có khái niệm "bị loại", và **bài trên tay người rời chính là thông tin cả
bàn đang dựa vào** — mất họ là ván mất nghĩa. Ân hạn 60 giây để reconnect vẫn giữ nguyên như
mọi game khác; chỉ khi người đó thật sự rời thì mới huỷ.

Cơ chế: `onPlayerLeave` ghi log rồi `shouldAbort` trả `true`. `gameManager.leaveRoom`
(dòng ~172–184) đã sẵn sàng: nó gọi `onPlayerLeave`, rồi nếu `shouldAbort` thì đặt
`gameStarted = false`, `gameState = null` và phòng về sảnh.

⚠️ **Hệ quả phải biết trước:** vì `gameState` bị đặt `null`, **dòng log mà `onPlayerLeave` vừa
ghi sẽ mất theo** — người còn lại bị đưa thẳng về sảnh mà không đọc được nó. Đây là hành vi
sẵn có của nền tảng, không phải lỗi của Hanabi, và **không sửa ở đợt này**. Cứ ghi log cho nhất
quán với các module khác; đừng trông cậy vào nó để báo tin cho người dùng.

### 1.9 Chat

**QUYẾT ĐỊNH ĐÃ CHỐT — giữ chat tự do, thêm lời nhắc.** Không đụng hạ tầng chung.

Hanabi là game duy nhất mà chat là **lỗ hổng luật** chứ không phải tính năng (ở Skull và Đảo
Chính chat dùng để bịa và mặc cả). Nhưng mọi cách chặn đều thủng — người chơi luôn có Zalo bên
ngoài — và khoá chat cũng khoá luôn "hay quá!" cuối ván. Ở bàn thật game này cũng chỉ dựa vào
tự giác.

Việc phải làm: `HanabiView` hiện một dòng nhắc thường trực gần khung chat:

> *Luật cấm nói về bài. Chat để tán gẫu thôi nhé.*

---

## 2. Backend

### 2.1 Cấu trúc file

```
backend/src/platform/games/hanabi/
  types.ts     — mô hình + hằng số
  rules.ts     — HÀM THUẦN, không mutate state
  engine.ts    — máy trạng thái, được phép mutate
  module.ts    — adapter mỏng cắm vào GameModule
```

Đúng khuôn bốn game trước. **`rules.ts` phải thuần thật sự** — bài học từ Cờ Gánh: `timNhomBiVay`
từng dùng một `Uint8Array` khai ở cấp module rồi sửa nó, biến hàm thuần thành hàm có trạng thái
ẩn. Ở đây mọi hàm trong `rules.ts` chỉ đọc tham số và trả giá trị mới.

### 2.2 `types.ts`

```ts
import { BaseGameState } from '../../types';

export type MauLa = 'do' | 'vang' | 'xanhLa' | 'xanhDuong' | 'trang';

export const MOI_MAU: readonly MauLa[] = ['do', 'vang', 'xanhLa', 'xanhDuong', 'trang'];

/** Phân bố số trong MỘT màu: ba lá 1, hai lá 2/3/4, một lá 5. */
export const PHAN_BO_SO: readonly number[] = [1, 1, 1, 2, 2, 3, 3, 4, 4, 5];

export const XU_TOI_DA = 8;
export const CAU_CHI_TOI_DA = 3;

export interface La {
  /** Định danh duy nhất trong ván. FE dùng làm `key`; test dùng để bám đúng lá. */
  id: number;
  mau: MauLa;
  so: number;            // 1..5
}

/**
 * Manh mối đã ghi cho MỘT ô bài trên tay. Song song 1–1 với `tay`.
 * CÔNG KHAI với mọi người — ai cũng biết ai đã được nói gì.
 */
export interface GhiChu {
  mauDung: MauLa | null;   // đã được nói THẲNG là màu này
  soDung: number | null;   // đã được nói THẲNG là số này
  mauLoai: MauLa[];        // suy ra KHÔNG phải các màu này
  soLoai: number[];        // suy ra KHÔNG phải các số này
}

export interface NguoiChoiHanabi {
  id: string;
  name: string;
  color: string;
  /** BÍ MẬT VỚI CHÍNH CHỦ, công khai với mọi người khác. Xem §2.6. */
  tay: La[];
  /** Cùng độ dài với `tay`, cùng thứ tự. Công khai với tất cả. */
  ghiChu: GhiChu[];
}

export type LyDoKetThuc = 'hoan_hao' | 'het_bai' | 'chay_cau_chi';

export interface KetQua {
  lyDo: LyDoKetThuc;
  diem: number;         // 0..25
  danhHieu: string;
}

export interface HanabiState extends BaseGameState {
  roomCode: string;
  players: NguoiChoiHanabi[];
  /** Bài chưa rút. BÍ MẬT VỚI TẤT CẢ — kể cả thứ tự. */
  bo: La[];
  /** Số cao nhất đã xếp mỗi màu; 0 = chưa có lá nào. */
  phaoHoa: Record<MauLa, number>;
  baiThai: La[];              // công khai
  xuManhMoi: number;          // 0..8
  cauChiDaChay: number;       // 0..3
  luot: number;               // chỉ số trong `players`
  /** null = bộ bài chưa cạn. Ngược lại là số lượt còn lại của cả bàn. Xem §1.5. */
  luotCuoiConLai: number | null;
  ketQua: KetQua | null;
  logs: string[];
}
```

### 2.3 `rules.ts` — hàm thuần cần test

```ts
/** 50 lá đã xáo. Mọi ngẫu nhiên đi qua tham số `rng` — bài học #2. */
export function dungBo(rng: () => number): La[];

/** 2–3 người → 5 lá; 4–5 người → 4 lá. */
export function soLaTrenTay(soNguoi: number): number;

/** Lá này có xếp được lên dây pháo hoa hiện tại không. */
export function xepDuoc(phaoHoa: Record<MauLa, number>, la: La): boolean;

/** Tổng số cao nhất của 5 dây. */
export function tinhDiem(phaoHoa: Record<MauLa, number>): number;

export function danhHieuTheoDiem(diem: number): string;

/** Ghi chú rỗng cho một lá mới rút. */
export function ghiChuMoi(): GhiChu;

/**
 * Áp một manh mối lên tay một người. TRẢ VỀ mảng ghi chú MỚI, không sửa tham số.
 * Trả kèm danh sách vị trí khớp để engine ghi log và FE tô sáng.
 */
export function apDungManhMoi(
  tay: readonly La[],
  ghiChu: readonly GhiChu[],
  kieu: 'mau' | 'so',
  giaTri: MauLa | number,
): { ghiChu: GhiChu[]; viTriKhop: number[] };

/** Nhãn hiển thị của một lá, ví dụ 'Đỏ 3'. Chỉ dùng cho lá ĐÃ rời khỏi tay — xem §2.7. */
export function nhanLa(la: La): string;
```

**`apDungManhMoi` là hàm quan trọng nhất trong file.** Với mỗi ô `i`:

- Manh mối **màu `X`**: nếu `tay[i].mau === X` → `mauDung = X`; ngược lại → thêm `X` vào
  `mauLoai` (không thêm trùng).
- Manh mối **số `n`**: nếu `tay[i].so === n` → `soDung = n`; ngược lại → thêm `n` vào `soLoai`.

**Đây chính là quyết định "ghi cả phủ định" đã chốt.** Ở bàn thật, khi nghe *"lá 1 và 3 của bạn
là Đỏ"*, bạn nhận HAI thông tin: lá 1, 3 là đỏ, **và** lá 2, 4, 5 không đỏ. Vế thứ hai là gánh
nặng trí nhớ thuần tuý chứ không phải kỹ năng chơi, nên máy nhớ hộ.

### 2.4 Ranh giới "nhớ hộ" vs "suy luận hộ" — phải nói rõ để khỏi trôi dạt

| Được làm | Không được làm |
|---|---|
| Ghi manh mối khẳng định và phủ định vào `ghiChu` (server) | Đối chiếu với dây pháo hoa / bãi thải để kết luận "lá này đánh được" |
| FE gộp 4 dấu phủ định màu thành 1 kết luận màu (thông tin y hệt, chỉ hiển thị gọn hơn) | Tô sáng "lá an toàn để bỏ" |
| FE tô sáng trước khi gửi manh mối, để thấy nó sẽ trỏ vào lá nào | Gợi ý nên cho manh mối gì |

Vạch này nằm ở chỗ: **máy được phép nhớ những gì đã được NÓI RA; người chơi phải tự làm phần
đối chiếu với tình hình trên bàn.** Phần đối chiếu đó chính là game.

### 2.5 `engine.ts` — ba hành động

| `action.type` | Tham số | Guard (câu lỗi phải giữ nguyên từng chữ) |
|---|---|---|
| `danh` | `viTri: number` | ván chưa xong · đúng lượt · `viTri` hợp lệ |
| `bo` | `viTri: number` | ván chưa xong · đúng lượt · `viTri` hợp lệ · `xuManhMoi < 8` |
| `manhMoi` | `toiId: string`, `kieu: 'mau'\|'so'`, `giaTri: MauLa\|number` | ván chưa xong · đúng lượt · `xuManhMoi ≥ 1` · `toiId ≠ playerId` · người nhận tồn tại · khớp ≥ 1 lá |

**Bảng câu lỗi — dùng nguyên văn:**

| Tình huống | Câu lỗi |
|---|---|
| Không phải lượt | `Không phải lượt của bạn!` |
| Ván đã xong | `Ván đã kết thúc.` |
| `viTri` ngoài khoảng | `Vị trí lá không hợp lệ.` |
| `bo` khi đủ 8 xu | `Đang đủ 8 xu manh mối — không bỏ bài lúc này được.` |
| `manhMoi` khi hết xu | `Hết xu manh mối rồi — hãy đánh hoặc bỏ một lá.` |
| `manhMoi` cho chính mình | `Không thể tự cho mình manh mối.` |
| `manhMoi` tới người không tồn tại | `Không tìm thấy người chơi này.` |
| `manhMoi` trỏ vào 0 lá | `Manh mối phải chỉ vào ít nhất một lá.` |
| `action.type` lạ | `Hành động không hợp lệ.` |

**Thứ tự trong `danh` — bắt buộc đúng nhịp:**

```
1. lấy la = tay[viTri]; bỏ khỏi tay và bỏ ghiChu[viTri] CÙNG LÚC
2. nếu xepDuoc → phaoHoa[la.mau] = la.so
       nếu la.so === 5 và xuManhMoi < 8 → xuManhMoi += 1
   ngược lại → baiThai.push(la); cauChiDaChay += 1
3. ghi log (có nêu tên lá — lá đã rời khỏi tay nên công khai được)
4. nếu cauChiDaChay === 3 → kết thúc 'chay_cau_chi', DỪNG (không rút, không chuyển lượt)
   nếu tinhDiem === 25    → kết thúc 'hoan_hao',    DỪNG
5. rút lá mới nếu bộ bài còn
6. kết thúc lượt (§1.5)
```

Bước 4 phải nằm **trước** bước 5: cháy cầu chì thứ ba rồi thì không rút thêm lá, và điểm chốt
tại đó.

**Chỉ `danh` mới kết thúc ván bằng `chay_cau_chi` hoặc `hoan_hao`** — hai đường đó đều bắt
nguồn từ việc đánh một lá. `bo` và `manhMoi` chỉ có thể kết thúc ván qua đường `het_bai`, và
đường đó nằm trong nhịp "kết thúc lượt" dùng chung (§1.5).

**Cả ba hành động đều đi qua cùng một hàm `ketThucLuot`.** Không viết ba bản riêng — đếm ngược
lượt cuối lệch một nhịp là lỗi hay xảy ra nhất ở đây.

**Thứ tự trong `manhMoi` — cũng phải đúng nhịp:**

```
1. kiểm mọi guard KHÔNG tốn gì: đúng lượt · còn xu · không tự cho mình · người nhận tồn tại
2. gọi apDungManhMoi để LẤY viTriKhop  ← chỉ tính toán, chưa ghi gì vào state
3. nếu viTriKhop rỗng → trả lỗi 'Manh mối phải chỉ vào ít nhất một lá.'  ← CHƯA trừ xu
4. tới đây mới: xuManhMoi -= 1 và gán mảng ghi chú mới cho người nhận
5. ghi log
6. kết thúc lượt
```

> Bước 3 phải nằm **trước** bước 4. Trừ xu rồi mới phát hiện manh mối trỏ vào 0 lá là **mất
> trắng một xu của cả bàn** cho một hành động bị từ chối — lỗi âm thầm, không ai nhận ra cho
> tới khi thiếu xu ở cuối ván.

**`bo` cũng vậy:** kiểm `xuManhMoi < 8` **trước** khi rút lá khỏi tay.

### 2.5b `init` — ai đi trước, và chỗ duy nhất được gọi `Math.random()`

**Người đi trước: `luot = 0`, tất định, không xáo.** Cờ Gánh phải bốc thăm bên đi trước vì đi
trước có lợi. Hanabi là game **hợp tác** — không ai được lợi gì khi đi trước, nên bốc thăm chỉ
làm test khó viết mà không đổi được gì. Người đầu danh sách phòng đi trước.

**Ngẫu nhiên (bài học #2):** `dungBo` nhận tham số `rng: () => number`, và **`module.ts` là
file duy nhất được gọi `Math.random()`** — nó truyền `Math.random` vào `dungBo`. Hợp đồng
`GameModule.init(roomCode, players, settings)` không có chỗ nhận `rng`, nên không thể luồn
xuống sâu hơn; đây đúng khuôn mà `coganh/module.ts` đang dùng.

**Hệ quả cho test:** test luồng chơi **không đi qua `init`** — dựng thẳng `HanabiState` bằng
một hàm `van()` trong file test, gán tay bài và bộ bài đúng như mình muốn. Chỉ
`hanabi.module.test.ts` mới gọi `init` thật, và chỉ để kiểm hình dạng (đúng số lá, đúng số
người, `luot === 0`), không kiểm giá trị lá cụ thể.

Chia bài trong `init`: chia **lần lượt từng người một lá cho tới đủ**, lấy từ cuối `bo` bằng
`pop()`. Cách chia không ảnh hưởng gì tới luật (bộ đã xáo), nhưng phải cố định để test đoán được.

### 2.6 `viewFor` — điểm cốt lõi của cả spec

```ts
viewFor(state, viewerId) {
  const { bo, ...conLai } = state;
  return {
    ...conLai,
    soLaConLai: bo.length,
    players: state.players.map((p) => ({
      id: p.id, name: p.name, color: p.color,
      // ĐẢO NGƯỢC so với Skull và Đảo Chính:
      // giấu bài của CHÍNH người xem, để lộ bài của mọi người khác.
      tay: p.id === viewerId ? null : p.tay,
      soLaTrenTay: p.tay.length,
      ghiChu: p.ghiChu,      // manh mối thì ai cũng thấy của ai
    })),
  };
}
```

**Ba nguồn phải giấu** (bài học #4 — "`viewFor` phải giấu ĐỦ mọi nguồn, không chỉ bài đối thủ"):

1. **`bo`** — bộ bài chưa rút. Giấu với TẤT CẢ, kể cả thứ tự. Thay bằng `soLaConLai`.
2. **`players[viewer].tay`** — bài của chính người xem. Đây là nguồn không game nào trước có.
3. **`logs`** — xem §2.7. Đây là nguồn **dễ quên nhất**.

### 2.7 Cạm bẫy riêng của Hanabi: rò rỉ qua LOG

Nền tảng chỉ có **một** mảng `logs` dùng chung, phát cho mọi người qua `logsFrom`. **Không có
cơ chế lọc log theo người xem.** Nên phải có một bất biến cứng:

> **Log chỉ được nêu danh tính (màu + số) của lá đã RỜI KHỎI TAY.**

Cụ thể:

| Sự kiện | Log | Vì sao |
|---|---|---|
| Đánh lá | ✅ được nêu `Đỏ 3` | lá đã rời tay, ai cũng thấy |
| Bỏ lá | ✅ được nêu | lá đã vào bãi thải |
| **Rút lá mới** | ❌ **TUYỆT ĐỐI không nêu** | chính chủ không được biết lá mình vừa rút |
| Cho manh mối | ✅ được nêu màu/số và **vị trí** | đó chính là nội dung manh mối, người nhận được biết |

Câu log khi rút phải là **`{tên} rút 1 lá mới.`** — không màu, không số. Chỉ ghi khi bộ bài còn lá.

> Đây là thứ mà một agent viết code cẩu thả sẽ vi phạm ngay ở dòng đầu tiên, vì viết
> `pushLog(\`${p.name} rút ${nhanLa(laMoi)}\`)` là phản xạ tự nhiên. Phải có test riêng.

### 2.8 Bảng log — thứ tự dòng có ý nghĩa (bài học #3)

```
init          Bắt đầu ván Pháo Hoa — {n} người, mỗi người {k} lá.
              Cả bàn cùng một phe: xếp đủ 5 dây pháo hoa từ 1 tới 5.

manhMoi       {A} mách {B}: lá {ds vị trí, 1-based} mang màu {Màu}. (còn {x} xu)
              {A} mách {B}: lá {ds vị trí, 1-based} mang số {n}. (còn {x} xu)

danh (được)   {A} đánh lá {i} — {Màu} {n}. Xếp được! Dây {Màu} lên {n}.
danh (tới 5)  {A} đánh lá {i} — {Màu} 5. Dây {Màu} hoàn thành! Hồi 1 xu manh mối.
danh (tới 5,  {A} đánh lá {i} — {Màu} 5. Dây {Màu} hoàn thành!
  đang đủ 8    ↑ BỎ vế "Hồi 1 xu" — hoàn thành dây khi đang đủ 8 xu là có thật
  xu)            (xu chỉ hồi khi đang dưới 8), và ghi "hồi 1 xu" là nói sai sự thật.
danh (hỏng)   {A} đánh lá {i} — {Màu} {n}. Không xếp được, cháy 1 cầu chì ({c}/3).

bo            {A} bỏ lá {i} — {Màu} {n}. Hồi 1 xu manh mối (còn {x}).

rút           {A} rút 1 lá mới.

bộ bài cạn    Bộ bài đã hết — mỗi người còn đúng 1 lượt cuối.

kết thúc      Kết thúc: {diem}/25 — {danhHieu}
```

Vị trí lá trong log đếm từ 1 cho người đọc, dù trong code là 0-based.

### 2.9 `module.ts`

```ts
export const hanabiModule: GameModule<HanabiState> = {
  id: 'hanabi',
  displayName: 'Pháo Hoa',
  description: 'Cùng một phe. Bạn thấy bài người khác nhưng không thấy bài mình.',
  minPlayers: 2,
  maxPlayers: 5,
  init, handleAction, viewFor,
  isFinished: (s) => s.ketQua !== null,
  onPlayerLeave,        // ghi log "X đã rời phòng — ván không thể tiếp tục."
  shouldAbort: (s) => s.ketQua === null,   // §1.8: chưa xong mà mất người → về sảnh
  relinkPlayer,         // chỉ đổi id trong `players`; không nơi nào khác giữ id
  rejoinableName: (s, id) => (s.ketQua ? null : s.players.find(p => p.id === id)?.name ?? null),
  timerSeconds: () => null,
  onTimeout: () => null,
};
```

`maxPlayers: 5` là con số chính thức của Hanabi. Nền tảng cho tối đa 6, nhưng bộ 50 lá không
chia đủ cho 6 người theo luật gốc — không nới.

`relinkPlayer` đơn giản hơn mọi game trước: `KetQua` **không chứa id người chơi nào** (hợp tác,
không có người thắng riêng), nên chỉ cần đổi `players[].id`.

---

## 3. Gia cố điểm đăng ký — bắt buộc làm trước khi thêm game

Phần này **không phải** thuộc Hanabi, nhưng phải làm cùng đợt, vì nó là thứ đã khiến game thứ 5
suýt thành 1678 dòng code chết (bài học #9).

### 3.1 Hiện trạng đã kiểm

Bài học #10 — "dùng `Record<GameId, …>` để trình biên dịch ép đủ khoá" — **mới áp dụng ở 1
trong 4 bảng**:

| Bảng | Kiểu hiện tại | Quên game mới → `tsc` đỏ? | Hỏng thế nào nếu quên |
|---|---|---|---|
| `frontend/src/components/lobby/GamePicker.tsx` `BANG_GAME` | `Record<GameId, …>` | ✅ ĐỎ | — |
| `backend/src/platform/registry.ts` `GAME_MODULES` | `Partial<Record<GameId, …>>` | ❌ xanh | `getGameModule` ném lỗi lúc bắt đầu ván |
| `frontend/src/games/registry.tsx` `GAME_VIEWS` | `Record<string, …>` | ❌ xanh | vào ván xong màn hình trắng |
| `frontend/src/games/tourRegistry.ts` `TOUR_SCRIPTS` | `Record<string, …>` | ❌ xanh | mất nút `?`, **không ai biết** |

### 3.2 Việc phải làm

**a) `GAME_MODULES` bỏ `Partial`:**

```ts
export const GAME_MODULES: Record<GameId, GameModule<any>> = { … };
```

Mọi game đều có module nên `Record` đầy đủ dùng được. Giữ nguyên `if (!mod) throw` trong
`getGameModule` — `id` có thể tới từ payload socket nên vẫn cần chốt chặn lúc chạy.

**b) `GAME_VIEWS` và `TOUR_SCRIPTS` thành `Record<GameId, X | null>`.**

Không thể là `Record<GameId, X>` đầy đủ vì **Cờ Tỷ Phú cố ý vắng mặt ở cả hai**: nó dùng
`Board.tsx` riêng chứ không đi qua `MiniGameScreen`, và hướng dẫn của nó bị bỏ qua có chủ ý vì
bàn là WebGL. Cho `null` tường minh vừa ép đủ khoá, vừa ghi lại rằng sự vắng mặt đó là **cố ý**:

```ts
export const GAME_VIEWS: Record<GameId, ComponentType<GameViewProps> | null> = {
  monopoly: null,   // cố ý: Cờ Tỷ Phú dùng Board.tsx riêng, không qua MiniGameScreen
  nothanks: NoThanksView, skull: SkullView, coup: CoupView,
  coganh: CoGanhView, hanabi: HanabiView,
};

/** Tra cứu an toàn từ chuỗi bất kỳ — payload socket không có kiểu. */
export function layView(gameId: string | null | undefined) {
  return gameId ? (GAME_VIEWS[gameId as GameId] ?? null) : null;
}
```

```ts
export const TOUR_SCRIPTS: Record<GameId, TourScript | null> = {
  monopoly: null,   // cố ý: bàn WebGL, không khoét lỗ sáng vào từng ô được
  nothanks: noThanksTour, skull: skullTour, coup: coupTour,
  coganh: coGanhTour, hanabi: hanabiTour,
};

export function layTour(gameId: string | null | undefined): TourScript | null {
  return gameId ? (TOUR_SCRIPTS[gameId as GameId] ?? null) : null;
}
export function coTour(gameId: string | null | undefined): boolean {
  return layTour(gameId) !== null;
}
```

**c) Đổi các chỗ dùng sang hàm tra cứu.** `MiniGameScreen.tsx` (dòng 31, 101),
`GameLobby.tsx` (dòng 308, 535), `tour/TourModal.tsx` (dòng 22) hiện đánh chỉ số thẳng vào
bảng. Đổi sang `layView(...)` / `layTour(...)`.

Đây còn vá thêm một lỗi kiểu âm thầm: với `Record<string, T>` và không bật
`noUncheckedIndexedAccess`, `TOUR_SCRIPTS['gõ-sai']` được TypeScript coi là `TourScript` chứ
không phải `undefined` — nghĩa là gõ sai khoá thì lỗi chỉ nổ lúc chạy.

### 3.3 Giới hạn của cách chữa này — nói thẳng, đừng tưởng bở

`Record<GameId, X | null>` ép bạn **khai một khoá**, chứ không ép bạn khai **giá trị thật**.
Vẫn viết được `hanabi: null` rồi ship một game chết. Nó chỉ biến sự quên lặng lẽ thành một
quyết định phải gõ ra bằng tay.

**Cho nên cổng cuối cùng vẫn là con mắt:** trước khi coi Hanabi là xong, **phải mở sảnh và nhìn
thấy thẻ game, bấm vào, chơi được một lượt.** Đúng như bài học #9. Nay đã có Playwright, việc
này kiểm tự động được — xem §6.

### 3.4 Năm điểm đăng ký cho Hanabi

1. `backend/src/platform/types.ts` — thêm `'hanabi'` vào union `GameId`
2. `backend/src/platform/registry.ts` — thêm vào `GAME_MODULES`
3. `frontend/src/types/game.ts` — thêm `'hanabi'` vào union `GameId` (gương của backend)
4. `frontend/src/games/registry.tsx` — thêm vào `GAME_VIEWS`
5. `frontend/src/games/tourRegistry.ts` — thêm vào `TOUR_SCRIPTS`

**Thẻ ở sảnh** (`GamePicker.BANG_GAME`) tự đỏ khi thiếu, nhưng nội dung phải khớp `module.ts`:

```ts
hanabi: {
  displayName: 'Pháo Hoa',
  description: 'Cùng một phe. Bạn thấy bài người khác nhưng không thấy bài mình.',
  minPlayers: 2, maxPlayers: 5, emoji: '🎆',
},
```

⚠️ `BANG_GAME` có trường **`emoji`** mà `GameModule` bên backend không có — dễ quên vì bốn
trường kia đều copy thẳng từ module.

Sau khi làm §3.2, **cả bốn bảng (2, 4, 5 và `GamePicker`) đều đỏ nếu thiếu**. Chỉ còn mục 1 và
3 — hai union — là phải nhớ bằng đầu.

---

## 4. Frontend

### 4.1 File mới

```
frontend/src/games/hanabi/
  types.ts          — kiểu view (gương của viewFor)
  HanabiView.tsx    — màn hình
  tour.ts           — kịch bản hướng dẫn
```

Không dùng 3D. DOM + Tailwind, đúng như bốn game mini trước.

### 4.2 Bố cục (đã duyệt)

```
┌──────────────────────────────────────────────┐
│ 🎆 8 xu manh mối    💣 ●●○    🂠 34 lá còn    │
├──────────────────────────────────────────────┤
│ DÂY PHÁO HOA   🟥3  🟦1  🟩–  🟨2  ⬜–        │
│ BÃI THẢI       🟦1 🟥1 🟩2 …                  │
├──────────────────────────────────────────────┤
│ MINH — bạn thấy rõ bài của Minh              │
│ ╔════╗┌────┐┌────┐╔════╗┌────┐               │
│ ║🟥 3║│🟦 1││🟩 4│║🟥 1││🟨 2│               │
│ ╚════╝└────┘└────┘╚════╝└────┘               │
│   ↑ hai lá này sáng vì đang rê 🟥            │
│                                              │
│ Cho manh mối:  Màu [🟥][🟦][🟩][🟨][⬜]        │
│                Số  [1][2][3][4][5]           │
│   → "Lá 1 và 4 của bạn là 🟥"       [GỬI]    │
├──────────────────────────────────────────────┤
│ BÀI CỦA BẠN — úp, chỉ thấy manh mối          │
│ ┌────┐┌────┐┌────┐┌────┐┌────┐               │
│ │🟥 ✗2││ ✗🟥││🟥 2││ ✗🟥││ ✗🟥│               │
│ └────┘└────┘└────┘└────┘└────┘               │
│  chọn 1 lá →  [Đánh]  [Bỏ]                   │
└──────────────────────────────────────────────┘
```

Với 3–5 người, các tay đối phương xếp chồng theo chiều dọc trong vùng cuộn được; tay của mình
luôn dính đáy.

### 4.3 Cách cho manh mối (đã duyệt)

**Chọn thuộc tính trước, lá tự sáng.** Bấm một màu hoặc một số → **mọi** lá khớp trong tay người
đang chọn sáng lên, kèm câu xem trước *"Lá 1 và 4 của bạn là 🟥"*, rồi mới bấm **Gửi**.

Lý do chọn cách này thay vì "bấm vào lá rồi chọn nói gì": nó **dạy đúng luật**. Manh mối luôn
trỏ vào TẤT CẢ lá khớp, không bao giờ trỏ được vào riêng một lá. Cách kia trực giác hơn nhưng
gieo đúng hiểu lầm tai hại nhất của người mới.

Khi có từ 3 người trở lên, phải chọn người nhận trước (bấm vào thảm của họ).

### 4.4 Hiển thị ghi chú trên mỗi lá

- `mauDung` / `soDung` → hiện đậm, ví dụ `🟥 2`.
- `mauLoai` / `soLoai` → hiện mờ, gạch chéo: `✗🟥` `✗2`.
- **FE được phép gộp**: nếu `mauLoai` đã đủ 4 màu thì hiện thẳng màu còn lại như đã biết. Đó là
  cùng một thông tin, chỉ trình bày gọn hơn. **Không** đối chiếu với dây pháo hoa hay bãi thải
  (§2.4).

### 4.5 Lời nhắc chat

Một dòng chữ nhỏ thường trực trong `HanabiView`: *"Luật cấm nói về bài. Chat để tán gẫu thôi nhé."*

### 4.6 Màn kết thúc

Điểm `{n}/25`, danh hiệu, lý do kết thúc, 5 dây pháo hoa ở trạng thái cuối, và nút **Chơi lại**
cho chủ phòng (dùng `restart_game` sẵn có).

### 4.7 Hướng dẫn tương tác (`tour.ts`)

**7 bước = 1 giới thiệu + 6.**

Bước **GIỚI THIỆU** không có `anchor`, thẻ canh giữa màn hình, trả lời 4 câu bắt buộc:
2–5 người · 20 phút · điều làm nên game là *bạn thấy bài mọi người trừ bài mình* · thắng bằng
cách xếp đủ 5 dây pháo hoa từ 1 tới 5.

Sáu bước sau: dây pháo hoa → tay đối phương (thấy rõ) → tay mình (úp, chỉ có manh mối) →
cho manh mối → đánh bài & cầu chì → bỏ bài & hồi xu.

**Điểm neo dùng bảng hằng `NEO`** dùng chung giữa `HanabiView.tsx` và `tour.ts` — gõ sai là
`tsc` đỏ. Đúng khuôn bốn kịch bản hiện có.

⚠️ **Cạm bẫy đã biết, phải chặn:** giá trị mô phỏng lựa chọn của người dùng trong tour (lá đang
chọn, màu đang rê) phải là **giá trị DỰ PHÒNG**, không phải giá trị khởi tạo `useState`.
`TourModal` render `<View>` ở cùng vị trí và **không có `key`**, nên component không remount
giữa các bước — dùng làm giá trị khởi tạo thì từ bước 2 trở đi nó không đổi nữa. Đây đúng lỗi
đã mắc ở `moPhongChon` của Cờ Gánh.

---

## 5. Kiểm thử

### 5.1 Cổng chất lượng — chạy sau MỖI task, không ngoại lệ

```
cd backend;  npm test; npx tsc --noEmit
cd frontend; npx tsc -b; npm run build; npx vitest run
```

Mốc hiện tại: backend **771 test xanh** (47 file), frontend **88 test xanh**. **Số test xanh
không được giảm.**

### 5.2 Test backend bắt buộc

| File | Nội dung |
|---|---|
| `hanabi.rules.test.ts` | `dungBo` (đúng 50 lá, đúng phân bố 3/2/2/2/1 mỗi màu, id duy nhất) · `soLaTrenTay` · `xepDuoc` · `tinhDiem` · `danhHieuTheoDiem` ở cả 6 bậc · `apDungManhMoi` ghi **cả** khẳng định lẫn phủ định · `apDungManhMoi` không sửa tham số đầu vào |
| `hanabi.engine.test.ts` | `danh` xếp được / không xếp được · hồi xu khi hoàn thành dây · `bo` hồi xu · `manhMoi` trừ xu · dồn lá và **dồn ghi chú cùng nhịp** · lá mới vào cuối tay · toàn bộ 9 câu lỗi ở §2.5 |
| `hanabi.ketThuc.test.ts` | 3 cầu chì → dừng ngay, **vẫn tính điểm đã xếp**, không rút thêm lá · 25 điểm → `hoan_hao` · hết bài → đếm ngược đúng **n lượt** (kiểm riêng cho 2 và 4 người) |
| `hanabi.viewFor.test.ts` | **Test chống rò rỉ, chạy NGƯỢC:** view của P **không** chứa `mau`/`so` bài của chính P · **có** chứa bài của mọi người khác · **không** chứa `bo` · `ghiChu` của mọi người đều thấy được |
| `hanabi.log.test.ts` | **Log lúc rút không nêu tên lá** (§2.7) · đối chiếu từng chữ toàn bộ bảng log §2.8 |
| `hanabi.batBien.test.ts` | Quét bất biến gieo hạt cố định — xem §5.3 |
| `hanabi.module.test.ts` | `action.type` lạ · sai lượt · `onPlayerLeave` + `shouldAbort` đưa về sảnh · `relinkPlayer` đổi đúng id |

Thêm: cập nhật `platform.registry.test.ts` cho 6 game.

### 5.3 `hanabi.batBien.test.ts` — thay cho `deadlockSweep`

Hanabi **không có pha chờ nào**, nên không cần phép quét vét cạn kiểu `skull`/`coup`. Dùng
khuôn `coganh.batBien.test.ts`: **300 ván gieo hạt cố định** (2–5 người), đánh ngẫu nhiên trong
số nước hợp lệ, kiểm sau **mỗi** hành động:

1. **Tổng lá luôn đúng 50**: `bo.length + Σ tay.length + baiThai.length + Σ phaoHoa[màu] === 50`.
   (Dây pháo hoa cao `N` nghĩa là đúng `N` lá đã được xếp ở màu đó.)
2. `0 ≤ xuManhMoi ≤ 8` và `0 ≤ cauChiDaChay ≤ 3`.
3. **`ghiChu.length === tay.length`** với mọi người, ở mọi thời điểm. Đây là bất biến hay vỡ
   nhất — lệch một ô là cả bàn suy luận sai mà không ai biết.
4. Mọi ván **đều kết thúc** trong số bước có trần.
5. `phaoHoa[màu]` không bao giờ giảm, và không bao giờ vượt 5.
6. **Người tới lượt luôn có ≥ 1 hành động hợp lệ** — bất biến chống treo ván ở §1.5b.
   Kiểm bằng cách liệt kê hành động khả dụng và khẳng định danh sách không rỗng.
7. **Không có `La.id` trùng nhau** ở bất kỳ đâu trong ván (`bo` + mọi `tay` + `baiThai` phải là
   50 id đôi một khác nhau). Bắt được lỗi nhân bản lá khi dồn tay — loại lỗi mà bất biến 1
   không thấy, vì tổng vẫn đúng 50 nếu vừa nhân bản vừa đánh rơi.

Test tất định nên commit được, khác với fuzz.

### 5.4 Fuzz tạm (không commit, xoá sau)

Theo bài học #6: sau phép quét, chạy thêm vài nghìn ván ngẫu nhiên không gieo hạt để soát.
**Fuzz không thấy được lỗi giao diện** — phần đó thuộc §6.

### 5.5 Test frontend

Frontend chạy `environment: 'node'`, không có testing-library, nên **không render test được**.
Test được phần hàm thuần: gộp ghi chú để hiển thị, tính danh sách lá sẽ được manh mối trỏ vào.
Phần còn lại thuộc §6.

---

## 6. Kiểm thử bằng trình duyệt (Playwright) — không được bỏ

Playwright đã cài và chạy được. Bài học #9 nói thẳng: **cổng chất lượng không phát hiện được
"game mới có tới tay người dùng hay không"**.

**Cạm bẫy số một:** token reconnect nằm ở `localStorage` dưới một khoá `ctp_token`, nên
**mỗi người chơi phải là một `BrowserContext` riêng**.

Danh sách bắt buộc, xếp theo mức quan trọng:

1. **Mở sảnh, nhìn thấy thẻ "Pháo Hoa", bấm chọn được, bắt đầu ván được.** Đây là mục đã trượt
   ở game thứ 5 — làm trước tiên.
2. **Bắt khung WebSocket thật và chứng minh không rò rỉ:** trong `game_state_update` gửi cho
   người chơi A, `tay` của A phải là `null`, `tay` của B phải có đủ `mau`/`so`, và **không có
   trường `bo`**. Đây là thứ Playwright kiểm tốt hơn mắt người.
3. **Đọc toàn bộ `logs` sau một ván đầy đủ và khẳng định không dòng nào nêu tên lá ở nhịp rút**
   (§2.7).
4. Cho manh mối: bấm màu → đúng những lá khớp sáng lên; câu xem trước đúng; gửi xong ghi chú
   hiện đúng ở cả hai bên.
5. Đánh sai → cầu chì giảm; đánh đúng tới 5 → hồi xu.
6. Bỏ bài khi đủ 8 xu → nút bị khoá, không phải toast đỏ.
7. Thoát giữa ván → cả phòng về sảnh (§1.8).
8. F5 giữa ván trong 60 giây → vào lại thấy đúng ván, **và vẫn không thấy bài mình**.
9. Tour: bước giới thiệu có thẻ canh giữa và **không khoét lỗ sáng** — đếm `rect` trong
   `#tour-mask` phải ra **1**. Mở tour **giữa ván thật** để xác nhận lỗ sáng bám vào ván giả.
10. Màn hình cao 720px: không có phần nào bị cắt. *(Cờ Gánh đang tồn đọng đúng lỗi này — xem
    "Việc tồn đọng" mục 1 trong `docs/PROMPT-SESSION-SAU.md`.)*
11. Cuộn ngang: `documentElement.scrollWidth > clientWidth` phải là `false`.

---

## 7. Không làm (YAGNI)

Ghi rõ để không ai tự ý thêm:

- **Không** làm màu thứ 6 (cầu vồng) hay biến thể mở rộng nào.
- **Không** làm đồng hồ lượt (§1.7).
- **Không** cho máy suy luận hộ "lá này đánh được" (§2.4).
- **Không** khoá chat hay thêm nút biểu cảm định sẵn (§1.9).
- **Không** nới lên 6 người.
- **Không** làm khán giả, xếp hạng nhiều ván, lưu database, bot/AI.
- **Không** đụng luật hay giao diện của năm game hiện có. Phần duy nhất chạm vào hạ tầng chung
  là §3, và nó chỉ đổi **kiểu** cùng cách tra cứu, không đổi hành vi.
- **Không** nâng `reactions.ts` lên `platform/` — Hanabi không có pha chờ nên không cần. Việc
  tồn đọng đó vẫn để nguyên, chờ game nào thật sự cần.

---

## 8. Ước lượng chi phí

Dùng mô hình hiệu chỉnh từ số đo lại 4 game (test ≈ **1.35 ×** backend, và tỷ lệ đang tăng dần
vì mỗi game mới đều gánh thêm một phép quét):

| Phần | Ước |
|---|---|
| Backend (`types` 70 · `rules` 150 · `engine` 200 · `module` 90) | ~510 |
| Test backend (1.35 ×) | ~690 |
| Frontend (`types` 60 · `HanabiView` 420) | ~480 |
| Tour | ~130 |
| Gia cố điểm đăng ký (§3) + 5 điểm đăng ký | ~60 |
| **Tổng** | **~1870** |

Con số này **cao hơn mức ~1620 đã báo lúc chọn game**. Lý do: khi thiết kế chi tiết mới thấy
frontend có nhiều mảnh hơn tưởng (5 cột pháo hoa, bãi thải gộp theo màu, 2–5 tay bài, bộ dựng
manh mối có tô sáng, badge ghi chú trên từng lá), và §3 là khoản phát sinh sau khi đọc code.

Ghi lại để đối chiếu sau — bài học #11 nói ước lượng luôn thấp, riêng phần test lệch tới 52%.
Lần này tôi cố ý ước cao hơn thay vì thấp hơn.

---

## 9. Rủi ro đã biết

| Rủi ro | Mức | Cách chặn |
|---|---|---|
| Rò rỉ bài qua **log** (§2.7) | **Cao** — phản xạ tự nhiên là viết sai | `hanabi.log.test.ts` + mục 3 của §6 |
| `ghiChu` lệch ô với `tay` khi dồn lá | **Cao** — hỏng âm thầm, cả bàn suy luận sai | Bất biến 3 + 7 của §5.3 |
| Trừ xu trước khi biết manh mối trỏ vào 0 lá | Trung bình — mất xu âm thầm | Thứ tự bắt buộc ở cuối §2.5 |
| Đếm ngược lượt cuối lệch một nhịp | Trung bình | Ví dụ kiểm tay ở §1.5 + test riêng cho 2 và 4 người |
| `viewFor` chạy ngược nên dễ viết nhầm thành như Skull | Trung bình | `hanabi.viewFor.test.ts` khẳng định **cả hai chiều** |
| Tự ý thêm hành động "bỏ lượt" cho chắc | Trung bình — mở đường treo ván | §1.5b chứng minh không cần; §7 cấm |
| Người chơi nói bài qua chat | Thấp | Chấp nhận có ý thức (§1.9) |
| Thêm game mà không tới tay người dùng | Thấp sau §3 | §3 + mục 1 của §6 |
