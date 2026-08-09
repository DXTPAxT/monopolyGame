# Plan — Hướng dẫn chơi đầy đủ cho cả 6 game

Spec: `docs/superpowers/specs/2026-08-10-huong-dan-day-du-design.md`

> **Đọc hết mục "Global Constraints" trước khi gõ dòng code đầu tiên.**
> Plan này viết sẵn TOÀN BỘ code cần dán. Không phải mô tả — là code thật, dán được ngay.

---

## Global Constraints

### Đợt này làm gì

Chỉ sửa **văn bản hướng dẫn**. Thêm một bước "Thành phần" vào tour của 5 game mini, và viết lại
nội dung hộp trợ giúp của Cờ Tỷ Phú vì nó đang mô tả luật đã bị gỡ bỏ.

### DANH SÁCH FILE ĐƯỢC PHÉP SỬA — ngoài danh sách này là cấm

| File | Được làm gì |
|---|---|
| `frontend/src/games/hanabi/tour.ts` | Thêm 1 phần tử vào mảng `steps` |
| `frontend/src/games/nothanks/tour.ts` | Thêm 1 phần tử vào mảng `steps` |
| `frontend/src/games/skull/tour.ts` | Thêm 1 phần tử vào mảng `steps` |
| `frontend/src/games/coup/tour.ts` | Thêm 1 phần tử vào mảng `steps` |
| `frontend/src/games/coganh/tour.ts` | Thêm 1 phần tử vào mảng `steps` |
| `frontend/src/components/HelpButton.tsx` | Thay nội dung **bên trong** `<div className="space-y-4 ...">` |
| `docs/PROGRESS.md` | Thêm mục mới ở cuối + đính chính dòng GO |

### CẤM TUYỆT ĐỐI

- **Cấm sửa bất cứ gì trong `backend/`.** Không một dòng. Đợt này không đụng luật.
- Cấm sửa `frontend/src/components/tour/` (khung tour dùng chung).
- Cấm sửa mọi file `*View.tsx`.
- Cấm sửa `frontend/src/games/*/types.ts` (nơi khai bảng `NEO`).
- Cấm thêm thư viện npm.
- Cấm đổi khung modal của `HelpButton.tsx` — giữ nguyên `role="dialog"`, xử lý phím Escape,
  các lớp Tailwind của lớp bọc. **Chỉ đổi nội dung bên trong.**

### BA CHỖ CHẾT NGƯỜI

**1. KHÔNG được sửa số tiền GO thành $200.**

`docs/PROGRESS.md` có câu "GO về chuẩn $200". **Câu đó SAI.** Engine thật:

```
backend/src/game/board.ts:15      export const GO_SALARY = 300;
backend/src/game/engine/movement.ts:27    player.money += 600;
```

Hộp trợ giúp hiện ghi "$300 / đáp đúng $600" — **đúng rồi, giữ nguyên**. Nếu bạn thấy mình đang
sửa con số này thì dừng lại: bạn đang tin tài liệu thay vì tin mã nguồn.

**2. Mọi `anchor` phải lấy từ hằng `NEO`, không bao giờ gõ chuỗi trần.**

Viết `anchor: NEO.banCo` ✅ — viết `anchor: 'coganh-ban-co'` ❌. Gõ sai tên hằng thì `tsc` đỏ
ngay; gõ sai chuỗi trần thì không ai biết cho tới khi mở tour thấy lỗ sáng trỏ vào chỗ trống.

**3. Bước mới phải chèn ở vị trí THỨ HAI, không phải cuối mảng.**

Ngay sau bước giới thiệu (bước không có `anchor`). Đặt cuối là người chơi đọc luật xong mới biết
bộ bài gồm gì — vô dụng.

### Cổng chất lượng mỗi task

```
cd frontend
npx tsc -b          # phải sạch, không output
npx vitest run      # phải 97 test xanh, KHÔNG ĐƯỢC GIẢM
```

Backend không đụng, nên `cd backend; npm test` phải giữ nguyên **879 test xanh**.

### Bảng dữ kiện — TỰ KIỂM TRƯỚC KHI VIẾT

Mọi con số dưới đây phải tự chạy lệnh xác minh. Đây không phải thủ tục thừa: lỗi mà đợt này đi
sửa sinh ra chính vì có người tin tài liệu thay vì đọc mã.

```bash
cd backend/src

# Pháo Hoa
grep -n "PHAN_BO_SO\|SO_LA_TRONG_BO\|XU_TOI_DA\|CAU_CHI_TOI_DA\|DIEM_TOI_DA" platform/games/hanabi/types.ts
grep -n -A 2 "soLaTrenTay" platform/games/hanabi/rules.ts

# Không, Cảm Ơn!
grep -n "slice(0, 24)\|>= 6 ? 9 : 11" platform/games/nothanks/rules.ts

# Sọ & Hoa Hồng
grep -n "hand: \['rose'" platform/games/skull/module.ts
grep -n "loseRandomCard" platform/games/skull/engine.ts

# Đảo Chính
grep -n "deck.push(vai, vai, vai)" platform/games/coup/rules.ts
grep -n "coins: 2" platform/games/coup/module.ts

# Cờ Gánh
grep -n -A 12 "export function banKhoiDau" platform/games/coganh/rules.ts

# Cờ Tỷ Phú
grep -n "GO_SALARY\|HOUSE_TOTAL\|HOTEL_TOTAL" game/board.ts
grep -n "player.position !== tileId" game/engine/build.ts
grep -n "ownerVisits < 2" game/engine/build.ts
grep -rn "auction" . | wc -l     # PHẢI RA 0
grep -rn "'trade'" . | wc -l     # PHẢI RA 0
```

---

## Task 1 — Pháo Hoa: bước "Thành phần"

**File:** `frontend/src/games/hanabi/tour.ts`

Mở mảng `steps`. Tìm bước đầu tiên (tiêu đề `'Pháo Hoa (Hanabi) — Game bài hợp tác đặc sắc'`),
nó kết thúc bằng `view: van(),` rồi `},`. **Chèn ngay sau dấu `},` đó** khối sau:

```ts
    {
      anchor: NEO.bangDieuKhien,
      title: 'Bộ bài: 50 lá, và chỉ MỘT lá 5 mỗi màu',
      body: 'Bộ có 50 lá — 5 màu, mỗi màu 10 lá: ba lá [1], hai lá [2], hai lá [3], hai lá [4], và duy nhất MỘT lá [5]. Hãy nhớ kỹ con số cuối: bỏ nhầm hay đánh hỏng lá 5 nào là dây màu đó chết đứng ở 4 điểm, không cách nào cứu. Ngược lại lá [1] có tới ba bản nên đầu ván bỏ một lá 1 là nước an toàn nhất. Mỗi người cầm 5 lá khi bàn có 2–3 người, còn 4 lá khi bàn có 4–5 người.',
      view: van(),
    },
```

**Kiểm:** `NEO` đã được nhập sẵn ở đầu file (dòng `import { NEO } from './types';`) — không cần
thêm import.

**Xác minh:**
```bash
cd frontend
npx tsc -b                                            # sạch
grep -c "title:" src/games/hanabi/tour.ts             # phải ra 8 (7 cũ + 1 mới)
```

Commit: `docs(tour): Pháo Hoa — thêm bước thành phần bộ bài`

---

## Task 2 — Không, Cảm Ơn!: bước "Thành phần"

**File:** `frontend/src/games/nothanks/tour.ts`

Chèn ngay sau bước giới thiệu (`title: 'Không, Cảm Ơn! — luật ba dòng'`):

```ts
    {
      anchor: NEO.laBai,
      title: '33 lá, nhưng chỉ 24 lá được chơi',
      body: 'Bộ bài đánh số từ 3 tới 35 — tổng cộng 33 lá. Nhưng đầu mỗi ván, 9 lá bị rút ra và KHÔNG AI được xem, nên thực tế chỉ 24 lá xuất hiện. Đây là chỗ khiến game khó hơn vẻ ngoài: lá liền kề mà bạn đang ôm bài chờ có thể đã bị loại khỏi ván từ đầu. Giữ lá 20 để đợi 21 là một canh bạc, không phải nước chắc ăn. Mỗi người bắt đầu với 11 chip, riêng bàn đủ 6 người thì mỗi người 9 chip.',
      view: van(),
    },
```

**Kiểm:** file này khai `NEO` ngay trong chính nó (dòng `export const NEO = {...}`) — không cần
import gì thêm.

**Xác minh:**
```bash
npx tsc -b
grep -c "title:" src/games/nothanks/tour.ts           # phải ra 7 (6 cũ + 1 mới)
```

Commit: `docs(tour): Không Cảm Ơn — thêm bước thành phần bộ bài`

---

## Task 3 — Sọ & Hoa Hồng: bước "Thành phần"

**File:** `frontend/src/games/skull/tour.ts`

Chèn ngay sau bước giới thiệu (`title: 'Sọ & Hoa Hồng — cân não bằng thẻ úp'`):

```ts
    {
      anchor: NEO.thamCuaToi,
      title: 'Bốn thẻ, mặt sau giống hệt nhau',
      body: 'Mỗi người bắt đầu với đúng 4 thẻ: ba Hoa Hồng và một Sọ. Mặt sau bốn thẻ giống hệt nhau nên khi úp xuống, không ai — kể cả bạn sau vài vòng — phân biệt được bằng mắt. Điều đáng nhớ nhất: khi lật trúng Sọ, bạn mất MỘT THẺ NGẪU NHIÊN, và nó hoàn toàn có thể chính là lá Sọ của bạn. Mất Sọ nghĩa là mất luôn thứ vũ khí duy nhất để gài người khác — từ đó về sau bạn chỉ còn Hoa để đặt. Hết sạch thẻ là bị loại khỏi ván.',
      view: van(),
    },
```

**Xác minh:**
```bash
npx tsc -b
grep -c "title:" src/games/skull/tour.ts              # phải ra 8 (7 cũ + 1 mới)
```

Commit: `docs(tour): Sọ & Hoa Hồng — thêm bước thành phần thẻ`

---

## Task 4 — Đảo Chính: bước "Thành phần"

**File:** `frontend/src/games/coup/tour.ts`

Chèn ngay sau bước giới thiệu (`title: 'Đảo Chính — game của nói dối'`):

```ts
    {
      anchor: NEO.luoiNguoiChoi,
      title: 'Mười lăm lá — mỗi vai có tới BA bản',
      body: 'Bộ bài gồm 15 lá: 5 vai, mỗi vai đúng 3 lá. Mỗi người được chia 2 lá úp và 2 xu; số lá thừa nằm úp giữa bàn. Con số 3 đó quan trọng hơn vẻ ngoài của nó: khi hai người cùng tuyên bố mình là Công Tước, rất có thể CẢ HAI đều đang nói thật. Đây chính là lý do thách bừa rất đắt — bạn dễ tưởng ai đó nói dối chỉ vì vai kia "đã có người nhận rồi".',
      view: van(),
    },
```

**Xác minh:**
```bash
npx tsc -b
grep -c "title:" src/games/coup/tour.ts               # phải ra 11 (10 cũ + 1 mới)
```

Commit: `docs(tour): Đảo Chính — thêm bước thành phần bộ bài`

---

## Task 5 — Cờ Gánh: bước "Thành phần"

**File:** `frontend/src/games/coganh/tour.ts`

Chèn ngay sau bước giới thiệu (`title: 'Cờ Gánh — cờ dân gian Việt Nam'`):

```ts
    {
      anchor: NEO.banCo,
      title: 'Tám quân mỗi bên, và tổng luôn là 16',
      body: 'Bàn 5×5 có 25 điểm. Mỗi bên vào trận với 8 quân xếp kín một nửa vành ngoài — trọn một hàng 5 quân cộng 3 điểm trên cột bên cạnh — chừa vùng giữa 3×3 trống. Vì quân bị ăn ĐỔI MÀU chứ không bị nhấc ra, tổng trên bàn luôn đúng 16 quân từ đầu tới cuối. Hệ quả rất lớn: mỗi quân bạn ăn được là chênh lệch HAI quân, vì bạn được thêm một còn đối phương mất một. Đó là lý do một nước gánh trúng hai quân đủ sức lật ngược cả ván.',
      view: van(),
    },
```

**Xác minh:**
```bash
npx tsc -b
grep -c "title:" src/games/coganh/tour.ts             # phải ra 8 (7 cũ + 1 mới)
```

Commit: `docs(tour): Cờ Gánh — thêm bước thành phần bàn cờ`

---

## Task 6 — Cờ Tỷ Phú: viết lại nội dung hộp trợ giúp

**File:** `frontend/src/components/HelpButton.tsx`

⚠️ **Đây là task quan trọng nhất của đợt.** Nội dung hiện tại mô tả luật đã bị gỡ bỏ từ
2026-06-23 — người chơi đang bị dạy sai.

### Cách làm

Mở file. Tìm khối bắt đầu bằng:

```tsx
            {/* then the guide content as sections */}
            <div className="space-y-4 text-slate-300 text-xs leading-relaxed">
```

và kết thúc bằng `</div>` đóng khối đó (ngay trước `</div>` của modal). **Thay toàn bộ phần giữa
hai mốc đó** bằng nội dung dưới đây. Giữ nguyên chính dòng `<div className="space-y-4 ...">` và
thẻ đóng của nó.

```tsx
              {/* Mục tiêu */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Mục tiêu</h3>
                <p className="mb-1">Thắng theo một trong hai cách:</p>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Là người cuối cùng chưa phá sản.</li>
                  <li>
                    <span className="text-emerald-400 font-semibold">Thắng nhanh</span> — đạt được
                    một trong ba điều sau là thắng ngay lập tức: sở hữu trọn <b>3 nhóm màu</b>,
                    hoặc trọn <b>1 cạnh bàn cờ</b>, hoặc <b>cả 4 nhà ga</b>.
                  </li>
                </ul>
              </section>

              {/* Thành phần */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Thành phần</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Bàn 40 ô: 22 ô đất, 4 nhà ga, 2 ô tiện ích, 2 ô thuế, 6 ô rút thẻ.</li>
                  <li>Mỗi người khởi đầu với <b>$1500</b>.</li>
                  <li>Kho chung: <b>64 nhà</b> và <b>24 khách sạn</b> — hết kho thì không ai xây thêm được.</li>
                  <li>32 lá thẻ: 16 Cơ Hội, 16 Quỹ Cộng Đồng.</li>
                </ul>
              </section>

              {/* Xếp thứ tự lượt */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Xếp thứ tự lượt</h3>
                <p>Đầu ván cả bàn đổ xúc xắc một lượt để quyết định ai đi trước. Ai bằng điểm nhau thì đổ lại riêng nhóm đó cho tới khi phân định.</p>
              </section>

              {/* Lượt chơi */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Lượt chơi</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Đổ 2 xúc xắc, đi theo số điểm.</li>
                  <li>Đổ đôi được đi thêm lượt.</li>
                  <li>Đổ đôi 3 lần liên tiếp thì vào tù.</li>
                  <li>Mỗi lượt có <b>30 giây không hoạt động</b> — cứ bấm một nút bất kỳ là đồng hồ chạy lại từ đầu.</li>
                </ul>
              </section>

              {/* Mua đất */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Mua đất</h3>
                <p>Dừng ở ô đất trống thì bạn chọn mua hoặc bỏ qua. <b>Bỏ qua thì ô đó vẫn thuộc ngân hàng</b> và chờ người sau — bản này không có đấu giá.</p>
              </section>

              {/* Tiền thuê */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Tiền thuê</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Dừng ở đất người khác thì phải trả tiền thuê.</li>
                  <li>Sở hữu trọn nhóm màu thì thuê <b>gấp đôi</b> — nhưng chỉ áp dụng khi ô đó <b>chưa xây nhà</b>. Xây rồi thì tính theo bậc nhà.</li>
                  <li>Ô tiện ích tính theo bội số xúc xắc, không phải số tiền cố định.</li>
                </ul>
              </section>

              {/* Xây dựng */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Xây dựng</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li><b>Chỉ xây được khi bạn đang đứng trên chính ô đất của mình.</b> Đây là điểm khác lớn nhất so với luật cờ tỷ phú quen thuộc.</li>
                  <li><b>Không cần</b> sở hữu trọn nhóm màu, và <b>không có</b> luật xây đều.</li>
                  <li>Lần đáp đầu tiên (lúc mua): xây được tối đa 4 nhà.</li>
                  <li>Từ lần đáp thứ hai trở đi: mở khoá nâng lên Khách Sạn.</li>
                  <li>Không xây được trên ô đang cầm cố.</li>
                </ul>
              </section>

              {/* Cầm cố */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Cầm cố</h3>
                <p>Thiếu tiền thì cầm cố đất để nhận <b>50%</b> giá mua. Chuộc lại tốn 50% cộng thêm 10% lãi. Ô đang cầm cố không thu tiền thuê và không xây được.</p>
              </section>

              {/* Nhà tù */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Nhà tù</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Trả $50 để ra.</li>
                  <li>Dùng thẻ "Ra Tù Miễn Phí".</li>
                  <li>Hoặc đổ được xúc xắc đôi.</li>
                </ul>
              </section>

              {/* Ô Sân Bay */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2"><span aria-hidden="true">✈️</span> Ô Sân Bay (ô 20)</h3>
                <ul className="space-y-1 ml-4 list-disc">
                  <li>Mặc định bật; chủ phòng có thể tắt ở sảnh.</li>
                  <li>Đáp xuống ô này thì mua vé <b>$100</b> để bay tới bất kỳ ô đất trống nào, hoặc ô đất của chính bạn.</li>
                  <li>Bay <b>không</b> được thưởng tiền đi qua ô Bắt Đầu. Tới nơi thì xử lý như đáp xuống bình thường — nên bay về đất của mình là cách xây nhà chủ động.</li>
                </ul>
              </section>

              {/* Thẻ Cơ Hội / Quỹ Cộng Đồng */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Cơ Hội &amp; Quỹ Cộng Đồng</h3>
                <p>Tổng 32 lá (16 mỗi loại). Rút thẻ và làm theo nội dung ghi trên đó.</p>
              </section>

              {/* Đi qua ô GO */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Ô Bắt Đầu (GO)</h3>
                <p>Đi qua ô Bắt Đầu nhận $300, đáp <b>đúng</b> ô Bắt Đầu nhận $600.</p>
              </section>

              {/* Phá sản */}
              <section>
                <h3 className="font-bold text-indigo-300 mb-2">Phá sản</h3>
                <p>Nợ mà không đủ tiền thì bạn được gom tiền trước: bán nhà, cầm cố đất. Chỉ khi bán hết vẫn không đủ mới tính là phá sản, và toàn bộ tài sản chuyển cho chủ nợ.</p>
              </section>

              {/* Mẹo */}
              <section>
                <h3 className="font-bold text-emerald-400 mb-2"><span aria-hidden="true">💡</span> Mẹo chiến lược</h3>
                <p>Vì chỉ xây được khi đứng trên đất của mình, hãy mua những ô <b>gần nhau</b> để vòng nào cũng có cơ hội đáp lại mà nâng cấp. Và đừng quên ba cửa thắng nhanh — gom 4 nhà ga thường rẻ hơn nhiều so với đua xây khách sạn.</p>
              </section>
```

### Xác minh Task 6

```bash
cd frontend
npx tsc -b
npx vitest run                                        # 97 xanh

# Các câu SAI phải biến mất hoàn toàn.
# ⚠️ Chú ý: nội dung MỚI cố ý vẫn chứa chữ "đấu giá" và "xây đều" trong hai câu PHỦ ĐỊNH
# ("bản này không có đấu giá", "không có luật xây đều") — giữ lại là đúng, vì người chơi quen
# Monopoly sẽ đi tìm hai thứ đó. Nên phải grep CÂU SAI cụ thể, không grep từ khoá trần.
grep -c "đem ra đấu giá" src/components/HelpButton.tsx        # phải ra 0
grep -c "đấu giá với tất cả" src/components/HelpButton.tsx    # phải ra 0
grep -c "Giao dịch" src/components/HelpButton.tsx             # phải ra 0
grep -c "Phải xây đều" src/components/HelpButton.tsx          # phải ra 0
grep -c "trọn nhóm màu thì thuê gấp đôi và được xây nhà" src/components/HelpButton.tsx  # phải ra 0

# Các câu ĐÚNG mới phải có mặt:
grep -c "không có đấu giá" src/components/HelpButton.tsx      # phải ra 1
grep -c "không có</b> luật xây đều" src/components/HelpButton.tsx  # phải ra 1
grep -c "Thắng nhanh" src/components/HelpButton.tsx           # phải ra 1
grep -c "Sân Bay" src/components/HelpButton.tsx               # phải ra 1

# Con số GO phải còn NGUYÊN:
grep -c '\$300' src/components/HelpButton.tsx         # phải ra 1
grep -c '\$600' src/components/HelpButton.tsx         # phải ra 1

# Khung modal không được đụng:
grep -c 'role="dialog"' src/components/HelpButton.tsx # phải ra 1
grep -c "Escape" src/components/HelpButton.tsx        # phải ra 1
```

Commit: `docs(help): Cờ Tỷ Phú — hộp trợ giúp bám đúng luật hiện hành`

---

## Task 7 — Kiểm bằng Playwright + chốt sổ

### 7a. Cài Playwright ở thư mục TẠM

Không đụng `package.json` của dự án.

```bash
mkdir -p /tmp/kiem-tour && cd /tmp/kiem-tour
npm init -y
npm i playwright
npx playwright install chromium
```

### 7b. Chạy hai server

```bash
cd backend && npm run dev      # cổng 5000
cd frontend && npm run dev     # cổng 5173
```

### 7c. Bảy mục phải kiểm

Với **mỗi** trong 5 game mini: vào sảnh → chọn game → mở tour bằng nút `?` → đi hết mọi bước.

| # | Mục | Đạt khi |
|---|---|---|
| 1 | Bước "Thành phần" xuất hiện đúng **vị trí thứ 2** | Bấm Tiếp một lần từ bước đầu là thấy nó |
| 2 | Lỗ sáng khoét đúng phần tử | Có đúng **1** vùng sáng, nằm trên khối mà bước đó nói tới |
| 3 | Thẻ chú thích **không tràn** mép ở 1280×720 | `getBoundingClientRect()` của thẻ nằm trọn trong khung nhìn |
| 4 | Thẻ chú thích **không tràn** mép ở 390×844 | ⇡ |
| 5 | Đi hết mọi bước không lỗi | Không exception trong console |
| 6 | Cờ Tỷ Phú: mở hộp `?` thấy đủ **14** mục | `document.querySelectorAll('#help-modal-title ~ div section').length` → 14 |
| 7 | Cờ Tỷ Phú: không còn chữ "đấu giá"/"Giao dịch" | Đọc `innerText` của modal |

**Đo mục 3 và 4 bằng code, không bằng mắt:**

Thẻ chú thích **không có** thuộc tính `data-*` riêng. Đã đọc `TourOverlay.tsx`: lớp bọc ngoài
mang `role="dialog"` và phủ kín màn (`fixed inset-0`), còn **thẻ chú thích là `div` con mang
class `absolute bg-slate-900 border border-cyan-500/40`**. Dùng đúng selector này:

```js
const SELECTOR_THE = '[role="dialog"][aria-label="Hướng dẫn chơi"] > div.absolute.bg-slate-900';

const tran = await page.evaluate((sel) => {
  const the = document.querySelector(sel);
  if (!the) return { loi: 'khong tim thay the chu thich' };
  const r = the.getBoundingClientRect();
  return {
    traiTran: Math.round(0 - r.left),
    phaiTran: Math.round(r.right - window.innerWidth),
    trenTran: Math.round(0 - r.top),
    duoiTran: Math.round(r.bottom - window.innerHeight),
  };
}, SELECTOR_THE);
// Cả bốn số phải <= 0. Số dương nghĩa là tràn ra ngoài đúng bấy nhiêu pixel.
```

> **Không được** thêm thuộc tính `data-*` mới vào `TourOverlay.tsx` cho dễ chọn — file đó nằm
> trong danh sách cấm. Nếu selector trên không khớp thì đọc lại file và sửa selector, đừng sửa
> component.

### 7d. Cập nhật `docs/PROGRESS.md`

Thêm mục mới ở **cuối file**:

```markdown
## ĐÃ XONG THÊM (2026-08-10, hướng dẫn đầy đủ cho 6 game)

Spec: `docs/superpowers/specs/2026-08-10-huong-dan-day-du-design.md`
Plan: `docs/superpowers/plans/2026-08-10-huong-dan-day-du.md`

- **5 game mini**: mỗi tour thêm một bước "Thành phần" ở vị trí thứ 2 — nói rõ bộ bài/quân gồm
  gì VÀ vì sao con số đó đổi cách chơi (Pháo Hoa chỉ một lá 5 mỗi màu; Không Cảm Ơn bỏ 9 lá nên
  lá liền kề có thể không tồn tại; Đảo Chính mỗi vai ba bản nên hai người cùng nhận một vai vẫn
  có thể đều thật; Cờ Gánh ăn một quân là chênh hai).
- **🐛 Cờ Tỷ Phú: hộp trợ giúp đang DẠY SAI LUẬT** — chữ tĩnh viết trước đợt "Đổi luật"
  2026-06-23 và chưa ai cập nhật. Bốn chỗ sai: đấu giá (đã gỡ bỏ hoàn toàn), nút Giao dịch
  (không tồn tại), "trọn nhóm màu mới được xây" và "phải xây đều" (cả hai đều không còn là luật).
  Thiếu hẳn: thắng nhanh, xếp thứ tự lượt, ô Sân Bay, đồng hồ 30 giây. Đã viết lại toàn bộ.
- ⚠️ **Đính chính PROGRESS.md**: dòng "GO về chuẩn $200" trong mục "Quyết định đã chốt" là SAI.
  Engine thật là `GO_SALARY = 300` (`board.ts:15`) và $600 khi đáp đúng (`movement.ts:27`).
  Hộp trợ giúp vốn đã ghi đúng — suýt bị sửa hỏng theo tài liệu.
  > Bài học: khi tài liệu và mã nguồn lệch nhau, **mã nguồn đúng**. Đợt này phát sinh vì đã có
  > người tin điều ngược lại.
- Frontend `tsc -b` sạch, **97 test xanh**, `vite build` exit 0. Backend không đụng, **879 test xanh**.
```

Và **đính chính** dòng sai trong mục "Quyết định đã chốt" (khoảng dòng 24). Tìm:

```
- GO về chuẩn $200 (Double GO là toggle). Khởi điểm $1500.
```

đổi thành:

```
- GO: đi qua nhận **$300**, đáp đúng ô GO nhận **$600** (`GO_SALARY = 300` ở `board.ts:15`).
  Double GO là toggle. Khởi điểm $1500.
```

Commit: `docs(progress): ghi lại đợt hướng dẫn đầy đủ + đính chính số tiền GO`

---

## Bảng tổng kết — dùng để tự chấm trước khi báo xong

| Hạng mục | Kỳ vọng |
|---|---|
| `cd frontend; npx tsc -b` | không output |
| `cd frontend; npx vitest run` | 97 passed |
| `cd backend; npm test` | 879 passed (không đụng) |
| `cd frontend; npx vite build` | exit 0 |
| `git diff --stat backend/` | **rỗng** |
| `git diff --name-only` | đúng 7 file trong bảng "được phép sửa" |
| Số bước tour (`grep -c "title:"`) | hanabi **8** · nothanks **7** · skull **8** · coup **11** · coganh **8** |
| Số mục hộp trợ giúp Cờ Tỷ Phú | **14** thẻ `<section>` |
| `grep -c "đem ra đấu giá" HelpButton.tsx` | 0 |
| `grep -c "Giao dịch" HelpButton.tsx` | 0 |
| `grep -c '\$300' HelpButton.tsx` | **1** — không được thành $200 |
| Ảnh chụp Playwright | đủ 5 game × 2 cỡ màn |
