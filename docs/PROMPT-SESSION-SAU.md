# Prompt mở session mới — copy nguyên khối dưới đây

```
Tôi đang phát triển một nền tảng game bàn cờ online tại thư mục này (Windows). Đọc `docs/PROGRESS.md` trước để nắm trạng thái, rồi đọc tiếp `docs/superpowers/specs/2026-08-08-multi-game-platform-design.md` (kiến trúc nền tảng đa game).

TÓM TẮT TRẠNG THÁI (tính đến 2026-08-08, nhánh `feat/multi-game-platform`):

Dự án khởi đầu là game Cờ Tỷ Phú đơn lẻ, nay đã refactor thành NỀN TẢNG ĐA GAME dùng chung sảnh, mã phòng, chat và reconnect. Hiện có 3 game chơi được:
- Cờ Tỷ Phú (Monopoly) — có bàn cờ 2.5D, xúc xắc 3D react-three-fiber
- Không, Cảm Ơn! (No Thanks!) — bài số 3..35, chip
- Sọ & Hoa Hồng (Skull) — bluff, có thông tin bí mật

Backend 334 test xanh, frontend 56 test xanh, tsc sạch cả hai, vite build exit 0.

KIẾN TRÚC — thêm game mới rẻ vì đã có sẵn:
- `backend/src/platform/types.ts` — hợp đồng `GameModule` với 10 hook bắt buộc:
  init, handleAction, viewFor, isFinished, onPlayerLeave, shouldAbort, relinkPlayer,
  rejoinableName, timerSeconds, onTimeout.
- `backend/src/platform/registry.ts` — thêm game mới = thêm 1 dòng.
- `backend/src/platform/games/{monopoly,nothanks,skull}/` — mỗi game 4 file:
  types.ts (mô hình) → rules.ts (hàm thuần) → engine.ts (máy trạng thái) → module.ts (adapter).
- Socket: MỌI hành động đi qua 1 sự kiện chung `game_action { roomCode, action: {type, ...} }`.
  Server phát `game_state_update` RIÊNG cho từng socket qua `viewFor(state, playerId)` —
  nhờ vậy game có thông tin bí mật (bài trên tay, thẻ úp) hoạt động được.
- Frontend: `hooks/useRoom.ts` (game-agnostic) + `hooks/useSocket.ts` (riêng Cờ Tỷ Phú).
  `components/MiniGameScreen.tsx` là khung chung; `games/registry.tsx` map gameId -> React component;
  `components/lobby/GamePicker.tsx` là chỗ chọn game trong phòng chờ.

QUY TRÌNH ĐÃ DÙNG (giữ nguyên cho game tiếp theo):
brainstorm -> spec vào `docs/superpowers/specs/` -> plan chi tiết vào `docs/superpowers/plans/`
-> thực thi TDD từng task, commit sau mỗi task. Cổng chất lượng chạy sau mỗi task:
  cd backend; npm test; npx tsc --noEmit
  cd frontend; npx tsc -b; npm run build
Số test xanh KHÔNG được giảm. `docs/superpowers/PROMPTS-GEMINI.md` chứa prompt chia theo phiên
để giao cho agent yếu (Gemini) thực thi.

BÀI HỌC ĐÃ TRẢ GIÁ — đừng lặp lại:
1. Luôn chạy `tsc` kèm `npm test`, không bao giờ chỉ chạy test.
2. Test KHÔNG được phụ thuộc ngẫu nhiên thật (xúc xắc, xáo bài) — mọi ngẫu nhiên phải qua
   tham số `rng: () => number`; test luồng chơi thì tự gán thẳng state.
3. Log là một phần hành vi — thứ tự các dòng có ý nghĩa với người chơi.
4. `viewFor` phải giấu cả bộ bài chưa lật, không chỉ giấu bài của đối thủ.
5. QUAN TRỌNG NHẤT: với game nhiều pha, test viết tay KHÔNG ĐỦ. Skull có 3 lỗi treo ván khi
   người chơi đóng tab giữa ván, lọt qua toàn bộ test viết tay vì mỗi lỗi chỉ hiện ở đúng một
   tổ hợp (số người × pha đang chơi × ai là người rời). Xem `backend/test/skull.deadlockSweep.test.ts`
   — game mới BẮT BUỘC phải có phép quét vét cạn tương tự.

VIỆC CÒN TỒN: chưa ai kiểm thử tay trên trình duyệt thật (các agent không mở được trình duyệt).
Cần chạy `cd backend; npm run dev` + `cd frontend; npm run dev`, mở 3 tab và chơi thử cả 3 game.

VIỆC TÔI MUỐN LÀM TIẾP: thêm game thứ 4. Hãy đọc mục "Danh sách game ứng viên" trong
`docs/PROMPT-SESSION-SAU.md` (file này), trình bày lại các lựa chọn cho tôi kèm phân tích
CHI PHÍ THỰC TẾ dựa trên hạ tầng hiện có, rồi khuyến nghị. Sau khi tôi chọn thì làm theo đúng
quy trình spec -> plan -> thực thi ở trên.
```

---

# Danh sách game ứng viên (để chọn game thứ 4)

> Đây là danh sách đề xuất ban đầu, đã đánh dấu 2 game đã làm.
> **Chi phí đã thay đổi so với lúc đề xuất:** hồi đó "cần state riêng từng người" là khoản đầu
> tư lớn. Giờ `viewFor()` đã có sẵn và đã được Skull kiểm chứng, nên **cả nhóm 2 giờ rẻ ngang
> nhóm 1**. Nhóm 3 mới là nhóm đắt, vì nó cần cơ chế mới: chơi realtime không theo lượt.

## Nhóm 1 — State công khai, theo lượt (rẻ nhất)

**Blokus (Xếp Mảnh)** — đúng 4 người, bàn 20×20, mỗi người 21 mảnh polyomino.
Đặt mảnh chỉ được chạm **góc** mảnh cùng màu, tuyệt đối không chạm cạnh. Ai kẹt thì dừng, ai
còn ít ô thừa nhất thì thắng. Không may rủi, không giấu bài. **Đẹp mắt nhất trong cả danh sách.**
*Chi phí: trung bình — cần bảng 21 polyomino và sinh 8 biến thể xoay/lật, nhiều edge case hình học.*

**Cờ Gánh** — game dân gian Việt Nam, 2 người, bàn 5×5. Di chuyển 1 ô, ăn quân bằng **gánh**
(kẹp 2 đầu), **vây**, **chẹt**. Quân bị ăn **đổi màu** chứ không bị loại → thế cờ lật ngược
liên tục. Cực lạ với hầu hết mọi người dù là game Việt.
*Chi phí: thấp. Điểm nhấn bản sắc cho bộ sưu tập.*

**Ultimate Tic-Tac-Toe** — 9 bàn caro 3×3 lồng trong 1 bàn 3×3. Nước đi của bạn quyết định
đối thủ **buộc** phải đánh ở bàn con nào. 2 người.
*Chi phí: thấp nhất trong tất cả (~200 dòng), nhưng chiều sâu làm người ta sốc.*

## Nhóm 2 — Có thông tin bí mật (giờ đã rẻ, vì `viewFor` có sẵn)

**Coup (Đảo Chính)** ⭐ — 2–6 người, 5 vai (Công Tước, Sát Thủ, Đại Sứ, Đội Trưởng, Nữ Bá Tước).
Ai cũng được **tuyên bố mình có vai bất kỳ**, ai cũng được **thách** hoặc **chặn**. Nói dối bị
bắt thì mất 1 lá. Ván 10 phút, tương tác dày đặc nhất trong danh sách.
*Chi phí: trung bình — cần cơ chế "chờ phản ứng của người khác" (challenge/block) mà 3 game
hiện tại chưa có. Đây là cơ chế mới đáng giá, dùng lại được cho nhiều game sau.*

**Love Letter (Lá Thư Tình)** — chỉ 16 lá, 8 vai, mỗi người cầm 1 lá. Suy luận thuần.
Ván 5 phút. 2–4 người.
*Chi phí: thấp nhất trong nhóm 2. Rất giống Skull về mặt kỹ thuật.*

**Ma Sói Một Đêm (One Night Ultimate Werewolf)** — 3–7 người, **đúng 1 đêm**, không ai bị loại
giữa chừng, 5–10 phút/ván. Server tự chạy pha đêm theo thứ tự vai và gửi riêng thông tin cho
từng người — **web thay quản trò hoàn hảo**, không ai phải ngồi chờ.
*Chi phí: trung bình. Gây nghiện nhất khi ngồi cùng nhau.*

**Codenames** — 2 đội, bảng 5×5 từ, đội trưởng thấy đáp án và gợi ý bằng **1 từ + 1 số**.
*Chi phí: code thấp, nhưng cần soạn bộ ~400 từ tiếng Việt — việc thủ công, không phải việc code.
Cũng là game đầu tiên cần khái niệm "đội", hạ tầng hiện tại chưa có.*

**Scotland Yard (Truy Tìm Mr. X)** — 1 người chạy trốn, 5 người truy đuổi trên bản đồ giao
thông. Mr. X chỉ hiện hình ở vài lượt cố định, còn lại chỉ lộ **loại phương tiện** đã dùng.
*Chi phí: cao nhất nhóm 2 — cần dựng dữ liệu bản đồ. Nhưng tái dùng được khái niệm "ô + di
chuyển" của Cờ Tỷ Phú.*

## Nhóm 3 — Realtime, không theo lượt (cần hạ tầng mới)

> Cả 3 game này đều **không có lượt**. Hạ tầng hiện tại xoay quanh `activePlayerIndex`, nên
> nhóm này cần thêm cơ chế mới (hẹn giờ phía server, hành động đồng thời). Đầu tư một lần,
> mở khoá cả nhóm.

**The Mind (Đồng Tâm)** — hợp tác, bài 1–100, **cấm mọi giao tiếp**. Cả nhóm phải đánh bài
tăng dần bằng… cảm giác thời gian. Code đơn giản đến mức buồn cười, nhưng cảm giác chơi
không game nào giống.

**Wavelength (Sóng Não)** — thang đo giữa 2 thái cực ("Lạnh ↔ Nóng"), 1 người thấy vị trí kim
và ra manh mối, cả nhóm đoán. Cực lạ, cực vui. Gần như chỉ là một cái đồng hồ đo + danh sách
cặp từ.

**Set** — 81 lá sinh tự động (4 thuộc tính × 3 giá trị), ai nhìn ra bộ 3 nhanh hơn thì bấm.
Thuần phản xạ.

## Đã làm rồi

- ~~**No Thanks! (Không, Cảm Ơn!)**~~ — xong
- ~~**Skull (Sọ & Hoa Hồng)**~~ — xong
- ~~**Cờ Tỷ Phú**~~ — game gốc của dự án
