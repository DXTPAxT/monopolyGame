# Prompt mở session mới — copy nguyên khối dưới đây

```
Tôi đang phát triển một nền tảng game bàn cờ online tại thư mục này (Windows). Đọc `docs/PROGRESS.md` trước để nắm trạng thái, rồi đọc `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (kiến trúc nền tảng đa game).

TÓM TẮT TRẠNG THÁI (2026-08-09, nhánh `feat/multi-game-platform`):

Nền tảng đa game dùng chung sảnh, mã phòng, chat, reconnect và hướng dẫn chơi. Hiện có 6 game chơi được:
- Cờ Tỷ Phú (Monopoly) — bàn 2.5D, xúc xắc 3D react-three-fiber
- Không, Cảm Ơn! (No Thanks!) — bài 3..35, chip
- Sọ & Hoa Hồng (Skull) — bluff, có thông tin bí mật
- Đảo Chính (Coup) — 5 vai, bịa/thách/chặn, 7 pha, đồng hồ 20 giây
- Cờ Gánh — cờ dân gian VN, ĐÚNG 2 người, bàn 5×5, gánh + vây
- Pháo Hoa (Hanabi) — game hợp tác, 2–5 người, giấu bài chính mình, mách màu/số

Backend 879 test xanh (53 file), frontend 97 test xanh (6 file), tsc sạch cả hai, vite build exit 0.

KIẾN TRÚC — thêm game mới rẻ vì đã có sẵn:
- `backend/src/platform/types.ts` — hợp đồng `GameModule` với 10 hook: init, handleAction, viewFor, isFinished, onPlayerLeave, shouldAbort, relinkPlayer, rejoinableName, timerSeconds, onTimeout.
- Mỗi game: `platform/games/<id>/` gồm types.ts (mô hình) → rules.ts (hàm thuần) → engine.ts (máy trạng thái) → module.ts (adapter).
- Socket: MỌI hành động đi qua 1 sự kiện chung `game_action { roomCode, action: {type, ...} }`. Server phát `game_state_update` RIÊNG từng socket qua `viewFor(state, playerId)`.
- Frontend: `hooks/useRoom.ts` (game-agnostic), `components/MiniGameScreen.tsx` (khung chung), `games/registry.tsx`, `games/tourRegistry.ts`, `components/lobby/GamePicker.tsx`.
- `components/tour/` — khung hướng dẫn tương tác chạy trên VÁN GIẢ. Mỗi game có `games/<game>/tour.ts` + vài thuộc tính `data-tour` trong view.

⚠️ THÊM GAME MỚI = SỬA 5 CHỖ ĐĂNG KÝ, KHÔNG PHẢI 4:
  1. `backend/src/platform/types.ts` — union `GameId`
  2. `backend/src/platform/registry.ts` — `GAME_MODULES`
  3. `frontend/src/types/game.ts` — union `GameId` (gương của backend)
  4. `frontend/src/games/registry.tsx` — `GAME_VIEWS`
  5. `frontend/src/games/tourRegistry.ts` — `TOUR_SCRIPTS`
Bảng game ở sảnh (`components/lobby/GamePicker.tsx`) nay là `Record<GameId, …>` nên thiếu game là `tsc` ĐỎ — không cần nhớ nữa. Nhưng phải nhớ sửa union ở mục 3.

BA THỨ CÓ SẴN, LÀM RẺ HẲN MỘT SỐ GAME:
1. `platform/games/coup/reactions.ts` — cơ chế "cửa sổ phản ứng": chờ NHIỀU người quyết định có can thiệp không, đóng theo 4 đường độc lập nên không thể treo ván. File này cố ý KHÔNG import gì của Coup, nên game nào cần bỏ phiếu / thách / phản ứng đồng thời thì nâng lên `platform/` là dùng được ngay.
2. `timerSeconds`/`onTimeout` đã chạy thật ở Coup (20 giây) và Cờ Gánh (60 giây, hết giờ xử thua). Game cần hẹn giờ phía server gần như miễn phí.
3. **Playwright đã cài sẵn và chạy được** — xem mục "Kiểm thử bằng trình duyệt" trong file này. Đây là thay đổi lớn: từ nay KHÔNG còn cái cớ "không agent nào mở được trình duyệt".

QUY TRÌNH (giữ nguyên): brainstorm → spec vào `docs/superpowers/specs/` → plan chi tiết vào `docs/superpowers/plans/` → thực thi TDD, commit sau mỗi task. Cổng chất lượng sau mỗi task:
  cd backend; npm test; npx tsc --noEmit
  cd frontend; npx tsc -b; npm run build; npx vitest run
Số test xanh KHÔNG được giảm. `docs/superpowers/PROMPTS-GEMINI.md` chứa prompt chia theo phiên để giao cho agent yếu (Gemini) — hiện đã có 31 phiên.

BÀI HỌC ĐÃ TRẢ GIÁ — đừng lặp lại:
1. Luôn chạy `tsc` kèm `npm test`, không bao giờ chỉ chạy test.
2. Mọi ngẫu nhiên qua tham số `rng: () => number`; test luồng chơi thì tự gán thẳng state.
3. Log là một phần hành vi; thứ tự dòng có ý nghĩa.
4. `viewFor` phải giấu ĐỦ mọi nguồn, không chỉ bài đối thủ. Coup có 4 nguồn; Cờ Gánh phải bỏ `lichSuThe`; Hanabi giấu bài của CHÍNH người xem và giấu bộ bài cạn.
5. Với game nhiều pha, test viết tay KHÔNG ĐỦ — bắt buộc có phép quét vét cạn kiểu `{skull,coup}.deadlockSweep.test.ts`. Game KHÔNG có pha chờ thì thay bằng test bất biến gieo hạt cố định kiểu `coganh.batBien.test.ts`, `hanabi.batBien.test.ts` (rẻ hơn nhiều, và commit được vì tất định).
6. Sau phép quét, chạy thêm một đợt FUZZ TẠM (không commit, xoá sau): vài nghìn ván ngẫu nhiên. Fuzz KHÔNG thấy được lỗi tính đồng thời và lỗi giao diện.
7. Agent yếu bám plan gần như 100% khi plan viết sẵn code. Nghĩa là lỗi còn lại thường là lỗi THIẾT KẾ trong plan — review nên soi plan của mình trước.
8. Gemini hay quên commit. Kiểm `git status` trước tiên.
9. **Cổng chất lượng KHÔNG phát hiện được "game mới có tới tay người dùng hay không".** Game thứ 5 từng thêm xong với 771 test xanh, tsc sạch, build exit 0 — mà không hiện ở sảnh nên không ai chọn được, toàn bộ 1678 dòng là code chết. Gốc lỗi: plan liệt kê 4 điểm đăng ký và thiếu điểm thứ 5. Trước khi coi là xong, PHẢI mở sảnh nhìn thấy thẻ game.
10. Danh sách gương gõ tay giữa frontend và backend sẽ trôi dạt trong im lặng. `useRoom.ts` từng thiếu `'coup'` suốt nhiều tháng mà không chỗ nào báo. Cách chữa đã dùng: `Record<GameId, …>` để trình biên dịch ép đủ khoá — cùng ý tưởng với bảng `NEO` của tour.
11. Ước lượng chi phí sai chủ yếu ở PHẦN TEST, không phải phần code. Ở Pháo Hoa (Hanabi): code ước 940 dòng (BE 440 + FE 500), thực tế 1033 dòng (BE 525 + FE 508, lệch +9.8%); TEST ước 780 dòng, thực tế 995 dòng (lệch +27.5%). Tổng ước 1870, thực tế 2140 (lệch +14.4%).

VIỆC TÔI MUỐN LÀM TIẾP: thêm game thứ 7. Hãy đọc mục "Danh sách game ứng viên" trong `docs/PROMPT-SESSION-SAU.md` (file này), trình bày lại các lựa chọn cho tôi kèm phân tích CHI PHÍ THỰC TẾ dựa trên số đo 5 game đã ghi trong đó, nói rõ game nào mở ra lãnh thổ mới và game nào trùng lặp với thứ đã có, rồi khuyến nghị một game. Sau khi tôi chọn thì làm theo đúng quy trình spec → plan → prompt Gemini ở trên.
```

---

# Số đo thật của 4 game gần nhất — dùng cái này để ước lượng, đừng đoán

Đếm ngày 2026-08-09, đơn vị là dòng code:

| Game | Backend | Test | FE (view + types) | FE tour | **Tổng** | Số pha chờ |
|---|---|---|---|---|---|---|
| Không, Cảm Ơn! | 244 | 275 | 154 | 78 | **751** | 1 |
| Sọ & Hoa Hồng | 553 | 703 | 262 | 116 | **1634** | 4 |
| Đảo Chính | 1058 | 1412 | 482 | 151 | **3103** | 7 |
| Cờ Gánh | 462 | 684 | 382 | 130 | **1658** | 0 |
| **Pháo Hoa (Hanabi)** | **525** | **995** | **508** | **112** | **2140** | **0** |

**Quy luật cũ vẫn đúng: chi phí tăng gấp đôi mỗi khi số pha chờ tăng, và phần test phình
nhanh hơn phần code.**

**Nhưng Cờ Gánh cho thấy số pha chờ KHÔNG phải yếu tố duy nhất.** Nó có 0 pha chờ mà vẫn tốn
1658 dòng — ngang Sọ & Hoa Hồng (4 pha). Lý do: phần frontend nặng (382 dòng, cao nhất trừ
Coup) vì bàn cờ tương tác và tính năng xem trước ăn quân. **Rút ra: pha chờ quyết định chi phí
BACKEND và TEST; độ phức tạp tương tác quyết định chi phí FRONTEND. Phải ước hai thứ riêng.**

**Sai số của hai lần ước lượng gần nhất:**
- Coup: đoán backend ~800, thực tế 1058 → thấp 30%.
- Cờ Gánh: đoán tổng ~1355, thực tế 1658 → thấp 22%. Nhưng chia nhỏ ra thì **code lệch ~10%
  còn TEST lệch 52%** (đoán 450, thực tế 684).

→ **Nhân 1.25 vào ước lượng tổng, và nhân 1.5 riêng cho phần test.**

**Chi phí BẮT BUỘC cho mọi game từ nay:**
- `tour.ts` (78–151 dòng) + gắn 4–8 điểm neo `data-tour` vào view.
- **Bước GIỚI THIỆU mở đầu tour** (mới có từ 2026-08-09): một bước không có `anchor`, không
  khoét lỗ sáng, thẻ canh giữa màn hình. Trả lời 4 câu: mấy người · dài bao lâu · điều gì làm
  nên game này · thắng bằng cách nào. Khung đã hỗ trợ sẵn, chỉ tốn nội dung.

---

# Nền tảng hiện đang thiếu vùng nào

Năm game hiện có phủ:

| Game | Người | Kiểu |
|---|---|---|
| Cờ Tỷ Phú | 2–6 | dài, may rủi + kinh tế |
| Không, Cảm Ơn! | 2–6 | filler ngắn, thông tin công khai |
| Sọ & Hoa Hồng | 2–6 | bluff, thông tin bí mật |
| Đảo Chính | 2–6 | bluff + loại người, tương tác dày |
| Cờ Gánh | **2** | cờ trí tuệ, không may rủi, thông tin hoàn hảo |

Vùng **bluff** vẫn nặng (2 game). Vùng **cờ trí tuệ 2 người** vừa được lấp bằng Cờ Gánh.

Ba vùng còn trống:
- **Hợp tác** (cả bàn cùng thắng hoặc cùng thua) — The Mind
- **Chơi theo đội** — Codenames *(hạ tầng chưa có khái niệm "đội")*
- **Đặt hình / không gian** — Blokus

---

# Danh sách game ứng viên

## Đã làm rồi
~~Cờ Tỷ Phú~~ · ~~No Thanks!~~ · ~~Skull~~ · ~~Coup~~ · ~~Cờ Gánh~~

## Vùng còn trống — đáng cân nhắc trước

**The Mind (Đồng Tâm)** — hợp tác, bài 1–100, **cấm mọi giao tiếp**. Cả nhóm phải đánh bài
tăng dần bằng cảm giác thời gian. 2–4 người.
*Chi phí ước (đã nhân hệ số): BE ~310, test ~375, FE ~190, tour ~100 → **~975**. Không có
lượt, mà hợp đồng `GameModule` không đòi hỏi lượt nên chi phí bằng 0. Dùng `timerSeconds` sẵn
có. Là game HỢP TÁC đầu tiên → lãnh thổ hoàn toàn mới. Game này vốn được thiết kế để chơi
trong im lặng nên chơi online không mất chất.*
⚠️ **Rủi ro riêng, đã bàn và chưa giải quyết:** toàn bộ tính đúng đắn của nó là TÍNH ĐỒNG
THỜI — hai người bấm cách nhau 80ms thì ai trước? Bài học #6 nói fuzz KHÔNG bắt được lỗi loại
này. Đây là game duy nhất trong danh sách mà bộ công cụ kiểm chứng hiện có không chạm tới được
phần cốt lõi. **Nhưng nay đã có Playwright** — hai `BrowserContext` bấm gần đồng thời là kiểm
được, nên rủi ro này đã giảm đáng kể so với lần đánh giá trước.

**Blokus (Xếp Mảnh)** — đúng 4 người, bàn 20×20, mỗi người 21 mảnh polyomino. Đặt mảnh chỉ
được chạm **góc** mảnh cùng màu, tuyệt đối không chạm cạnh. Không may rủi, không giấu bài.
**Đẹp mắt nhất danh sách.**
*Chi phí ước (đã nhân hệ số): BE ~625, test ~600, **FE ~690 — nặng nhất danh sách**, tour ~150
→ **~2065**. Backend gần như không rủi ro treo ván (0 pha chờ). Điểm trừ: số người CỨNG NHẮC
đúng 4, và FE đổ vào tầng vốn hay có lỗi. Số đo Cờ Gánh vừa xác nhận FE tương tác đắt hơn ta
tưởng.*

**Codenames** — 2 đội, bảng 5×5 từ, đội trưởng thấy đáp án và gợi ý bằng **1 từ + 1 số**.
*Chi phí ước: BE ~375, test ~375, FE ~375, tour ~125 → **~1250**, cộng **hai khoản ngoài code**:
soạn bộ ~400 từ tiếng Việt (việc thủ công), và đây là game ĐẦU TIÊN cần khái niệm "đội" — phải
sửa `Player`/`RoomSettings` và sảnh, tức là động vào hạ tầng dùng chung của cả 5 game hiện có.
Cần từ 4 người trở lên, hay nhất từ 6.*

**Wavelength (Sóng Não)** — thang đo giữa 2 thái cực ("Lạnh ↔ Nóng"), 1 người thấy vị trí kim
và ra manh mối, cả nhóm đoán.
*Chi phí ước: BE ~310, test ~300, FE ~310, tour ~110 → **~1030**, cộng ~100 cặp từ tiếng Việt
soạn tay. Manh mối gõ vào chat sẵn có nên không cần hạ tầng mới. Chơi hợp tác không đội cũng
được → tránh được khoản "đội" của Codenames. Cái đồng hồ đo là phần vui nhất và cũng tốn công
nhất.*

**Ultimate Tic-Tac-Toe** — 9 bàn caro 3×3 lồng trong 1 bàn 3×3. Nước đi của bạn quyết định đối
thủ **buộc** phải đánh ở bàn con nào. 2 người.
*Chi phí ước: BE ~225, test ~300, FE ~225, tour ~90 → **~840** — rẻ nhất danh sách. Nay còn rẻ
hơn nữa vì **tái dùng được gần như toàn bộ khuôn Cờ Gánh**: bàn SVG + nút DOM, gợi ý nước đi do
server tính, test bất biến gieo hạt thay deadlockSweep. Điểm trừ: chỉ 2 người, và **nằm cùng
vùng với Cờ Gánh** nên không mở lãnh thổ mới.*

## Cùng vùng với thứ đã có — cân nhắc sau

**Love Letter** — 16 lá, 8 vai, mỗi người cầm 1 lá. Suy luận thuần, ván 5 phút, 2–4 người.
*Ước ~1560. Rẻ, ít rủi ro treo ván (2 pha chờ). Nhưng về kỹ thuật gần như trùng Skull và về
cảm giác chơi nằm cùng vùng bluff với Skull + Đảo Chính — nền tảng học được ít.*

**Ma Sói Một Đêm** — 3–7 người, đúng 1 đêm, 5–10 phút/ván.
*Ước ~2190. `reactions.ts` làm pha bỏ phiếu đồng thời rẻ đi đáng kể. Nhưng game sống bằng việc
mọi người CÃI NHAU BẰNG MIỆNG; không có thoại thì phần hay nhất mất sạch.*

**Set** — 81 lá sinh tự động, ai nhìn ra bộ 3 nhanh hơn thì bấm.
*Ước ~935. Rẻ. Nhưng là cuộc đua phản xạ nên bất công theo độ trễ mạng, và tương tác giữa
người chơi gần như bằng không.*

## Đắt bất thường — chỉ làm nếu thật sự muốn

**Scotland Yard** — bản đồ gốc 199 nút với 3 lớp phương tiện: đó là một dự án nhập liệu riêng,
không phải việc lập trình. Tự vẽ bản đồ nhỏ hơn thì mất chất.

---

# Kiểm thử bằng trình duyệt — ĐÃ CÓ, dùng lại đi

Playwright đã cài và chạy được. Đây là năng lực mới, đừng quay lại lối cũ "không kiểm được".

**Cài ở thư mục tạm, KHÔNG đụng `package.json` của dự án:**
```
cd <scratchpad>; npm init -y; npm i playwright; npx playwright install chromium
```

**Chạy dự án:** `cd backend; npm run dev` (cổng 5000) · `cd frontend; npm run dev` (cổng 5173)

**Cạm bẫy số một:** token reconnect lưu ở `localStorage` dưới MỘT khoá `ctp_token`. Hai tab
cùng trình duyệt dùng chung localStorage → người sau ghi đè token người trước. Trong Playwright
thì **mỗi người chơi phải là một `BrowserContext` riêng** (context có localStorage tách biệt).
Ngoài Playwright thì phải dùng hai trình duyệt khác nhau (Edge + Chrome).

**Những gì Playwright kiểm được TỐT HƠN mắt người:**
- Đếm phần tử: bàn Cờ Gánh phải có đúng 26 nét SVG = 5 ngang + 5 dọc + 16 chéo (8 chéo chính
  + 8 chéo phụ). ⚠️ Phải khoanh selector trong `[data-tour="..."]`, nếu không sẽ đếm nhầm cả
  các icon lucide-react.
- Đọc trạng thái bàn cờ qua `aria-label` thay vì nhìn ảnh.
- Cuộn ngang: `documentElement.scrollWidth > clientWidth`.
- Phần tử bị cắt: so `getBoundingClientRect().bottom` với đáy khung chứa.
- **Bắt khung WebSocket thật** → chứng minh `viewFor` không lộ bài, thay vì phán đoán.
- Bước giới thiệu của tour: đếm `rect` trong `#tour-mask` (1 = không khoét lỗ, 2 = có khoét).

**Những gì nó vẫn không thay được:** cảm giác chạm thật trên điện thoại, và thẩm mỹ tổng thể.

**Kịch bản đã viết** nằm trong scratchpad của session trước (đã mất). Viết lại mất chừng 20
phút; `lib.mjs` gồm `nguoiChoi()`, `taoPhong()`, `vaoPhong()`, `chonGame()`, `batDau()`,
`docBan()` là đủ dùng cho mọi game.

---

# Việc tồn đọng

1. **Đồng hồ Cờ Gánh bị cắt ở màn hình cao 720px** — vượt đáy khung `main` 10px, phải cuộn mới
   thấy. Từ 768px trở lên bình thường. Đo được bằng Playwright, chưa sửa. Hướng sửa: cho bàn cờ
   nhận thêm ràng buộc theo chiều cao khung nhìn (`max-w-[min(80vw,52vh,520px)]` hoặc tương đương).

2. **Kiểm thử tay mới xong khoảng một phần ba.** Đã đạt: sảnh 5 game, bàn Cờ Gánh vẽ đúng, chấm
   đích đúng luật, bấm quân đối thủ không ra toast oan, bước giới thiệu tour của Cờ Gánh. **Chưa
   kiểm:** ăn quân, thoát giữa ván, F5 vào lại, rò rỉ bài Skull/Coup, 3 tour còn lại, và TOÀN BỘ
   mobile. Danh sách đầy đủ nằm cuối các file plan tương ứng.

3. **Hướng dẫn chơi cho Cờ Tỷ Phú** — cố ý bỏ qua vì bàn là WebGL nên không khoét lỗ sáng vào
   từng ô được. Hai đường nếu muốn làm: chỉ hướng dẫn phần HUD (đều là DOM thật, rẻ), hoặc dùng
   `<Html>` của drei làm điểm neo trên mặt bàn 3D (đúng thứ cần, nhưng phải kiểm nó nằm trong
   `#tour-san-khau` và không lệch khi xoay camera).

4. **Nâng `reactions.ts` lên `platform/`** — làm khi có game thứ hai cần tới, không làm trước.

5. **Chú thích hành động `exchange` của Đảo Chính còn mơ hồ** — hiện ghi `'đổi bài · cần Đại Sứ'`,
   không nói rõ là rút 2 lá rồi chọn giữ lại 2. Cùng loại với lỗi Ám sát đã sửa. Một dòng.
