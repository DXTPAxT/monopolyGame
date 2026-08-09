# Hướng dẫn chơi đầy đủ cho cả 6 game — Thiết kế

> Ngày: 2026-08-10
> Trạng thái: chờ duyệt
> Phạm vi: chỉ nội dung hướng dẫn. **Không đụng một dòng luật nào.**

## 1. Vì sao phải làm

Hai vấn đề khác hẳn nhau, gộp vào một đợt vì cùng chạm đúng một tầng (nội dung hướng dẫn).

### 1.1 Năm game mini: hướng dẫn ĐÚNG nhưng THIẾU

Không có bước nào nói **bộ bài/quân gồm những gì**. Người chơi biết luật đi nhưng không biết
mình đang chơi với bao nhiêu quân bài, phân bố ra sao — mà ở nhiều game đó chính là thông tin
quyết định nước đi.

Ví dụ rõ nhất là Pháo Hoa: mỗi màu chỉ có **đúng một lá số 5**. Bỏ nhầm lá đó là dây màu ấy
vĩnh viễn không thể quá 4 điểm. Người chơi không được cho biết điều này ở bất kỳ đâu.

### 1.2 Cờ Tỷ Phú: hướng dẫn SAI luật

`frontend/src/components/HelpButton.tsx` là chữ tĩnh viết trước đợt "Đổi luật" (2026-06-23) và
chưa từng được cập nhật. Bốn chỗ sai đã đối chiếu trực tiếp với engine:

| HelpButton nói | Engine thật | Bằng chứng |
|---|---|---|
| "Từ chối mua → đấu giá với tất cả người chơi" | Đấu giá **đã bị gỡ bỏ hoàn toàn**; ô giữ ngân hàng | `passBuy()` tại `gameEngine.ts:440` chỉ ghi log rồi thôi; `grep -rn "auction" backend/src` ra **rỗng** |
| "Bấm Giao dịch để trao đổi đất/tiền/thẻ" | Không có nút đó | `grep -rn "trade" backend/src frontend/src/hooks/useSocket.ts` ra **rỗng** |
| "Sở hữu trọn nhóm màu → xây 1→4 nhà rồi lên Khách Sạn" | Xây **chỉ cần đứng trên ô của mình**, không cần trọn nhóm | `build.ts:55` — `if (player.position !== tileId) return {ok:false}`; không có phép kiểm nhóm màu nào |
| "Phải xây đều giữa các ô trong cùng nhóm màu" | **Không có luật xây đều** | Không tồn tại phép kiểm nào trong `build.ts` |

Còn thiếu hẳn 4 luật đang chạy thật: **thắng nhanh**, **xếp thứ tự lượt đầu ván**, **ô Sân Bay**,
**đồng hồ 30 giây**.

> ⚠️ **Một điểm phải nói rõ để không sửa nhầm:** HelpButton ghi GO "$300 / đáp đúng $600" là
> **ĐÚNG** (`board.ts:15` — `GO_SALARY = 300`; `movement.ts:27` — `+= 600`). Chính
> `docs/PROGRESS.md` mới là chỗ lỗi thời khi ghi "GO về chuẩn $200". **Không được sửa con số
> này theo PROGRESS.md.** Đợt này sẽ đính chính PROGRESS.md thay vì đính chính HelpButton.

## 2. Nguyên tắc bao trùm

**Mọi con số trong tài liệu này đã được đọc trực tiếp từ mã nguồn, không lấy từ
`docs/PROGRESS.md` hay `docs/RULES.md`.** Đây không phải câu khẩu hiệu: chính lỗi ở §1.2 sinh ra
vì tài liệu và mã nguồn trôi khỏi nhau, và bảng ở §1.2 cho thấy PROGRESS.md hiện cũng đã sai ít
nhất một chỗ. Người thực thi **phải tự kiểm lại từng con số** bằng lệnh grep ghi trong plan
trước khi viết nó vào giao diện.

**Không đổi luật, không đổi engine, không đổi bố cục.** Đợt này chỉ thêm/sửa chuỗi văn bản và
thêm bước vào mảng `steps`.

## 3. Bảng dữ kiện đã xác minh

Đây là nguồn chân lý cho toàn bộ nội dung sẽ viết. Cột "Bằng chứng" là lệnh để kiểm lại.

### 3.1 Pháo Hoa

| Dữ kiện | Giá trị | Bằng chứng |
|---|---|---|
| Tổng số lá | 50 | `SO_LA_TRONG_BO = 50` — `hanabi/types.ts:26` |
| Số màu | 5 (Đỏ, Vàng, Xanh lá, Xanh dương, Trắng) | `MOI_MAU` — `hanabi/types.ts:10` |
| Phân bố mỗi màu | `[1,1,1,2,2,3,3,4,4,5]` → ba lá 1; hai lá 2/3/4; **một lá 5** | `PHAN_BO_SO` — `hanabi/types.ts:13` |
| Lá trên tay | 5 lá khi 2–3 người; 4 lá khi 4–5 người | `soLaTrenTay()` — `hanabi/rules.ts:32` |
| Xu manh mối tối đa | 8 | `XU_TOI_DA = 8` — `hanabi/types.ts:24` |
| Cầu chì | 3 | `CAU_CHI_TOI_DA = 3` — `hanabi/types.ts:25` |
| Điểm tối đa | 25 | `DIEM_TOI_DA = 25` — `hanabi/types.ts:27` |

### 3.2 Không, Cảm Ơn!

| Dữ kiện | Giá trị | Bằng chứng |
|---|---|---|
| Dải số | 3 → 35 (33 lá) | `nothanks/rules.ts:9` |
| **Bỏ ra không ai xem** | **9 lá → chỉ chơi 24 lá** | `deck.slice(0, 24)` — `nothanks/rules.ts:23` |
| Chip đầu ván | 11 chip; **9 chip khi đủ 6 người** | `playerCount >= 6 ? 9 : 11` — `nothanks/rules.ts:28` |

### 3.3 Sọ & Hoa Hồng

| Dữ kiện | Giá trị | Bằng chứng |
|---|---|---|
| Thẻ mỗi người | 4 — ba Hoa Hồng, một Sọ | `hand: ['rose','rose','rose','skull']` — `skull/module.ts:23` |
| Thắng ván | thắng **2** lần khai thầu | `p.wins >= 2` — `skull/rules.ts:67` |
| Lật trúng Sọ | mất **1 thẻ ngẫu nhiên** (có thể mất chính lá Sọ) | `loseRandomCard(winner, Math.random)` — `skull/engine.ts:220` |

### 3.4 Đảo Chính

| Dữ kiện | Giá trị | Bằng chứng |
|---|---|---|
| Bộ bài | 15 lá = 5 vai × **3 lá mỗi vai** | `for (const vai of CAC_VAI) deck.push(vai, vai, vai)` — `coup/rules.ts:41` |
| Đầu ván mỗi người | 2 lá úp + **2 xu** | `coins: 2` — `coup/module.ts:41` |
| Thu nhập | +1 xu | `coup/engine.ts:152` |
| Viện trợ | +2 xu | `coup/engine.ts:157` |
| Thuế (Công Tước) | +3 xu | `coup/engine.ts:162` |
| Cướp (Thuyền Trưởng) | lấy `min(2, xu đối thủ)` | `coup/engine.ts:178` |
| Ám sát | 3 xu | `giaHanhDong` — `coup/rules.ts:113` |
| Đảo chính | 7 xu | `coup/rules.ts:112` |
| Bắt buộc Đảo chính | từ **10 xu** trở lên | `coup/engine.ts:291` |
| Đồng hồ | 20 giây | `GIAY_CHO = 20` — `coup/module.ts:20` |

### 3.5 Cờ Gánh

| Dữ kiện | Giá trị | Bằng chứng |
|---|---|---|
| Bàn | 5×5 = 25 điểm | `CANH = 5`, `SO_DIEM = CANH*CANH` — `coganh/rules.ts:8-9` |
| Quân mỗi bên | **8** (trọn một hàng 5 quân + 3 điểm cột bên) | `banKhoiDau()` — `coganh/rules.ts:47-58` |
| Tổng trên bàn | luôn 16 (quân bị ăn đổi màu, không rời bàn) | ⇡ + bất biến trong `coganh.batBien.test.ts` |
| Chỗ trống đầu ván | vùng giữa 3×3 = 9 điểm | ⇡ |
| Đồng hồ | 60 giây mỗi nước | `GIAY_MOI_NUOC = 60` — `coganh/types.ts:61` |
| Hoà | thế cờ lặp lần 3, hoặc chạm 200 nước | `lichSuThe[khoa] >= 3` — `coganh/engine.ts:97`; `TRAN_SO_NUOC = 200` — `coganh/types.ts:58` |

### 3.6 Cờ Tỷ Phú

| Dữ kiện | Giá trị | Bằng chứng |
|---|---|---|
| Bàn | 40 ô: 22 đất, 4 nhà ga, 2 tiện ích, 3 Cơ Hội, 3 Quỹ Cộng Đồng, 2 thuế, GO, Nhà Tù, ô 20, Vào Tù | `board.json`, đếm bằng lệnh ở plan |
| Tiền khởi điểm | $1500 | `gameManager.ts:10` |
| Đi qua GO | $300 | `GO_SALARY = 300` — `board.ts:15` |
| Đáp **đúng** ô GO | $600 | `movement.ts:27` |
| Kho công trình | **64 nhà / 24 khách sạn** | `HOUSE_TOTAL`, `HOTEL_TOTAL` — `board.ts:18-19` |
| Bộ thẻ | 16 Cơ Hội + 16 Quỹ Cộng Đồng | `grep -c "id:" game/cards/chance.ts` → 16; tương tự `community.ts` |
| **Điều kiện xây** | **chỉ khi đang đứng trên ô của mình** | `build.ts:55` |
| Lên khách sạn | phải đáp xuống ô **lần thứ 2 trở đi** | `tileState.ownerVisits < 2` — `build.ts:69` |
| Trọn nhóm màu | thuê **×2**, và **chỉ khi ô chưa có nhà** | `rent.ts:60` |
| Từ chối mua | ô **giữ nguyên của ngân hàng**, không đấu giá | `passBuy()` — `gameEngine.ts:440` |
| Cầm cố | nhận 50% giá mua | `Math.floor(price/2)` — `mortgage.ts:48` |
| Chuộc | `ceil(price/2 × 1.1)` | `mortgage.ts:72` |
| Ra tù | trả $50 · thẻ Ra Tù · đổ đôi | `jail.ts:31-37` |
| **Thắng nhanh** | trọn **3 nhóm màu** · trọn **1 cạnh bàn** · **cả 4 nhà ga** | `GROUPS_TO_WIN = 3`, `ownsFullSide`, `ownsAllRailroads` — `winConditions.ts` |
| **Ô Sân Bay (ô 20)** | mặc định **BẬT**; vé **$100**; bay tới đất trống hoặc đất của mình; **không** thưởng GO | `airportMode: true` — `game/types.ts:138`; `AIRPORT_FEE = 100` — `airport.ts:10`; `airportTargets` — `airport.ts:15` |
| Bán đứt sổ đỏ | house rule, **mặc định TẮT**, hoàn 80% | `mortgage.ts:110` |
| Đồng hồ | 30 giây **không hoạt động** (không phải 30s từ đầu lượt) | `armTurnTimer` / `broadcastState` — `index.ts` |

## 4. Thiết kế

### 4.1 Năm game mini — thêm đúng MỘT bước "Thành phần"

Chèn vào vị trí **thứ hai** trong mảng `steps` (ngay sau bước giới thiệu không neo).

Lý do chọn "thêm bước riêng" thay vì nhồi vào bước 1: bước giới thiệu đang làm đúng việc của nó
— trả lời *mấy người / bao lâu / đặc sắc ở đâu / thắng thế nào*. Nhồi thêm bảng phân bố số lá
vào đó biến câu mở đầu thành đoạn văn dày chữ, và thông tin đếm được thì lại không có chỗ cố
định để tra lại.

Mỗi bước mới phải có đủ **hai phần**:

1. **Thành phần** — con số trần trụi (bao nhiêu lá, phân bố ra sao, mỗi người cầm mấy).
2. **Vì sao con số đó quan trọng** — hệ quả chiến thuật. Đây là phần khiến bước này đáng tồn
   tại; một bảng số không có diễn giải thì người chơi đọc xong vẫn không dùng được.

| Game | Neo (`anchor`) | Thành phần | Hệ quả chiến thuật phải nói |
|---|---|---|---|
| Pháo Hoa | `NEO.bangDieuKhien` | 50 lá; 5 màu × 10; mỗi màu ba [1], hai [2][3][4], **một [5]**; tay 5 lá (2–3 người) / 4 lá (4–5 người) | Mỗi màu chỉ **một lá 5** — bỏ nhầm là dây đó chết ở 4 điểm vĩnh viễn. Ngược lại lá 1 có tận ba bản nên đầu ván bỏ 1 là an toàn nhất. |
| Không, Cảm Ơn! | `NEO.laBai` | 3→35 (33 lá) nhưng **bỏ 9 lá không ai được xem, chỉ chơi 24**; 11 chip (9 khi 6 người) | Lá liền kề bạn đang chờ **có thể đã bị loại khỏi ván**. Ôm 20 để chờ 21 là canh bạc chứ không phải nước chắc. |
| Sọ & Hoa Hồng | `NEO.thamCuaToi` | 4 thẻ: ba Hoa, một Sọ; mặt sau giống hệt nhau | Lật trúng Sọ mất **1 thẻ ngẫu nhiên** — có thể mất chính lá Sọ, tức mất luôn vũ khí gài bẫy. |
| Đảo Chính | `NEO.luoiNguoiChoi` | 15 lá = 5 vai × **3 lá**; mỗi người 2 lá + 2 xu; phần còn lại úp giữa bàn | Mỗi vai có **ba** bản. Hai người cùng nhận là Công Tước thì **cả hai đều có thể đang nói thật** — đó là lý do thách bừa rất đắt. |
| Cờ Gánh | `NEO.banCo` | Bàn 5×5 = 25 điểm; mỗi bên **8 quân**; giữa trống 3×3 | Quân ăn được **đổi màu** nên tổng luôn 16: mỗi quân bạn ăn là **chênh lệch 2**. Đó là lý do một nước gánh đôi lật được cả ván. |

### 4.2 Cờ Tỷ Phú — viết lại nội dung `HelpButton`

Giữ nguyên toàn bộ khung: component, modal, phím Escape, `role="dialog"`, các lớp Tailwind.
**Chỉ thay phần nội dung bên trong `<div className="space-y-4 ...">`.**

Cờ Tỷ Phú **vẫn nằm ngoài** hệ thống tour tương tác — quyết định cũ từ đợt 2026-08-09 (bàn là
WebGL, từng ô không phải phần tử DOM nên không khoét lỗ sáng được). Quyết định đó không đổi.

Cấu trúc mục mới (thứ tự đọc từ trên xuống):

| # | Mục | Ghi chú |
|---|---|---|
| 1 | Mục tiêu | Thêm **thắng nhanh** — hiện đang thiếu hoàn toàn, mà đây là cách thắng hay gặp nhất |
| 2 | **Thành phần** (mới) | 40 ô, $1500, kho 64 nhà/24 KS, 32 thẻ |
| 3 | **Xếp thứ tự lượt** (mới) | Đổ xúc xắc đầu ván |
| 4 | Lượt chơi | Giữ; ghi rõ đồng hồ 30 giây **không hoạt động** |
| 5 | Mua đất | **Sửa**: từ chối → ô giữ ngân hàng (bỏ hẳn câu đấu giá) |
| 6 | Tiền thuê | **Sửa**: trọn nhóm ×2 **chỉ khi chưa xây nhà**; bỏ vế "và được xây nhà" |
| 7 | Xây dựng | **Viết lại hoàn toàn**: chỉ khi đứng trên ô của mình; lần đáp 1 → tối đa 4 nhà; lần đáp 2+ → khách sạn; **không cần trọn nhóm**; **không xây đều** |
| 8 | Cầm cố | Giữ; ghi rõ công thức chuộc |
| 9 | ~~Đấu giá & Giao dịch~~ | **XOÁ CẢ MỤC** |
| 10 | Nhà tù | Giữ nguyên |
| 11 | **Ô Sân Bay** (mới) | Ô 20, mặc định bật, vé $100, không thưởng GO |
| 12 | Cơ Hội & Quỹ Cộng Đồng | Giữ; thêm số lượng 16+16 |
| 13 | Ô Bắt Đầu | Giữ **nguyên** $300/$600 — xem cảnh báo §1.2 |
| 14 | Phá sản | Giữ nguyên |
| 15 | Mẹo chiến lược | **Viết lại**: mẹo cũ ("gom trọn nhóm màu để xây nhà") sai luật hiện hành |

## 5. Kiến trúc và ranh giới

Không có thành phần mới, không có kiểu dữ liệu mới, không có phụ thuộc mới.

| Tầng | Đụng gì | Không đụng gì |
|---|---|---|
| Backend | **không gì cả** | toàn bộ `backend/` |
| Kịch bản tour | thêm 1 phần tử vào mảng `steps` của 5 file `games/*/tour.ts` | `components/tour/` (khung tour), mọi `*View.tsx` |
| Cờ Tỷ Phú | nội dung bên trong `HelpButton.tsx` | khung modal, `App.tsx`, `Board.tsx` |

**Vì sao không đụng `*View.tsx`:** các bước mới đều dùng lại điểm neo **đã tồn tại** trong bảng
`NEO`. Nếu người thực thi thấy mình cần thêm `data-tour` mới thì nghĩa là đã chọn sai điểm neo —
phải dừng và hỏi, không được tự sửa view.

**Dùng lại điểm neo là hợp lệ và đã có tiền lệ:** `coganh/tour.ts` dùng `NEO.oVuaDi` ở ba bước
khác nhau, `coup/tour.ts` dùng `NEO.nutPhanUng` ở hai bước.

## 6. Rủi ro

| Rủi ro | Mức | Cách chặn |
|---|---|---|
| **Viết sai con số** — lặp lại đúng lỗi đang đi sửa | **Cao** | Bảng §3 kèm bằng chứng; plan bắt chạy lệnh grep xác minh **trước** khi viết |
| Sửa GO thành $200 theo PROGRESS.md | **Cao** | Cảnh báo in đậm ở §1.2, §3.6 và trong plan lẫn prompt |
| Thẻ tour tràn mép trên màn hẹp vì nội dung dài hơn | Trung bình | Giới hạn độ dài `body`; đo bằng Playwright ở 390×844 |
| Người thực thi "tiện tay" sửa luật cho khớp hướng dẫn cũ | **Cao** | Danh sách file cấm; backend cấm tuyệt đối; kiểm bằng `git diff --stat` |
| Sai `gameId` hoặc gõ chuỗi neo trần | Thấp | `tsc` bắt được — mọi `anchor` phải lấy từ hằng `NEO` |

## 7. Kiểm thử

Frontend chạy `environment: 'node'` và không có testing-library, nên **không render test được**.
Cổng chất lượng vì vậy gồm ba tầng:

1. **Tầng biên dịch** — `npx tsc -b` sạch. Bắt được: sai `gameId`, gõ sai điểm neo, thiếu trường
   trong ván giả.
2. **Tầng test sẵn có** — `npx vitest run` phải giữ **97 test xanh**, không giảm. Backend
   **879 test xanh**, không giảm (đợt này không đụng backend nên con số phải y nguyên).
3. **Tầng mắt người, đo bằng Playwright** — mở từng tour, đi hết mọi bước, chụp ảnh. Kiểm:
   - thẻ chú thích **không tràn** khỏi mép màn ở 390×844 và 1280×720;
   - lỗ sáng khoét **đúng** phần tử của bước mới;
   - không bước nào trỏ vào vùng trống.

> Bài học 2026-08-09 (mục ⚠️ cuối phần Pháo Hoa trong `PROGRESS.md`): báo cáo tự động của agent
> về phần **hình ảnh** đã từng sai. Mục "màn 720px không cuộn" được báo ĐẠT trong khi đo lại thì
> hỏng từ 3 người. Vì vậy tầng 3 phải có **ảnh chụp làm bằng chứng**, không nhận lời tường thuật.

## 8. Ước lượng

| Phần | Dòng |
|---|---|
| 5 bước "Thành phần" (5 file tour) | ~90 |
| `HelpButton.tsx` viết lại nội dung | ~130 (thay ~90 dòng cũ) |
| Cập nhật `PROGRESS.md` (gồm đính chính GO) | ~30 |
| **Tổng** | **~250** |

Không có file mới. Không có test mới (không có tầng nào test được nội dung chữ).

## 9. Ngoài phạm vi

- Làm tour tương tác cho Cờ Tỷ Phú — bàn WebGL, quyết định loại trừ từ 2026-08-09 vẫn giữ.
- Dựng cơ chế đồng bộ hằng số backend ↔ frontend. Hai package tách rời, không có `shared/`;
  dựng nó là một đợt riêng đáng giá nhưng không thuộc đợt này.
- Dịch hướng dẫn sang ngôn ngữ khác.
- Sửa `docs/RULES.md` — cần rà riêng, không gộp vào đây.
