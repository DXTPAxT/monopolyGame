# Prompt mở session mới — copy nguyên khối dưới đây

```
Tôi đang phát triển một nền tảng game bàn cờ online tại thư mục này (Windows). Đọc `docs/PROGRESS.md` trước để nắm trạng thái, rồi đọc `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (kiến trúc nền tảng đa game).

TÓM TẮT TRẠNG THÁI (2026-08-09, nhánh `feat/multi-game-platform`):

Dự án khởi đầu là game Cờ Tỷ Phú đơn lẻ, nay là NỀN TẢNG ĐA GAME dùng chung sảnh, mã phòng, chat, reconnect và hướng dẫn chơi. Hiện có 4 game chơi được:
- Cờ Tỷ Phú (Monopoly) — bàn 2.5D, xúc xắc 3D react-three-fiber
- Không, Cảm Ơn! (No Thanks!) — bài 3..35, chip
- Sọ & Hoa Hồng (Skull) — bluff, có thông tin bí mật
- Đảo Chính (Coup) — 5 vai, bịa/thách/chặn, 7 pha, đồng hồ 20 giây

Backend 705 test xanh (43 file), frontend 81 test xanh, tsc sạch cả hai, vite build exit 0.

KIẾN TRÚC — thêm game mới rẻ vì đã có sẵn:
- `backend/src/platform/types.ts` — hợp đồng `GameModule` với 10 hook bắt buộc: init, handleAction, viewFor, isFinished, onPlayerLeave, shouldAbort, relinkPlayer, rejoinableName, timerSeconds, onTimeout.
- `backend/src/platform/registry.ts` — thêm game mới = thêm 1 dòng.
- `backend/src/platform/games/{monopoly,nothanks,skull,coup}/` — mỗi game: types.ts (mô hình) → rules.ts (hàm thuần) → engine.ts (máy trạng thái) → module.ts (adapter).
- Socket: MỌI hành động đi qua 1 sự kiện chung `game_action { roomCode, action: {type, ...} }`. Server phát `game_state_update` RIÊNG từng socket qua `viewFor(state, playerId)` — nhờ vậy game có thông tin bí mật chạy được.
- Frontend: `hooks/useRoom.ts` (game-agnostic), `components/MiniGameScreen.tsx` (khung chung), `games/registry.tsx` (map gameId → component), `components/lobby/GamePicker.tsx` (chọn game ở sảnh).
- `components/tour/` — khung hướng dẫn chơi tương tác (spotlight + đường chỉ + các bước), chạy trên VÁN GIẢ. Mỗi game có `games/<game>/tour.ts` + vài thuộc tính `data-tour` trong view.

HAI THỨ MỚI CÓ, LÀM RẺ HẲN MỘT SỐ GAME:
1. `backend/src/platform/games/coup/reactions.ts` — cơ chế "cửa sổ phản ứng": chờ NHIỀU người quyết định có can thiệp không, đóng theo 4 đường độc lập nên không thể treo ván. File này cố ý KHÔNG import gì của Coup, nên game nào cần bỏ phiếu / thách / phản ứng đồng thời thì nâng lên `platform/` là dùng được ngay.
2. `timerSeconds`/`onTimeout` đã chạy thật ở Coup (20 giây, ngữ nghĩa "không hoạt động"). Trước đó hook này nằm không. Nghĩa là game cần hẹn giờ phía server hoặc tự động đi tiếp khi ai đó treo máy giờ gần như miễn phí.

QUY TRÌNH (giữ nguyên): brainstorm → spec vào `docs/superpowers/specs/` → plan chi tiết vào `docs/superpowers/plans/` → thực thi TDD, commit sau mỗi task. Cổng chất lượng sau mỗi task:
  cd backend; npm test; npx tsc --noEmit
  cd frontend; npx tsc -b; npm run build; npx vitest run
Số test xanh KHÔNG được giảm. `docs/superpowers/PROMPTS-GEMINI.md` chứa prompt chia theo phiên để giao cho agent yếu (Gemini) thực thi — hiện đã có 21 phiên.

BÀI HỌC ĐÃ TRẢ GIÁ — đừng lặp lại:
1. Luôn chạy `tsc` kèm `npm test`, không bao giờ chỉ chạy test.
2. Mọi ngẫu nhiên qua tham số `rng: () => number`; test luồng chơi thì tự gán thẳng state.
3. Log là một phần hành vi; thứ tự dòng có ý nghĩa.
4. `viewFor` phải giấu ĐỦ mọi nguồn, không chỉ bài đối thủ. Coup có 4 nguồn, nguồn dễ quên nhất (`exchangeDraw`) nằm ngoài mảng `players` nên vòng map không chạm tới.
5. Với game nhiều pha, test viết tay KHÔNG ĐỦ. Bắt buộc có phép quét vét cạn kiểu `backend/test/{skull,coup}.deadlockSweep.test.ts`.
6. Sau phép quét, viết thêm một đợt FUZZ TẠM (không commit, xoá sau): vài nghìn ván ngẫu nhiên đầy-đến-cuối + bất biến. Ở Coup nó chạy 2000 ván trong 2 giây và loại sạch nghi ngờ về engine, giúp dồn thời gian review vào tầng giao diện — nơi thật sự có lỗi. Fuzz KHÔNG thấy được lỗi tính đồng thời (hai người bấm cùng lúc) và lỗi giao diện; phải soi riêng hai thứ đó.
7. Agent yếu bám plan gần như 100% khi plan viết sẵn code. Nghĩa là lỗi còn lại thường là lỗi THIẾT KẾ trong plan, không phải lỗi agent — review nên soi plan của mình trước.
8. Gemini hay quên commit. Kiểm `git status` trước tiên.

VIỆC CÒN TỒN (quan trọng): CHƯA AI KIỂM THỬ TAY TRÊN TRÌNH DUYỆT — không agent nào mở được trình duyệt. Cả 4 game và toàn bộ hướng dẫn chơi mới chỉ qua đọc code + biên dịch + test. Danh sách mục cần kiểm nằm cuối các file plan tương ứng.

VIỆC TÔI MUỐN LÀM TIẾP: thêm game thứ 5. Hãy đọc mục "Danh sách game ứng viên" trong `docs/PROMPT-SESSION-SAU.md` (file này), trình bày lại các lựa chọn cho tôi kèm phân tích CHI PHÍ THỰC TẾ dựa trên số đo 3 game gần nhất đã ghi trong đó, nói rõ game nào mở ra lãnh thổ mới và game nào trùng lặp với thứ đã có, rồi khuyến nghị một game. Sau khi tôi chọn thì làm theo đúng quy trình spec → plan → prompt Gemini ở trên.
```

---

# Số đo thật của 3 game gần nhất — dùng cái này để ước lượng, đừng đoán

Đếm ngày 2026-08-09, đơn vị là dòng code:

| Game | Backend | Test | FE (view + types) | FE tour | **Tổng** | Số pha chờ |
|---|---|---|---|---|---|---|
| Không, Cảm Ơn! | 244 | 275 | 154 | 78 | **751** | 1 |
| Sọ & Hoa Hồng | 553 | 703 | 262 | 116 | **1634** | 4 |
| Đảo Chính | 1058 | 1412 | 482 | 151 | **3103** | 7 |

**Quy luật rút ra: chi phí tăng gấp đôi mỗi khi số pha chờ tăng, và phần test phình nhanh hơn
phần code.** Đảo Chính tốn nhiều test hơn cả code.

**Thước đo chi phí đúng là SỐ PHA CÓ TRẠNG THÁI CHỜ**, không phải "có thông tin bí mật hay
không" — `viewFor` chỉ vài chục dòng.

**Sai số của lần ước lượng trước:** spec Coup đoán backend ~800 dòng, thực tế **1058**. Ước
thấp khoảng 30%. Nhân hệ số đó vào mọi ước lượng dưới đây.

**Chi phí MỚI phát sinh cho mọi game từ nay:** kịch bản hướng dẫn `tour.ts` (78–151 dòng) +
gắn 5–8 điểm neo `data-tour` vào view. Khung tour dùng chung (539 dòng) đã viết xong, không
phải làm lại.

---

# Nền tảng hiện đang thiếu vùng nào

Bốn game hiện có phủ:

| Game | Người | Kiểu |
|---|---|---|
| Cờ Tỷ Phú | 2–6 | dài, may rủi + kinh tế |
| Không, Cảm Ơn! | 2–6 | filler ngắn, thông tin công khai |
| Sọ & Hoa Hồng | 2–6 | bluff, thông tin bí mật |
| Đảo Chính | 2–6 | bluff + loại người, tương tác dày |

**Nền tảng giờ NẶNG VỀ BLUFF.** Thêm một game suy luận/nói dối nữa (Love Letter, Ma Sói) sẽ
cho cảm giác trùng lặp — dù chi phí không cao.

Bốn vùng còn trống:
- **Cờ trí tuệ 2 người, không may rủi** — Cờ Gánh, Ultimate Tic-Tac-Toe
- **Hợp tác** (cả bàn cùng thắng hoặc cùng thua) — The Mind
- **Chơi theo đội** — Codenames, Wavelength *(hạ tầng chưa có khái niệm "đội")*
- **Đặt hình / không gian** — Blokus

---

# Danh sách game ứng viên

## Đã làm rồi
~~Cờ Tỷ Phú~~ · ~~No Thanks!~~ · ~~Skull~~ · ~~Coup (Đảo Chính)~~

## Vùng còn trống — đáng cân nhắc trước

**Cờ Gánh** — 2 người, bàn 5×5, game dân gian Việt Nam. Di chuyển 1 ô; ăn quân bằng **gánh**
(kẹp hai đầu), **vây**, **chẹt**. Quân bị ăn **đổi màu** chứ không bị loại → thế cờ lật ngược
liên tục. Cực lạ với hầu hết mọi người dù là game Việt.
*Chi phí ước: BE ~350, test ~400, FE ~200, tour ~90. **Không có pha chờ nào → không thể treo
ván**, phép quét vét cạn gần như miễn phí. Luật thuần hàm nên hợp phong cách TDD sẵn có. Điểm
trừ duy nhất: chỉ 2 người, phòng 4–6 người không cùng chơi được. Luật "vây" cần dò liên thông
(giống tính khí trong cờ vây) — đây là chỗ fiddly nhất.*

**The Mind (Đồng Tâm)** — hợp tác, bài 1–100, **cấm mọi giao tiếp**. Cả nhóm phải đánh bài
tăng dần bằng cảm giác thời gian. 2–4 người.
*Chi phí ước: BE ~250, test ~250, FE ~150, tour ~80 — **rẻ nhất danh sách**. Không có lượt,
mà hợp đồng `GameModule` không hề đòi hỏi lượt nên chi phí bằng 0. Dùng `timerSeconds` sẵn có.
Là game HỢP TÁC đầu tiên → lãnh thổ hoàn toàn mới. Game này được thiết kế để chơi trong im
lặng, nên chơi online không hề mất chất — hiếm game nào như vậy.*

**Blokus (Xếp Mảnh)** — đúng 4 người, bàn 20×20, mỗi người 21 mảnh polyomino. Đặt mảnh chỉ
được chạm **góc** mảnh cùng màu, tuyệt đối không chạm cạnh. Ai kẹt thì dừng, ai còn ít ô thừa
nhất thì thắng. Không may rủi, không giấu bài. **Đẹp mắt nhất trong cả danh sách.**
*Chi phí ước: BE ~500 (gồm bảng 21 mảnh và sinh 8 biến thể xoay/lật), test ~400, **FE ~550 —
nặng nhất danh sách** (khay 21 mảnh, xoay/lật, xem trước chỗ đặt trên lưới 20×20), tour ~120.
Backend gần như không rủi ro treo ván. Điểm trừ: số người CỨNG NHẮC đúng 4.*

**Codenames** — 2 đội, bảng 5×5 từ, đội trưởng thấy đáp án và gợi ý bằng **1 từ + 1 số**.
*Chi phí ước: BE ~300, test ~250, FE ~300, tour ~100 — nhưng cộng thêm **hai khoản ngoài code**:
soạn bộ ~400 từ tiếng Việt (việc thủ công, không phải việc lập trình), và đây là game ĐẦU TIÊN
cần khái niệm "đội" — phải sửa `Player`/`RoomSettings` và sảnh, tức là động vào hạ tầng dùng
chung của cả 4 game hiện có. Cần từ 4 người trở lên mới chơi được, hay nhất từ 6.*

**Wavelength (Sóng Não)** — thang đo giữa 2 thái cực ("Lạnh ↔ Nóng"), 1 người thấy vị trí kim
và ra manh mối, cả nhóm đoán.
*Chi phí ước: BE ~250, test ~200, FE ~250 (cái đồng hồ đo là phần vui nhất và cũng là phần
tốn công nhất), tour ~90. Cộng ~100 cặp từ tiếng Việt soạn tay. Manh mối gõ vào chat sẵn có
nên không cần hạ tầng mới. Chơi hợp tác không đội cũng được → tránh được khoản "đội" của
Codenames.*

**Ultimate Tic-Tac-Toe** — 9 bàn caro 3×3 lồng trong 1 bàn 3×3. Nước đi của bạn quyết định đối
thủ **buộc** phải đánh ở bàn con nào. 2 người.
*Chi phí ước: BE ~180, test ~200, FE ~180, tour ~70 — rẻ ngang The Mind. Chiều sâu làm người
ta bất ngờ so với luật ngắn. Điểm trừ: chỉ 2 người, và cùng vùng với Cờ Gánh nhưng không có
bản sắc riêng.*

## Cùng vùng với thứ đã có — cân nhắc sau

**Love Letter (Lá Thư Tình)** — 16 lá, 8 vai, mỗi người cầm 1 lá. Suy luận thuần, ván 5 phút,
2–4 người.
*Chi phí ước: BE ~400, test ~450, FE ~250, tour ~100. Rẻ, ít rủi ro treo ván (chỉ 2 pha chờ).
Nhưng về kỹ thuật gần như trùng Skull, và về cảm giác chơi thì nằm cùng vùng bluff/suy luận
với Skull và Đảo Chính — nền tảng học được ít.*

**Ma Sói Một Đêm (One Night Ultimate Werewolf)** — 3–7 người, đúng 1 đêm, không ai bị loại
giữa chừng, 5–10 phút/ván. Server tự chạy pha đêm theo thứ tự vai và gửi riêng thông tin cho
từng người.
*Chi phí ước: BE ~600, test ~600, FE ~350, tour ~130. **`reactions.ts` làm pha bỏ phiếu đồng
thời rẻ đi đáng kể** — đây là game hưởng lợi nhiều nhất từ đợt Coup. Nhưng game này sống bằng
việc mọi người CÃI NHAU BẰNG MIỆNG; không có thoại thì phần hay nhất mất sạch. Chỉ nên làm nếu
nhóm chơi ngồi cùng phòng hoặc có sẵn Discord.*

**Set** — 81 lá sinh tự động (4 thuộc tính × 3 giá trị), ai nhìn ra bộ 3 nhanh hơn thì bấm.
*Chi phí ước: BE ~200, test ~200, FE ~250, tour ~70. Rẻ. Nhưng là cuộc đua phản xạ nên **bất
công theo độ trễ mạng**, và tương tác giữa người chơi gần như bằng không.*

## Đắt bất thường — chỉ làm nếu thật sự muốn

**Scotland Yard (Truy Tìm Mr. X)** — 1 người chạy trốn, 5 người truy đuổi trên bản đồ giao
thông. Mr. X chỉ hiện hình ở vài lượt cố định, còn lại chỉ lộ **loại phương tiện** đã dùng.
*Bản đồ gốc có **199 nút với 3 lớp phương tiện** — đó là một dự án nhập liệu riêng, không phải
việc lập trình. Nếu tự vẽ bản đồ nhỏ hơn thì mất chất. Tái dùng được khái niệm "ô + di chuyển"
của Cờ Tỷ Phú nhưng không bù nổi khoản dữ liệu.*

---

# Việc tồn đọng, nên xử trước hoặc song song

1. **Kiểm thử tay trên trình duyệt** — chưa ai làm, cho cả 4 game lẫn hướng dẫn chơi. Đây là
   khoản nợ lớn nhất và nó tăng dần theo mỗi game mới.
2. **Hướng dẫn chơi cho Cờ Tỷ Phú** — cố ý bỏ qua vì bàn là WebGL nên không khoét lỗ sáng vào
   từng ô được. Nếu muốn làm thì phải nghĩ cách khác (ví dụ dùng `<Html>` của drei làm điểm
   neo, hoặc chỉ hướng dẫn phần HUD).
3. **Nâng `reactions.ts` lên `platform/`** — làm khi có game thứ hai cần tới, không làm trước.
