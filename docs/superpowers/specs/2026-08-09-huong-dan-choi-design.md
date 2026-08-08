# SPEC — Hướng dẫn chơi tương tác (tour có spotlight)

> Ngày: 2026-08-09
> Trạng thái: đã duyệt thiết kế, chờ triển khai.
> Đọc kèm: `docs/PROGRESS.md`, `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md`.

## 1. Mục tiêu

Thêm **hướng dẫn chơi tương tác**: người chơi bấm một nút ở sảnh, màn hình game hiện lên với
từng phần **sáng lên lần lượt**, có **đường chỉ** tới phần đó, kèm **chú thích giải thích**,
đi theo **các bước**, và có nút **Bỏ qua**.

Phạm vi đợt này: **3 game mini** — Đảo Chính, Sọ & Hoa Hồng, Không Cảm Ơn!.

## 2. Vì sao cần

Ba game mini hiện **không có hướng dẫn nào cả**. `HelpButton` (modal chữ tĩnh, nội dung Cờ Tỷ
Phú) chỉ được gắn ở `App.tsx:184` — tức nhánh Cờ Tỷ Phú. `MiniGameScreen` không dùng nó. Người
mới vào Đảo Chính là chơi chay giữa một game có 7 pha và cơ chế bịa/thách.

## 3. Ba ràng buộc quyết định toàn bộ thiết kế

Đây là lý do tour **không chạy trên ván thật**. Ghi rõ để không ai "sửa lại cho tiện".

1. **Ván thật có đồng hồ và có người khác đang chờ.** Đảo Chính có đồng hồ **20 giây mỗi pha**
   (`coupModule.timerSeconds`). Đọc tới bước 3/9 là hết giờ, server tự đánh Thu nhập thay bạn.
   Và những người còn lại ngồi nhìn màn hình đứng im.
2. **Giao diện phụ thuộc pha.** Nút "Thách!" chỉ tồn tại khi đang có cửa sổ thách; nút "Chặn
   bằng Nữ Bá Tước" chỉ hiện khi bạn là mục tiêu của Ám sát. Một tour tuyến tính chạy trên ván
   thật sẽ trỏ vào chỗ trống ở phần lớn các bước.
3. **Bàn Cờ Tỷ Phú là WebGL.** `GameBoard3D` render trong `<Canvas>` của react-three-fiber —
   từng ô **không phải phần tử DOM**, không thể khoét lỗ sáng bằng CSS. Đây là lý do Cờ Tỷ Phú
   nằm ngoài phạm vi đợt này.

**Giải pháp:** tour chạy trên **ván giả**. Dùng đúng component thật của game
(`CoupView`, `SkullView`, `NoThanksView`) nhưng nhồi vào một state tự chế. Mỗi bước mang theo
ván giả riêng, nên bước nào cũng có thứ thật để trỏ vào — kể cả pha hiếm gặp.

## 4. Kiến trúc

Ba phần tách bạch. Phần nào cũng hiểu được mà không cần đọc phần kia.

| Phần | Chỗ | Trách nhiệm | Biết gì về game? |
|---|---|---|---|
| Khung tour | `components/tour/` | Đo vị trí, khoét lỗ sáng, vẽ đường chỉ, điều hướng bước | **Không** |
| Kịch bản | `games/<game>/tour.ts` | Ván giả + danh sách bước + tên điểm neo | Có |
| Điểm neo | các `*View.tsx` sẵn có | **Chỉ thêm thuộc tính** `data-tour`, không đổi logic | — |

```
frontend/src/components/tour/
  types.ts            TourStep, TourScript, HinhChuNhat
  viTri.ts            hàm THUẦN: chọn phía đặt thẻ, kẹp trong màn hình, toạ độ đường chỉ
  viTri.test.ts       test hàm thuần
  TourOverlay.tsx     lớp phủ + lỗ sáng + đường chỉ + thẻ chú thích + nút điều hướng
  TourModal.tsx       modal: render view game với ván giả rồi gắn overlay lên trên
frontend/src/games/tourRegistry.ts     gameId → TourScript (thêm game = thêm 1 dòng)
frontend/src/games/coup/tour.ts
frontend/src/games/skull/tour.ts
frontend/src/games/nothanks/tour.ts
```

## 5. Cơ chế spotlight

Mỗi bước khai báo `anchor` (một chuỗi). Overlay chạy
`document.querySelector('[data-tour="<anchor>"]')` → `getBoundingClientRect()` → vẽ:

- **Lỗ sáng:** một `<svg>` phủ toàn màn dùng `<mask>` khoét đúng hình chữ nhật bo góc của phần
  tử (padding 6px). Dùng mask thay vì ghép 4 hình chữ nhật tối — sạch hơn và bo góc được.
- **Đường chỉ:** một `<line>` từ mép thẻ chú thích tới mép gần nhất của vùng sáng, kèm chấm
  tròn ở đầu mút.
- **Thẻ chú thích:** rộng cố định 320px, đặt ở phía còn nhiều chỗ nhất, tự kẹp lại khi sát mép.

**Đo lại khi nào:** khi đổi bước, và khi `resize`. Việc đo phải nằm trong `requestAnimationFrame`
sau khi ván giả của bước mới đã render xong — nếu đo ngay thì bắt được vị trí của bước cũ.

**Không tìm thấy anchor:** bỏ qua phần lỗ sáng và đường chỉ, hiện thẻ chú thích ở giữa màn, và
`console.warn`. Tuyệt đối không để overlay vỡ hình.

## 6. Chống gõ sai điểm neo — chặn ở tầng biên dịch, không phải bằng test

Mỗi game khai báo một bảng hằng:

```ts
export const NEO = {
  luoiHanhDong: 'coup-luoi-hanh-dong',
  nutThue: 'coup-nut-thue',
  // …
} as const;
```

`CoupView.tsx` viết `data-tour={NEO.nutThue}`; `tour.ts` viết `anchor: NEO.nutThue`.
Gõ sai tên là **`tsc` đỏ ngay**. Mạnh hơn một test runtime và không tốn thư viện nào.

## 7. Chỗ đặt trong sản phẩm

**Sảnh** — nút `📖 Xem hướng dẫn chơi` đặt ngay dưới `GamePicker` trong `GameLobby.tsx`. Nhãn
đổi theo game đang chọn. Chỉ hiện khi game đó **có** kịch bản (Cờ Tỷ Phú chưa có → không hiện).
Có chấm báo nhỏ nếu người này chưa từng xem tour của game đó (`localStorage`).

**Trong game** — thêm nút `?` vào header `MiniGameScreen`, mở lại đúng tour đó. Việc này đồng
thời vá lỗ hổng "3 game mini không có nút trợ giúp nào".

Khi mở giữa ván, header tour hiện thêm một dòng cảnh báo:
**"Ván vẫn đang chạy — đồng hồ không dừng."** Vì đây là modal đè lên ván thật, đồng hồ 20 giây
của Đảo Chính vẫn đếm. Nói thẳng còn hơn để người chơi mất lượt mà không hiểu vì sao.

**Ghi nhớ:** `localStorage` khoá `huongdan-daxem-<gameId>` = `'1'` sau khi xem hết hoặc bỏ qua.
Chỉ dùng để ẩn chấm báo. **Không tự mở tour.**

## 8. Nội dung tour

Mỗi bước vừa trỏ vào một phần giao diện, vừa giải thích **luật đằng sau nó** — không tách làm
hai thứ.

| Game | Bước | Trọng tâm |
|---|---|---|
| **Đảo Chính** | 9 | mục tiêu → 2 lá = 2 mạng → xu → 7 hành động → **bạn được bịa** → người khác được thách → thách sai thì chính bạn mất lá → chặn → đồng hồ 20s |
| **Sọ & Hoa Hồng** | 6 | thắng 2 lần thầu → 3 Hoa 1 Sọ đặt úp → chồng thẻ cả bàn → khai lật N thẻ → đấu giá → trúng Sọ mất thẻ |
| **Không, Cảm Ơn!** | 5 | lá giữa bàn là điểm TRỪ → Lấy (được cả chip, giữ lượt) → Không cảm ơn (mất 1 chip) → hết chip là bắt buộc lấy → dãy liên tiếp chỉ tính lá nhỏ nhất |

## 9. Kiểm thử — và giới hạn phải nói thẳng

Frontend chạy `environment: 'node'`, `include: ['src/**/*.test.ts']`, **không có
testing-library**. Không render test được, và spec này **không thêm thư viện** để đổi điều đó.

**Test tự động** chỉ phủ `viTri.ts` (hàm thuần):
- chọn phía `duoi` khi dưới còn chỗ; `tren` khi dưới hết chỗ; `phai`/`trai` khi cả trên lẫn dưới
  đều hết chỗ;
- thẻ chú thích **không bao giờ tràn ra ngoài màn hình** ở mọi vị trí mục tiêu;
- toạ độ đường chỉ khớp với phía đã chọn;
- mục tiêu to hơn cả màn hình thì không sinh giá trị `NaN` hay âm.

**Không kiểm được tự động** (bắt buộc mở trình duyệt xem):
lỗ sáng có khoét đúng phần tử không, đường chỉ có trỏ đúng không, ván giả có render ra đúng
phần tử cần trỏ không, tour có chạy được trên màn hình hẹp không.

## 10. Không làm (YAGNI)

- **Không** đụng backend. Đây hoàn toàn là việc của frontend.
- **Không** làm tour cho Cờ Tỷ Phú (bàn WebGL — xem §3.3). Giữ nguyên `HelpButton` sẵn có.
- **Không** làm tour chạy trên ván thật.
- **Không** thêm thư viện npm (không dùng intro.js, shepherd, driver.js, testing-library).
- **Không** tự động mở tour khi vào phòng.
- **Không** đa ngôn ngữ, không hoạt ảnh chuyển bước phức tạp (chỉ mờ/hiện).
- **Không** đổi một dòng logic nào trong 3 file `*View.tsx` — chỉ được thêm thuộc tính `data-tour`.

## 11. Lộ trình 4 phiên

| # | Nội dung | Rủi ro | Xem được? |
|---|---|---|---|
| 1 | Khung tour: `types.ts`, `viTri.ts` + test, `TourOverlay`, `TourModal` | Trung bình | chưa |
| 2 | Kịch bản Đảo Chính + điểm neo + nút ở sảnh + nút `?` trong game | Trung bình | ✅ |
| 3 | Kịch bản Sọ & Hoa Hồng + điểm neo | Thấp | ✅ |
| 4 | Kịch bản Không Cảm Ơn! + điểm neo + chốt sổ | Thấp | ✅ |

Phiên 2 là phiên đầu tiên nhìn thấy kết quả — cũng là phiên phát hiện khung tour ở phiên 1 có
sai gì không.

## 12. Cổng chất lượng

```bash
cd frontend && npx tsc -b && npm run build && npx vitest run
cd backend  && npm test
```

Đạt = `tsc` sạch, `vite build` exit 0, frontend **≥ 56 test xanh**, backend **≥ 705 test xanh**
(không đụng backend nên con số phải y nguyên).
